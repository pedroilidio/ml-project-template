"""Experiment preflight, nested-CV orchestration, and runner entry points."""

from .preflight import PreflightCheck, PreflightError, PreflightReport, run_preflight
from .runner import (
    AggregateScore,
    DatasetInfo,
    ExperimentError,
    ExperimentResult,
    FoldResult,
    run_experiment,
)
from .tracking import TrackedExperiment, run_and_log

__all__ = [
    "AggregateScore",
    "DatasetInfo",
    "ExperimentError",
    "ExperimentResult",
    "FoldResult",
    "PreflightCheck",
    "PreflightError",
    "PreflightReport",
    "TrackedExperiment",
    "run_and_log",
    "run_experiment",
    "run_preflight",
]
