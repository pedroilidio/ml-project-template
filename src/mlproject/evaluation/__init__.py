"""Metric callables, prediction-method resolution, and scoring."""

from .comparison import ComparisonError, ModelComparison, compare_models
from .metrics import auroc, binary_auroc
from .scoring import (
    ScoringError,
    ScoringResult,
    load_metric,
    score_metric,
    select_prediction_method,
)

__all__ = [
    "ComparisonError",
    "ModelComparison",
    "ScoringError",
    "ScoringResult",
    "auroc",
    "binary_auroc",
    "compare_models",
    "load_metric",
    "score_metric",
    "select_prediction_method",
]
