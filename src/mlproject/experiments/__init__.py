"""Experiment preflight, nested-CV orchestration, and runner entry points."""

from .preflight import PreflightCheck, PreflightError, PreflightReport, run_preflight
from .runner import (
    AggregateScore,
    ExperimentError,
    ExperimentResult,
    FoldResult,
    run_experiment,
)

__all__ = [
    "AggregateScore",
    "ExperimentError",
    "ExperimentResult",
    "FoldResult",
    "PreflightCheck",
    "PreflightError",
    "PreflightReport",
    "run_experiment",
    "run_preflight",
]
