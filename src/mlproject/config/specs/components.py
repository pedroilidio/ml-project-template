"""Model, preprocessor, and wrapper configuration records."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import field
from typing import Literal

from pydantic.dataclasses import dataclass

from .core import (
    _STRICT,
    ParameterSpec,
    _validate_import_path,
    _validate_names,
    _validate_parameter_names,
    _validate_unique,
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
class PreprocessorSpec:
    """A transformer, its parameters, and optional nested components.

    ``parameters`` are constructor arguments. Each entry is a ``ParameterSpec`` with
    an explicit ``default``; adding a ``distribution`` makes it tunable. Nested
    ``preprocessors`` and ``wrappers`` are resolved recursively by the pipeline
    builder.
    """

    import_path: str
    parameters: Mapping[str, ParameterSpec] = field(default_factory=dict)
    preprocessors: tuple[str, ...] = field(default_factory=tuple)
    wrappers: tuple[str, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "preprocessor")
        _validate_parameter_names(self.parameters, "preprocessor")
        _validate_names(self.preprocessors, "preprocessor preprocessors")
        _validate_names(self.wrappers, "preprocessor wrappers")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class WrapperSpec:
    """A meta-estimator, its parameters, and optional nested components.

    ``estimator_argument`` names the constructor argument that receives the wrapped
    object. Most sklearn single-estimator wrappers use ``estimator``; a few use a
    different name (for example ``regressor``).

    ``parameters`` are constructor arguments. Each entry is a ``ParameterSpec`` with
    an explicit ``default``; adding a ``distribution`` makes it tunable. Parameters
    must not set ``estimator_argument``: the builder supplies that argument with the
    wrapped object.
    """

    import_path: str
    estimator_argument: str = "estimator"
    parameters: Mapping[str, ParameterSpec] = field(default_factory=dict)
    preprocessors: tuple[str, ...] = field(default_factory=tuple)
    wrappers: tuple[str, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "wrapper")
        if not self.estimator_argument.strip():
            raise ValueError("wrapper estimator_argument must not be empty")
        _validate_parameter_names(self.parameters, "wrapper")
        _validate_names(self.preprocessors, "wrapper preprocessors")
        _validate_names(self.wrappers, "wrapper wrappers")
        if self.estimator_argument in self.parameters:
            raise ValueError(
                "wrapper parameters must not set its estimator argument "
                f"{self.estimator_argument!r}"
            )
