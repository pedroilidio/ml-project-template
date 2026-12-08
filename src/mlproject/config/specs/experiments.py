"""Experiment and cross-validation configuration records."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import field
from typing import Any, Literal

from pydantic.dataclasses import dataclass

from .common import _STRICT, TaskType, _validate_import_path, _validate_unique


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class TuningSpec:
    """Global Optuna settings for one experiment."""

    metric: str
    storage: str
    n_trials: int = 100
    sampler: Literal["tpe", "random"] = "tpe"
    pruner: Literal["median", "hyperband", "none"] = "median"
    seed: int = 0

    def __post_init__(self) -> None:
        if not self.metric.strip():
            raise ValueError("tuning metric must not be empty")
        if not self.storage.strip():
            raise ValueError("tuning storage must not be empty")
        if self.n_trials < 1:
            raise ValueError(f"n_trials must be at least 1, got {self.n_trials}")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class CrossValidationSpec:
    """An sklearn-compatible splitter and its constructor parameters."""

    import_path: str
    parameters: Mapping[str, Any] = field(default_factory=dict)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "cross-validation splitter")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class CrossValidationConfig:
    """Outer and inner splitters for nested cross-validation."""

    outer: CrossValidationSpec
    inner: CrossValidationSpec


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class SelectionSpec:
    """Optional include/exclude lists for models, datasets, and metrics.

    An omitted dimension in ``only`` means all definitions in that dimension; an
    omitted dimension in ``exclude`` means exclude nothing.
    """

    models: tuple[str, ...] = field(default_factory=tuple)
    datasets: tuple[str, ...] = field(default_factory=tuple)
    metrics: tuple[str, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        for name, values in (
            ("models", self.models),
            ("datasets", self.datasets),
            ("metrics", self.metrics),
        ):
            _validate_unique(values, f"selection {name}")
            if any(not value.strip() for value in values):
                raise ValueError(f"selection {name} must not contain empty names")


@dataclass(frozen=True, kw_only=True, slots=True)
class ExperimentSelection:
    """The resolved models, datasets, and metrics used by an experiment."""

    models: tuple[str, ...]
    datasets: tuple[str, ...]
    metrics: tuple[str, ...]

    def __post_init__(self) -> None:
        for name, values in (
            ("models", self.models),
            ("datasets", self.datasets),
            ("metrics", self.metrics),
        ):
            if not values:
                raise ValueError(f"resolved experiment selection needs at least one of {name}")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class NestedCrossValidationExperimentSpec:
    """One nested-CV experiment over the definitions in a configuration root.

    Selection defaults to all definitions. Use ``only`` or ``exclude`` to restrict
    it; the two tables are mutually exclusive.
    """

    kind: Literal["nested_cross_validation"] = "nested_cross_validation"
    tuning: TuningSpec
    cross_validation: CrossValidationConfig
    only: SelectionSpec | None = None
    exclude: SelectionSpec | None = None
    display_name: str = ""
    description: str = ""
    task_type: TaskType = "classification"
    environment_variables: Mapping[str, str] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if self.only is not None and self.exclude is not None:
            raise ValueError("experiment cannot define both 'only' and 'exclude'")
        if any(not key.strip() for key in self.environment_variables):
            raise ValueError("environment variable names must not be empty")
