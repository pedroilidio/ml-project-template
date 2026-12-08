"""Recursive plans for models, preprocessors, and wrappers.

A plan mirrors the composition order used by the pipeline builder. For every
component, wrappers are applied around the base object and preprocessors are added as
steps before the result. The same plan is the source of truth for the names of nested
Optuna parameters, so sampling and construction cannot disagree about them.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Iterator, Mapping
from dataclasses import dataclass
from typing import Any, Literal

from mlproject.config import ModelSpec, PreprocessorSpec, WrapperSpec
from mlproject.config.specs.graph import (
    ComponentGraphError,
    check_component_graph,
    component_specs,
)

ComponentKind = Literal["model", "preprocessor", "wrapper"]
type ComponentSpec = ModelSpec | PreprocessorSpec | WrapperSpec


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

    The model's own parameters keep their plain names. Nested components prefix the
    local name with their definition path, so the same parameter name can be reused in
    different components without a collision.
    """

    return name if not path else "__".join((*path, name))


def build_component_plan(
    model: ModelSpec,
    preprocessors: Mapping[str, PreprocessorSpec],
    wrappers: Mapping[str, WrapperSpec],
) -> ComponentPlan:
    """Resolve a model's recursive component references into a plan tree."""

    components = component_specs(preprocessors, wrappers)
    try:
        check_component_graph(components)
    except ComponentGraphError as error:
        raise PlanError(str(error)) from error

    model_label = model.display_name or model.import_path
    for name in model.preprocessors:
        if ("preprocessor", name) not in components:
            raise PlanError(f"model {model_label!r} references unknown preprocessor {name!r}")
    for name in model.wrappers:
        if ("wrapper", name) not in components:
            raise PlanError(f"model {model_label!r} references unknown wrapper {name!r}")

    return _build_plan(
        kind="model",
        name="model",
        path=(),
        spec=model,
        components=components,
    )


def _build_plan(
    *,
    kind: ComponentKind,
    name: str,
    path: tuple[str, ...],
    spec: ComponentSpec,
    components: Mapping[tuple[str, str], PreprocessorSpec | WrapperSpec],
) -> ComponentPlan:
    child_preprocessors = tuple(
        _build_plan(
            kind="preprocessor",
            name=child_name,
            path=(*path, child_name),
            spec=components[("preprocessor", child_name)],
            components=components,
        )
        for child_name in spec.preprocessors
    )
    child_wrappers = tuple(
        _build_plan(
            kind="wrapper",
            name=child_name,
            path=(*path, child_name),
            spec=components[("wrapper", child_name)],
            components=components,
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


def iter_plan_nodes(plan: ComponentPlan) -> Iterator[ComponentPlan]:
    """Yield the plan and every nested component once per occurrence."""

    yield plan
    for child in (*plan.preprocessors, *plan.wrappers):
        yield from iter_plan_nodes(child)


def iter_parameter_names(plan: ComponentPlan) -> Iterator[str]:
    """Yield the final name of every parameter in the plan."""

    for node in iter_plan_nodes(plan):
        for name in node.spec.parameters:
            yield parameter_name(node.path, name)


def collect_parameter_names(plan: ComponentPlan) -> set[str]:
    """Return all final parameter names and reject ambiguous name collisions."""

    counts = Counter(iter_parameter_names(plan))
    duplicates = sorted(name for name, count in counts.items() if count > 1)
    if duplicates:
        raise PlanError(f"duplicate parameter names across components: {duplicates}")
    return set(counts)


def resolved_parameters(
    plan: ComponentPlan,
    overrides: Mapping[str, Any],
) -> dict[str, Any]:
    """Return one component's constructor values, including sampled overrides."""

    values = {name: parameter.default for name, parameter in plan.spec.parameters.items()}
    for name in values:
        final_name = parameter_name(plan.path, name)
        if final_name in overrides:
            values[name] = overrides[final_name]
    return values
