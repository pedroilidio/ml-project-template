"""Recursive plans for models, preprocessors, and wrappers.

A plan mirrors the composition order used by the pipeline builder. For every
component, wrappers are applied around the base object and preprocessors are added as
steps before the result. The same plan is the source of truth for the names of nested
Optuna parameters, so sampling and construction cannot disagree about them.
"""

from __future__ import annotations

from collections.abc import Iterator, Mapping
from dataclasses import dataclass
from typing import Any, Literal

from mlproject.config import ModelSpec, ParameterSpec, PreprocessorSpec, WrapperSpec

ComponentKind = Literal["model", "preprocessor", "wrapper"]
type ComponentSpec = ModelSpec | PreprocessorSpec | WrapperSpec
type ComponentKey = tuple[ComponentKind, str]


class PlanError(ValueError):
    """Raised when a component plan cannot be built."""


@dataclass(frozen=True, kw_only=True, slots=True)
class ComponentPlan:
    """One component and its recursively resolved children.

    ``path`` is the definition path below the model, e.g. ``("standard_scaler",)`` or
    ``("one_vs_rest", "standard_scaler")``. It is empty for the model itself.
    """

    kind: ComponentKind
    name: str
    path: tuple[str, ...]
    spec: ComponentSpec
    preprocessors: tuple[ComponentPlan, ...] = ()
    wrappers: tuple[ComponentPlan, ...] = ()


def parameter_name(path: tuple[str, ...], name: str) -> str:
    """Return the final Optuna name for a parameter at ``path``.

    The model's own parameters keep their plain names for backward compatibility.
    Nested components prefix the local name with their definition path, so the same
    parameter name can be reused in different components without a collision.
    """

    return name if not path else "__".join((*path, name))


def build_component_plan(
    model: ModelSpec,
    preprocessors: Mapping[str, PreprocessorSpec],
    wrappers: Mapping[str, WrapperSpec],
) -> ComponentPlan:
    """Resolve a model's recursive component references into a plan tree."""

    return _build_plan(
        kind="model",
        name="model",
        path=(),
        spec=model,
        preprocessors=preprocessors,
        wrappers=wrappers,
        stack=(),
    )


def _build_plan(
    *,
    kind: ComponentKind,
    name: str,
    path: tuple[str, ...],
    spec: ComponentSpec,
    preprocessors: Mapping[str, PreprocessorSpec],
    wrappers: Mapping[str, WrapperSpec],
    stack: tuple[ComponentKey, ...],
) -> ComponentPlan:
    key: ComponentKey = (kind, name)
    if key in stack:
        cycle = stack[stack.index(key) :]
        path_text = " -> ".join(f"{item_kind} {item_name!r}" for item_kind, item_name in cycle)
        raise PlanError(f"component cycle: {path_text}")

    child_preprocessors = tuple(
        _build_plan(
            kind="preprocessor",
            name=child_name,
            path=(*path, child_name),
            spec=_lookup(preprocessors, "preprocessor", child_name, kind, name),
            preprocessors=preprocessors,
            wrappers=wrappers,
            stack=(*stack, key),
        )
        for child_name in spec.preprocessors
    )
    child_wrappers = tuple(
        _build_plan(
            kind="wrapper",
            name=child_name,
            path=(*path, child_name),
            spec=_lookup(wrappers, "wrapper", child_name, kind, name),
            preprocessors=preprocessors,
            wrappers=wrappers,
            stack=(*stack, key),
        )
        for child_name in spec.wrappers
    )
    return ComponentPlan(
        kind=kind,
        name=name,
        path=path,
        spec=spec,
        preprocessors=child_preprocessors,
        wrappers=child_wrappers,
    )


def _lookup(
    mapping: Mapping[str, PreprocessorSpec] | Mapping[str, WrapperSpec],
    kind: str,
    name: str,
    owner_kind: str,
    owner_name: str,
) -> Any:
    try:
        return mapping[name]
    except KeyError:
        raise PlanError(f"{owner_kind} {owner_name!r} references unknown {kind} {name!r}") from None


def iter_plan_nodes(plan: ComponentPlan) -> Iterator[ComponentPlan]:
    """Yield the plan and every nested component once per occurrence."""

    yield plan
    for child in (*plan.preprocessors, *plan.wrappers):
        yield from iter_plan_nodes(child)


def fixed_parameters(plan: ComponentPlan) -> Mapping[str, Any]:
    """Return fixed (non-sampled) constructor parameters for one component.

    Model parameters are all declared as ``ParameterSpec`` objects, so models have no
    raw fixed mapping; their fixed values are represented by a spec without a
    distribution.
    """

    if isinstance(plan.spec, ModelSpec):
        return {}
    return plan.spec.parameters


def tuned_parameters(plan: ComponentPlan) -> Mapping[str, ParameterSpec]:
    """Return every parameter that may be sampled for one component.

    For a model this is its whole ``parameters`` mapping; specs without a distribution
    are returned unchanged and sample to their default.
    """

    if isinstance(plan.spec, ModelSpec):
        return plan.spec.parameters
    return plan.spec.tuned_parameters


def iter_parameter_names(plan: ComponentPlan) -> Iterator[str]:
    """Yield the final name of every fixed or tuned parameter in the plan."""

    for node in iter_plan_nodes(plan):
        for name in (*fixed_parameters(node), *tuned_parameters(node)):
            yield parameter_name(node.path, name)


def collect_parameter_names(plan: ComponentPlan) -> set[str]:
    """Return all final parameter names and reject ambiguous name collisions."""

    names = list(iter_parameter_names(plan))
    duplicates = sorted({name for name in names if names.count(name) > 1})
    if duplicates:
        raise PlanError(f"duplicate parameter names across components: {duplicates}")
    return set(names)


def resolved_parameters(
    plan: ComponentPlan,
    overrides: Mapping[str, Any],
) -> dict[str, Any]:
    """Return one component's constructor values, including sampled overrides."""

    values = dict(fixed_parameters(plan))
    for name, parameter in tuned_parameters(plan).items():
        values[name] = parameter.default
    for name in values:
        final_name = parameter_name(plan.path, name)
        if final_name in overrides:
            values[name] = overrides[final_name]
    return values
