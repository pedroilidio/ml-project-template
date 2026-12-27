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
    ReferenceKey,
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

    @classmethod
    def from_model(
        cls,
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

        return cls._build(
            kind="model",
            name="model",
            path=(),
            spec=model,
            components=components,
        )

    @classmethod
    def _build(
        cls,
        *,
        kind: ComponentKind,
        name: str,
        path: tuple[str, ...],
        spec: ComponentSpec,
        components: Mapping[ReferenceKey, PreprocessorSpec | WrapperSpec],
    ) -> ComponentPlan:
        child_preprocessors = tuple(
            cls._build(
                kind="preprocessor",
                name=child_name,
                path=(*path, child_name),
                spec=components[("preprocessor", child_name)],
                components=components,
            )
            for child_name in spec.preprocessors
        )
        child_wrappers = tuple(
            cls._build(
                kind="wrapper",
                name=child_name,
                path=(*path, child_name),
                spec=components[("wrapper", child_name)],
                components=components,
            )
            for child_name in spec.wrappers
        )
        return cls(
            kind=kind,
            name=name,
            path=path,
            spec=spec,
            preprocessors=child_preprocessors,
            wrappers=child_wrappers,
        )

    def iter_nodes(self) -> Iterator[ComponentPlan]:
        """Yield this plan and every nested component once per occurrence."""

        yield self
        for child in (*self.preprocessors, *self.wrappers):
            yield from child.iter_nodes()

    def parameter_name(self, name: str) -> str:
        """Return the final Optuna name for one local parameter name."""

        return name if not self.path else "__".join((*self.path, name))

    def parameter_names(self) -> Iterator[str]:
        """Yield the final name of every parameter in the plan."""

        for node in self.iter_nodes():
            for name in node.spec.parameters:
                yield node.parameter_name(name)

    def parameter_name_set(self) -> set[str]:
        """Return all parameter names and reject ambiguous name collisions."""

        counts = Counter(self.parameter_names())
        duplicates = sorted(name for name, count in counts.items() if count > 1)
        if duplicates:
            raise PlanError(f"duplicate parameter names across components: {duplicates}")
        return set(counts)

    def resolved_parameters(self, overrides: Mapping[str, Any]) -> dict[str, Any]:
        """Return this component's constructor values, including overrides."""

        values = {name: parameter.default for name, parameter in self.spec.parameters.items()}
        for name in values:
            final_name = self.parameter_name(name)
            if final_name in overrides:
                values[name] = overrides[final_name]
        return values
