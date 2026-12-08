"""Typed configuration records for datasets, models, metrics, and experiments."""

from .components import (
    ModelSpec,
    ModelStyle,
    PreprocessorSpec,
    TuningOverrides,
    WrapperSpec,
)
from .core import DatasetSpec, DistributionName, MetricSpec, ParameterSpec, TaskType
from .experiment import (
    CrossValidationConfig,
    CrossValidationSpec,
    ExperimentSelection,
    NestedCrossValidationExperimentSpec,
    SelectionSpec,
    TuningSpec,
)
from .plotting import PlotConfig, PlotStyle

__all__ = [
    "CrossValidationConfig",
    "CrossValidationSpec",
    "DatasetSpec",
    "DistributionName",
    "ExperimentSelection",
    "MetricSpec",
    "ModelSpec",
    "ModelStyle",
    "NestedCrossValidationExperimentSpec",
    "ParameterSpec",
    "PlotConfig",
    "PlotStyle",
    "PreprocessorSpec",
    "SelectionSpec",
    "TaskType",
    "TuningOverrides",
    "TuningSpec",
    "WrapperSpec",
]
