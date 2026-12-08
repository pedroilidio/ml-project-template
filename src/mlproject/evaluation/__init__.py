"""Metric callables, metric objects, prediction-method resolution, and scoring."""

from .comparison import ComparisonError, ModelComparison, compare_models
from .metrics import auroc, binary_auroc
from .scoring import Metric, MetricSet, ScoringError, ScoringResult

__all__ = [
    "ComparisonError",
    "Metric",
    "MetricSet",
    "ModelComparison",
    "ScoringError",
    "ScoringResult",
    "auroc",
    "binary_auroc",
    "compare_models",
]
