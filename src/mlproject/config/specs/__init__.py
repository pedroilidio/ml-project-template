"""Typed configuration records for datasets, models, metrics, and experiments."""

from .common import DistributionName, ParameterSpec, TaskType
from .datasets import DatasetSpec
from .experiments import (
    CrossValidationConfig,
    CrossValidationSpec,
    ExperimentSelection,
    NestedCrossValidationExperimentSpec,
    SelectionSpec,
    TuningSpec,
)
from .metrics import MetricSpec
from .models import ModelSpec, ModelStyle, TuningOverrides
from .plotting import PlotConfig, PlotStyle
from .preprocessors import PreprocessorSpec
from .wrappers import WrapperSpec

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
