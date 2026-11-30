"""Configuration and experiment tracking for the project.

Tracking helpers are loaded lazily so importing the configuration layer does not pull
in MLflow (and its dependency stack).
"""

from __future__ import annotations

from typing import Any

from .config import (
    ConfigError,
    ProjectConfig,
    config_to_dict,
    load_config,
    load_toml_files,
    resolve_path,
)
from .constants import DEFAULT_TRACKING_URI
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

_TRACKING_EXPORTS = frozenset(
    {
        "configure_tracking",
        "git_metadata",
        "log_config",
        "log_dataset",
        "log_environment",
        "start_run",
    }
)


def __getattr__(name: str) -> Any:
    if name in _TRACKING_EXPORTS:
        from . import tracking

        return getattr(tracking, name)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


__all__ = [
    "DEFAULT_TRACKING_URI",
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
    "configure_tracking",
    "git_metadata",
    "load_config",
    "load_toml_files",
    "log_config",
    "log_dataset",
    "log_environment",
    "resolve_path",
    "start_run",
]
