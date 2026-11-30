"""Typed project configuration loaded from a flat directory of TOML files.

Every ``.toml`` file directly below the configuration directory is parsed and
deep-merged into one namespace. Subdirectories are ignored so that alternative
configurations (for example ``config/smoke/``) do not leak into the main project
configuration. Filenames carry no meaning: the TOML table headers are the schema.
Duplicate keys across files are an error, and unknown keys are rejected by Pydantic.

Checks that require the actual data, such as whether a target is multilabel or
whether a splitter supports it, belong to the experiment preflight rather than to
configuration loading.
"""

from __future__ import annotations

import tomllib
from collections.abc import Mapping
from dataclasses import field
from pathlib import Path
from typing import Any

from pydantic import ConfigDict, TypeAdapter, ValidationError
from pydantic.dataclasses import dataclass

from .specs import (
    CrossValidationConfig,
    CrossValidationSpec,
    DatasetSpec,
    MetricSpec,
    ModelSpec,
    ModelStyle,
    NestedCrossValidationExperimentSpec,
    ParameterSpec,
    PlotConfig,
    PlotStyle,
    PreprocessorSpec,
    TuningOverrides,
    TuningSpec,
    WrapperSpec,
)

_STRICT = ConfigDict(extra="forbid")


class ConfigError(ValueError):
    """Raised when configuration files cannot be merged or validated."""


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ProjectConfig:
    """The fully merged project configuration."""

    datasets: Mapping[str, DatasetSpec] = field(default_factory=dict)
    preprocessors: Mapping[str, PreprocessorSpec] = field(default_factory=dict)
    wrappers: Mapping[str, WrapperSpec] = field(default_factory=dict)
    models: Mapping[str, ModelSpec] = field(default_factory=dict)
    metrics: Mapping[str, MetricSpec] = field(default_factory=dict)
    experiments: Mapping[str, NestedCrossValidationExperimentSpec] = field(default_factory=dict)
    plotting: PlotConfig = field(default_factory=PlotConfig)


def _merge(
    target: dict[str, Any],
    incoming: Mapping[str, Any],
    source: Path,
    origins: dict[tuple[str, ...], Path],
    prefix: tuple[str, ...] = (),
) -> None:
    for key, value in incoming.items():
        path = (*prefix, key)
        if key in target:
            if isinstance(target[key], dict) and isinstance(value, Mapping):
                _merge(target[key], value, source, origins, path)
                continue
            previous = origins.get(path, Path("<unknown>"))
            dotted = ".".join(path)
            raise ConfigError(f"duplicate configuration key {dotted!r} in {previous} and {source}")
        target[key] = value
        origins[path] = source


def load_toml_files(config_dir: Path | str) -> dict[str, Any]:
    """Parse and deep-merge every ``.toml`` file directly below ``config_dir``.

    Subdirectories are intentionally ignored: a project may keep experimental or
    smoke-test configurations in child directories without merging them into the
    main configuration.
    """

    directory = Path(config_dir)
    if not directory.exists():
        raise ConfigError(f"configuration directory does not exist: {directory}")

    files = sorted(path for path in directory.glob("*.toml") if path.is_file())
    if not files:
        raise ConfigError(f"no .toml files found directly below {directory}")

    merged: dict[str, Any] = {}
    origins: dict[tuple[str, ...], Path] = {}
    for path in files:
        try:
            data = tomllib.loads(path.read_text(encoding="utf-8"))
        except tomllib.TOMLDecodeError as error:
            raise ConfigError(f"invalid TOML in {path}: {error}") from error
        _merge(merged, data, path, origins)
    return merged


def _validate_references(config: ProjectConfig) -> None:
    """Reject references to entities that are not defined in the same namespace."""

    for model_name, model in config.models.items():
        for preprocessor_name in model.preprocessors:
            if preprocessor_name not in config.preprocessors:
                raise ConfigError(
                    f"model {model_name!r} references unknown preprocessor {preprocessor_name!r}"
                )
        for wrapper_name in model.wrappers:
            if wrapper_name not in config.wrappers:
                raise ConfigError(
                    f"model {model_name!r} references unknown wrapper {wrapper_name!r}"
                )

    for experiment_name, experiment in config.experiments.items():
        for model_name in experiment.models:
            if model_name not in config.models:
                raise ConfigError(
                    f"experiment {experiment_name!r} references unknown model {model_name!r}"
                )
        for dataset_name in experiment.datasets:
            if dataset_name not in config.datasets:
                raise ConfigError(
                    f"experiment {experiment_name!r} references unknown dataset {dataset_name!r}"
                )
        for metric_name in experiment.metrics:
            if metric_name not in config.metrics:
                raise ConfigError(
                    f"experiment {experiment_name!r} references unknown metric {metric_name!r}"
                )
        if experiment.tuning.metric not in experiment.metrics:
            raise ConfigError(
                f"experiment {experiment_name!r} tunes on metric "
                f"{experiment.tuning.metric!r}, which is not in its metrics list"
            )


def load_config(config_dir: Path | str = "config") -> ProjectConfig:
    """Load, merge, validate, and cross-check the project configuration."""

    raw = load_toml_files(config_dir)
    try:
        config = TypeAdapter(ProjectConfig).validate_python(raw)
    except ValidationError as error:
        raise ConfigError(f"configuration validation failed:\n{error}") from error
    _validate_references(config)
    return config


def config_to_dict(config: ProjectConfig) -> dict[str, Any]:
    """Return a JSON-serializable representation of ``config``."""

    return TypeAdapter(ProjectConfig).dump_python(config, mode="json")


def resolve_path(value: str | Path, root: Path | str) -> Path:
    """Resolve ``value`` relative to the repository root, never the working directory."""

    path = Path(value)
    return path if path.is_absolute() else Path(root) / path


__all__ = [
    "ConfigError",
    "CrossValidationConfig",
    "CrossValidationSpec",
    "DatasetSpec",
    "MetricSpec",
    "ModelSpec",
    "ModelStyle",
    "NestedCrossValidationExperimentSpec",
    "ParameterSpec",
    "PlotConfig",
    "PlotStyle",
    "PreprocessorSpec",
    "ProjectConfig",
    "TuningOverrides",
    "TuningSpec",
    "WrapperSpec",
    "config_to_dict",
    "load_config",
    "load_toml_files",
    "resolve_path",
]
