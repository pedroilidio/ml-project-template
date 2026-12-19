"""Experiment preparation, preflight, nested-CV orchestration, and tracking."""

from .outputs import OutputError, OutputPaths, write_experiment_outputs
from .preflight import PreflightCheck, PreflightError, PreflightReport, run_preflight
from .prepared import (
    DatasetInfo,
    ExperimentError,
    PreparedExperiment,
    prepare_experiment,
)
from .runner import (
    AggregateScore,
    ExperimentResult,
    FoldResult,
    NestedCVRunner,
    run_experiment,
)
from .tracking import TrackedExperiment, run_and_log

__all__ = [
    "AggregateScore",
    "DatasetInfo",
    "ExperimentError",
    "ExperimentResult",
    "FoldResult",
    "NestedCVRunner",
    "OutputError",
    "OutputPaths",
    "PreflightCheck",
    "PreflightError",
    "PreflightReport",
    "PreparedExperiment",
    "TrackedExperiment",
    "prepare_experiment",
    "run_and_log",
    "run_experiment",
    "run_preflight",
    "write_experiment_outputs",
]
