"""Explicit registry of experiment kinds.

Registration is deliberate: importing this module does not discover subclasses by
magic. Add new experiment kinds here so the available set is visible in one place.
"""

from __future__ import annotations

from .base import Experiment

_REGISTRY: dict[str, type[Experiment]] = {}


def register(experiment: type[Experiment]) -> type[Experiment]:
    """Register an experiment class by its ``kind``."""

    kind = experiment.kind
    if not kind:
        raise ValueError("an experiment must define a non-empty kind")
    if kind in _REGISTRY and _REGISTRY[kind] is not experiment:
        raise ValueError(f"experiment kind {kind!r} is already registered")
    _REGISTRY[kind] = experiment
    return experiment


def get(kind: str) -> type[Experiment]:
    """Return the experiment class registered for ``kind``."""

    try:
        return _REGISTRY[kind]
    except KeyError as error:
        available = ", ".join(sorted(_REGISTRY)) or "<none>"
        raise KeyError(f"unknown experiment kind {kind!r}; available: {available}") from error


def available() -> tuple[str, ...]:
    """Return the registered experiment kinds."""

    return tuple(sorted(_REGISTRY))
