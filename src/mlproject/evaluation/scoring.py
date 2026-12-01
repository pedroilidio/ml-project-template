"""Resolve a metric's prediction method and score a fitted estimator.

The metric callable owns all prediction-shape handling. This module only selects the
first configured method that exists, calls the metric directly, and checks that the
result is a finite scalar.
"""

from __future__ import annotations

import importlib
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

import numpy as np

from mlproject.config import MetricSpec


class ScoringError(ValueError):
    """Raised when a metric cannot be imported or scored."""


@dataclass(frozen=True, kw_only=True, slots=True)
class ScoringResult:
    """One metric value and the prediction method that produced it."""

    metric_name: str
    value: float
    prediction_method: str
    prediction_shape: tuple[int, ...]
    prediction: Any = field(compare=False, repr=False)


def load_metric(spec: MetricSpec) -> Callable[..., Any]:
    """Import and validate the callable described by ``spec``."""

    module_name, separator, attribute = spec.import_path.rpartition(".")
    if not separator:
        raise ScoringError(f"metric import_path must be a dotted path, got {spec.import_path!r}")
    try:
        module = importlib.import_module(module_name)
    except ImportError as error:
        raise ScoringError(f"could not import metric module {module_name!r}: {error}") from error
    try:
        metric = getattr(module, attribute)
    except AttributeError as error:
        raise ScoringError(
            f"metric module {module_name!r} has no attribute {attribute!r}"
        ) from error
    if not callable(metric):
        raise ScoringError(f"metric import path {spec.import_path!r} is not callable")
    return metric


def select_prediction_method(estimator: Any, spec: MetricSpec) -> str:
    """Return the first configured prediction method available on ``estimator``."""

    for method in spec.prediction_methods:
        if callable(getattr(estimator, method, None)):
            return method
    configured = ", ".join(repr(method) for method in spec.prediction_methods)
    raise ScoringError(
        f"metric {spec.import_path!r} has no available prediction method; configured: {configured}"
    )


def _finite_scalar(metric_name: str, value: Any) -> float:
    array = np.asarray(value)
    if array.ndim != 0:
        raise ScoringError(
            f"metric {metric_name!r} returned shape {array.shape}, expected a scalar"
        )
    try:
        numeric = float(array.item())
    except (TypeError, ValueError) as error:
        raise ScoringError(
            f"metric {metric_name!r} returned a non-numeric value {value!r}"
        ) from error
    if not np.isfinite(numeric):
        raise ScoringError(f"metric {metric_name!r} returned a non-finite value")
    return numeric


def score_metric(
    name: str,
    spec: MetricSpec,
    estimator: Any,
    X: Any,
    y_true: Any,
) -> ScoringResult:
    """Call one configured metric through its first available prediction method."""

    metric = load_metric(spec)
    method = select_prediction_method(estimator, spec)
    prediction = getattr(estimator, method)(X)
    value = _finite_scalar(name, metric(y_true, prediction, **dict(spec.parameters)))
    return ScoringResult(
        metric_name=name,
        value=value,
        prediction_method=method,
        prediction_shape=tuple(np.shape(prediction)),
        prediction=prediction,
    )
