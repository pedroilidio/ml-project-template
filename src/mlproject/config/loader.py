"""Typed project configuration loaded from TOML files.

Every ``.toml`` file below the selected configuration root is parsed and deep-merged
into one namespace. The selected root may be a single file or a directory; directories
are searched recursively. Each selected root is one coherent configuration, so a
parent containing several complete roots should not be selected. Filenames carry no
meaning: the TOML table headers are the schema. Duplicate keys across files are an
error, and unknown keys are rejected by Pydantic.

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
    ExperimentSelection,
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


def load_toml_files(config_path: Path | str) -> dict[str, Any]:
    """Parse and deep-merge one TOML file or a directory tree of TOML files.

    A file path loads exactly that file. A directory path is searched recursively;
    every ``.toml`` file below it belongs to the same configuration root. The caller
    is responsible for selecting one coherent root rather than a parent that contains
    several complete configurations.
    """

    path = Path(config_path)
    if path.is_file():
        if path.suffix != ".toml":
            raise ConfigError(f"configuration file must end in .toml: {path}")
        files = [path]
    elif path.is_dir():
        files = sorted(candidate for candidate in path.rglob("*.toml") if candidate.is_file())
        if not files:
            raise ConfigError(f"no .toml files found below configuration root {path}")
    else:
        raise ConfigError(f"configuration path does not exist: {path}")

    merged: dict[str, Any] = {}
    origins: dict[tuple[str, ...], Path] = {}
    for file_path in files:
        try:
            data = tomllib.loads(file_path.read_text(encoding="utf-8"))
        except tomllib.TOMLDecodeError as error:
            raise ConfigError(f"invalid TOML in {file_path}: {error}") from error
        _merge(merged, data, file_path, origins)
    return merged


def _resolve_dimension(
    experiment_name: str,
    dimension: str,
    all_names: tuple[str, ...],
    only_names: tuple[str, ...] | None,
    exclude_names: tuple[str, ...] | None,
) -> tuple[str, ...]:
    known = set(all_names)
    if only_names is not None:
        if only_names:
            unknown = [name for name in only_names if name not in known]
            if unknown:
                raise ConfigError(
                    f"experiment {experiment_name!r} only selects unknown {dimension}: {unknown}"
                )
            selected = only_names
        else:
            selected = all_names
    elif exclude_names is not None:
        if exclude_names:
            unknown = [name for name in exclude_names if name not in known]
            if unknown:
                raise ConfigError(
                    f"experiment {experiment_name!r} excludes unknown {dimension}: {unknown}"
                )
            excluded = set(exclude_names)
            selected = tuple(name for name in all_names if name not in excluded)
        else:
            selected = all_names
    else:
        selected = all_names

    if not selected:
        raise ConfigError(
            f"experiment {experiment_name!r} has no {dimension} after applying its selection"
        )
    return tuple(selected)


def resolve_experiment_selection(
    config: ProjectConfig,
    experiment: NestedCrossValidationExperimentSpec,
    experiment_name: str = "<experiment>",
) -> ExperimentSelection:
    """Resolve all/only/exclude into the effective experiment selection.

    ``only`` and ``exclude`` are mutually exclusive and are enforced when the
    experiment spec is constructed. Omitted dimensions mean all definitions for
    ``only`` and no exclusions for ``exclude``.
    """

    only = experiment.only
    exclude = experiment.exclude
    models = _resolve_dimension(
        experiment_name,
        "models",
        tuple(config.models),
        None if only is None else only.models,
        None if exclude is None else exclude.models,
    )
    datasets = _resolve_dimension(
        experiment_name,
        "datasets",
        tuple(config.datasets),
        None if only is None else only.datasets,
        None if exclude is None else exclude.datasets,
    )
    metrics = _resolve_dimension(
        experiment_name,
        "metrics",
        tuple(config.metrics),
        None if only is None else only.metrics,
        None if exclude is None else exclude.metrics,
    )
    if experiment.tuning.metric not in metrics:
        raise ConfigError(
            f"experiment {experiment_name!r} tunes on metric "
            f"{experiment.tuning.metric!r}, which is not in its effective metrics {metrics!r}"
        )
    return ExperimentSelection(models=models, datasets=datasets, metrics=metrics)


def _component_references(
    spec: PreprocessorSpec | WrapperSpec,
) -> tuple[tuple[str, str], ...]:
    return tuple(
        [("preprocessor", name) for name in spec.preprocessors]
        + [("wrapper", name) for name in spec.wrappers]
    )


def _validate_component_references(config: ProjectConfig) -> None:
    """Reject unknown nested references and component reference cycles."""

    component_specs: dict[tuple[str, str], PreprocessorSpec | WrapperSpec] = {
        ("preprocessor", name): spec for name, spec in config.preprocessors.items()
    }
    component_specs.update({("wrapper", name): spec for name, spec in config.wrappers.items()})

    for (kind, name), spec in component_specs.items():
        for reference_kind, reference_name in _component_references(spec):
            if (reference_kind, reference_name) not in component_specs:
                raise ConfigError(
                    f"{kind} {name!r} references unknown {reference_kind} {reference_name!r}"
                )

    visited: set[tuple[str, str]] = set()
    visiting: set[tuple[str, str]] = set()

    def visit(key: tuple[str, str], stack: list[tuple[str, str]]) -> None:
        if key in visited:
            return
        if key in visiting:
            cycle = stack[stack.index(key) :]
            path = " -> ".join(f"{kind} {name!r}" for kind, name in cycle)
            raise ConfigError(f"configuration cycle detected: {path}")
        visiting.add(key)
        for reference in _component_references(component_specs[key]):
            visit(reference, [*stack, reference])
        visiting.remove(key)
        visited.add(key)

    for key in component_specs:
        visit(key, [key])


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

    _validate_component_references(config)

    for experiment_name, experiment in config.experiments.items():
        resolve_experiment_selection(config, experiment, experiment_name)


def load_config(config_path: Path | str = "config/main") -> ProjectConfig:
    """Load, merge, validate, and cross-check the project configuration."""

    raw = load_toml_files(config_path)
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
    "ExperimentSelection",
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
    "resolve_experiment_selection",
    "resolve_path",
]
