"""Metric callables, prediction-method resolution, and scoring."""

from .metrics import binary_auroc
from .scoring import (
    ScoringError,
    ScoringResult,
    load_metric,
    score_metric,
    select_prediction_method,
)

__all__ = [
    "ScoringError",
    "ScoringResult",
    "binary_auroc",
    "load_metric",
    "score_metric",
    "select_prediction_method",
]
