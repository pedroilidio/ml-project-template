"""Typed configuration records for datasets, models, metrics, and experiments.

The classes here describe the pieces of one coherent project configuration. The
loader in :mod:`mlproject.config` parses and merges TOML files, validates them
into these classes, and then checks cross-references. Checks that require the actual
data (for example, whether a target is multilabel) belong to the experiment
preflight, not to configuration loading.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import field
from typing import Any, Literal

from pydantic import ConfigDict
from pydantic.dataclasses import dataclass

_STRICT = ConfigDict(extra="forbid")

DistributionName = Literal["int", "float", "categorical"]
TaskType = Literal["classification", "regression"]


def _validate_import_path(value: str, kind: str) -> None:
    text = value.strip()
    if not text:
        raise ValueError(f"{kind} import_path must not be empty")
    if "." not in text:
        raise ValueError(f"{kind} import_path must be a dotted import path, got {value!r}")


def _validate_unique(items: tuple[str, ...], kind: str) -> None:
    if len(set(items)) != len(items):
        raise ValueError(f"{kind} must not contain duplicates, got {items!r}")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class DatasetSpec:
    """A CSV dataset and the columns that identify rows and targets.

    ``group_column`` and ``time_column`` are optional hooks for grouped and
    time-ordered splitters. They are not used by the initial iid splitter path, but
    they let group/time support be added without a schema migration.
    """

    path_csv: str
    target_columns: tuple[str, ...]
    index_columns: tuple[str, ...] = field(default_factory=tuple)
    group_column: str | None = None
    time_column: str | None = None
    display_name: str = ""
    description: str = ""

    def __post_init__(self) -> None:
        if not self.path_csv.strip():
            raise ValueError("dataset path_csv must not be empty")
        if not self.target_columns:
            raise ValueError("dataset needs at least one target column")
        if any(not column.strip() for column in self.target_columns):
            raise ValueError("target column names must not be empty")
        if any(not column.strip() for column in self.index_columns):
            raise ValueError("index column names must not be empty")
        _validate_unique(self.target_columns, "target columns")
        _validate_unique(self.index_columns, "index columns")
        overlap = set(self.target_columns) & set(self.index_columns)
        if overlap:
            raise ValueError(f"columns cannot be both targets and index columns: {sorted(overlap)}")
        for name, column in (
            ("group_column", self.group_column),
            ("time_column", self.time_column),
        ):
            if column is None:
                continue
            if not column.strip():
                raise ValueError(f"{name} must not be empty")
            if column in self.target_columns or column in self.index_columns:
                raise ValueError(f"{name} {column!r} conflicts with a target or index column")
        if self.group_column is not None and self.group_column == self.time_column:
            raise ValueError("group_column and time_column must be different columns")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ParameterSpec:
    """A fixed constructor argument or a sampled hyperparameter.

    ``default`` is always the fallback value. A parameter is tuned if and only if
    ``distribution`` is set; in that case the distribution-specific fields must be
    present. Fixed parameters must not carry search fields.
    """

    default: Any
    distribution: DistributionName | None = None
    low: float | None = None
    high: float | None = None
    step: float | None = None
    log: bool = False
    choices: tuple[Any, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        has_search_fields = (
            self.low is not None
            or self.high is not None
            or self.step is not None
            or self.log
            or bool(self.choices)
        )
        if self.distribution is None:
            if has_search_fields:
                raise ValueError(
                    "fixed parameters must not define low/high/step/log/choices; "
                    "add a distribution to tune the parameter"
                )
            return

        if self.distribution == "categorical":
            self._validate_categorical()
        elif self.distribution in ("int", "float"):
            self._validate_numeric()
        else:  # pragma: no cover - Literal validation should make this unreachable
            raise ValueError(f"unsupported distribution: {self.distribution!r}")

    def _validate_categorical(self) -> None:
        if self.low is not None or self.high is not None or self.step is not None:
            raise ValueError("categorical parameters must not define low/high/step")
        if self.log:
            raise ValueError("categorical parameters must not set log")
        if not self.choices:
            raise ValueError("categorical parameters need a non-empty choices list")
        seen: set[str] = set()
        for choice in self.choices:
            key = repr(choice)
            if key in seen:
                raise ValueError(f"categorical choices must be unique, got duplicate {choice!r}")
            seen.add(key)
        if self.default not in self.choices:
            raise ValueError(
                f"categorical default {self.default!r} is not one of the choices {self.choices!r}"
            )

    def _validate_numeric(self) -> None:
        if self.choices:
            raise ValueError("numeric parameters must not define choices")
        if self.low is None or self.high is None:
            raise ValueError(f"{self.distribution} parameters need both low and high")
        if self.low > self.high:
            raise ValueError(f"low must be <= high, got {self.low} > {self.high}")
        if self.step is not None and self.step <= 0:
            raise ValueError(f"step must be positive, got {self.step}")
        if self.log and self.step is not None:
            raise ValueError("step is not supported when log is true")
        if self.log and self.low <= 0:
            raise ValueError("log-scale parameters need low > 0")

        if self.distribution == "int":
            for name, value in (("low", self.low), ("high", self.high), ("step", self.step)):
                if value is not None and not float(value).is_integer():
                    raise ValueError(f"integer distribution {name} must be integral, got {value}")
            if self.log and self.low < 1:
                raise ValueError("integer log-scale parameters need low >= 1")
            if isinstance(self.default, bool) or not isinstance(self.default, int):
                raise ValueError(
                    f"integer distribution default must be an int, got {self.default!r}"
                )
        else:
            if isinstance(self.default, bool) or not isinstance(self.default, (int, float)):
                raise ValueError(
                    f"float distribution default must be numeric, got {self.default!r}"
                )

        if not (self.low <= float(self.default) <= self.high):
            raise ValueError(f"default {self.default!r} must lie within [{self.low}, {self.high}]")
        if self.log and float(self.default) <= 0:
            raise ValueError("log-scale default must be > 0")


def _validate_component_parameters(
    parameters: Mapping[str, Any],
    tuned_parameters: Mapping[str, ParameterSpec],
    kind: str,
) -> None:
    if any(not name.strip() for name in (*parameters, *tuned_parameters)):
        raise ValueError(f"{kind} parameter names must not be empty")
    overlap = set(parameters) & set(tuned_parameters)
    if overlap:
        raise ValueError(f"{kind} parameters cannot be both fixed and tuned: {sorted(overlap)}")


def _validate_names(items: tuple[str, ...], kind: str) -> None:
    _validate_unique(items, kind)
    if any(not item.strip() for item in items):
        raise ValueError(f"{kind} must not contain empty names")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class PreprocessorSpec:
    """A transformer, its parameters, and optional nested components.

    ``parameters`` are fixed constructor arguments. ``tuned_parameters`` are sampled
    by Optuna. Nested ``preprocessors`` and ``wrappers`` are resolved recursively by
    the pipeline builder.
    """

    import_path: str
    parameters: Mapping[str, Any] = field(default_factory=dict)
    tuned_parameters: Mapping[str, ParameterSpec] = field(default_factory=dict)
    preprocessors: tuple[str, ...] = field(default_factory=tuple)
    wrappers: tuple[str, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "preprocessor")
        _validate_component_parameters(self.parameters, self.tuned_parameters, "preprocessor")
        _validate_names(self.preprocessors, "preprocessor preprocessors")
        _validate_names(self.wrappers, "preprocessor wrappers")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class WrapperSpec:
    """A meta-estimator, its parameters, and optional nested components.

    ``estimator_argument`` names the constructor argument that receives the wrapped
    object. Most sklearn single-estimator wrappers use ``estimator``; a few use a
    different name (for example ``regressor``).

    ``parameters`` are fixed constructor arguments and ``tuned_parameters`` are
    sampled by Optuna. Neither may set ``estimator_argument``: the builder supplies
    that argument with the wrapped object.
    """

    import_path: str
    estimator_argument: str = "estimator"
    parameters: Mapping[str, Any] = field(default_factory=dict)
    tuned_parameters: Mapping[str, ParameterSpec] = field(default_factory=dict)
    preprocessors: tuple[str, ...] = field(default_factory=tuple)
    wrappers: tuple[str, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "wrapper")
        if not self.estimator_argument.strip():
            raise ValueError("wrapper estimator_argument must not be empty")
        _validate_component_parameters(self.parameters, self.tuned_parameters, "wrapper")
        _validate_names(self.preprocessors, "wrapper preprocessors")
        _validate_names(self.wrappers, "wrapper wrappers")
        if (
            self.estimator_argument in self.parameters
            or self.estimator_argument in self.tuned_parameters
        ):
            raise ValueError(
                "wrapper parameters must not set its estimator argument "
                f"{self.estimator_argument!r}"
            )


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ModelStyle:
    """Presentation metadata used when comparing models in figures."""

    color: str | None = None
    marker: str | None = None
    linestyle: str | None = None


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class TuningOverrides:
    """Optional per-model overrides of the experiment's global tuning settings.

    ``metric`` is deliberately absent: the tuning metric is a property of the
    experiment, and allowing it to vary by model would make model comparisons
    incoherent.
    """

    n_trials: int | None = None
    sampler: Literal["tpe", "random"] | None = None
    pruner: Literal["median", "hyperband", "none"] | None = None
    seed: int | None = None
    storage: str | None = None

    def __post_init__(self) -> None:
        if self.n_trials is not None and self.n_trials < 1:
            raise ValueError(f"n_trials must be at least 1, got {self.n_trials}")
        if self.storage is not None and not self.storage.strip():
            raise ValueError("storage override must not be empty")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ModelSpec:
    """A model, its fixed preprocessors/wrappers, and its parameter space."""

    import_path: str
    display_name: str = ""
    description: str = ""
    style: ModelStyle = field(default_factory=ModelStyle)
    preprocessors: tuple[str, ...] = field(default_factory=tuple)
    wrappers: tuple[str, ...] = field(default_factory=tuple)
    parameters: Mapping[str, ParameterSpec] = field(default_factory=dict)
    tuning: TuningOverrides | None = None

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "model")
        _validate_unique(self.preprocessors, "model preprocessors")
        _validate_unique(self.wrappers, "model wrappers")
        if any(not name.strip() for name in (*self.preprocessors, *self.wrappers)):
            raise ValueError("model preprocessor and wrapper names must not be empty")
        if any(not name.strip() for name in self.parameters):
            raise ValueError("model parameter names must not be empty")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class MetricSpec:
    """One metric and the ordered estimator methods that can supply its input.

    ``prediction_methods`` is deliberately not validated here. Whether a method
    exists, whether it returns labels, values, probabilities, or scores, and whether
    the imported metric accepts that output all depend on the fitted estimator and
    the data. The experiment preflight resolves the method and calls the metric on a
    training-only slice before the expensive nested-CV run.
    """

    import_path: str
    higher_is_better: bool
    prediction_methods: tuple[str, ...]
    display_name: str = ""
    description: str = ""
    parameters: Mapping[str, Any] = field(default_factory=dict)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "metric")
        if not self.prediction_methods:
            raise ValueError("metric needs at least one prediction method")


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


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class PlotStyle:
    """Shared defaults for figures and tables."""

    figure_size: tuple[float, float] = (6.0, 4.0)
    dpi: int = 300
    formats: tuple[Literal["pdf", "png", "svg"], ...] = ("pdf",)
    font_family: str = "DejaVu Sans"
    font_size: float = 9.0
    palette: str = "colorblind"
    transparent: bool = False

    def __post_init__(self) -> None:
        width, height = self.figure_size
        if width <= 0 or height <= 0:
            raise ValueError(f"figure_size must be positive, got {self.figure_size}")
        if self.dpi <= 0:
            raise ValueError(f"dpi must be positive, got {self.dpi}")
        if self.font_size <= 0:
            raise ValueError(f"font_size must be positive, got {self.font_size}")
        if not self.formats:
            raise ValueError("plotting needs at least one output format")
        _validate_unique(self.formats, "plotting formats")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class PlotConfig:
    """Plotting defaults and output formats."""

    defaults: PlotStyle = field(default_factory=PlotStyle)
