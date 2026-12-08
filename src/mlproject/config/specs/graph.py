"""Pure helpers for preprocessor and wrapper reference graphs."""

from __future__ import annotations

from collections.abc import Iterator, Mapping
from typing import Literal

from .components import PreprocessorSpec, WrapperSpec

type ReferenceKind = Literal["preprocessor", "wrapper"]
type ReferenceKey = tuple[ReferenceKind, str]
type ComponentSpec = PreprocessorSpec | WrapperSpec


class ComponentGraphError(ValueError):
    """Raised when component references are unknown or cyclic."""


def component_specs(
    preprocessors: Mapping[str, PreprocessorSpec],
    wrappers: Mapping[str, WrapperSpec],
) -> dict[ReferenceKey, ComponentSpec]:
    """Return both component namespaces keyed by kind and name."""

    specs: dict[ReferenceKey, ComponentSpec] = {
        ("preprocessor", name): spec for name, spec in preprocessors.items()
    }
    specs.update({("wrapper", name): spec for name, spec in wrappers.items()})
    return specs


def iter_references(spec: ComponentSpec) -> Iterator[ReferenceKey]:
    """Yield the preprocessor and wrapper names referenced by one component."""

    for name in spec.preprocessors:
        yield ("preprocessor", name)
    for name in spec.wrappers:
        yield ("wrapper", name)


def check_component_graph(components: Mapping[ReferenceKey, ComponentSpec]) -> None:
    """Reject unknown references and cycles in a component graph."""

    for (kind, name), spec in components.items():
        for reference_kind, reference_name in iter_references(spec):
            if (reference_kind, reference_name) not in components:
                raise ComponentGraphError(
                    f"{kind} {name!r} references unknown {reference_kind} {reference_name!r}"
                )

    visited: set[ReferenceKey] = set()
    visiting: set[ReferenceKey] = set()

    def visit(key: ReferenceKey, stack: list[ReferenceKey]) -> None:
        if key in visited:
            return
        if key in visiting:
            cycle = stack[stack.index(key) :]
            path = " -> ".join(f"{kind} {name!r}" for kind, name in cycle)
            raise ComponentGraphError(f"configuration cycle detected: {path}")
        visiting.add(key)
        for reference in iter_references(components[key]):
            visit(reference, [*stack, reference])
        visiting.remove(key)
        visited.add(key)

    for key in components:
        visit(key, [key])
