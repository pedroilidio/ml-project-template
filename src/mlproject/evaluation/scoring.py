"""Metric objects, prediction-method resolution, and fold-level scoring.

A :class:`Metric` owns the metric callable, its ordered prediction methods, its
parameters, and its optimization direction. A :class:`MetricSet` scores several
metrics together and computes each prediction method at most once per call.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from types import MappingProxyType
from typing import Any

import numpy as np

from mlproject.config import MetricSpec
from mlproject.imports import ImportPathError, import_attribute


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


@dataclass(frozen=True, kw_only=True, slots=True)
class Metric:
    """Runtime metric: callable, prediction methods, parameters, and direction."""

    name: str
    metric_func: Callable[..., Any]
    prediction_methods: tuple[str, ...]
    parameters: Mapping[str, Any] = field(default_factory=lambda: MappingProxyType({}))
    higher_is_better: bool = True

    def __post_init__(self) -> None:
        if not self.name.strip():
            raise ValueError("metric name must not be empty")
        if not self.prediction_methods:
            raise ValueError("metric needs at least one prediction method")
        if any(not method.strip() for method in self.prediction_methods):
            raise ValueError("metric prediction method names must not be empty")
        object.__setattr__(self, "prediction_methods", tuple(self.prediction_methods))
        object.__setattr__(self, "parameters", MappingProxyType(dict(self.parameters)))

    @classmethod
    def from_spec(cls, name: str, spec: MetricSpec) -> Metric:
        """Build a runtime metric from its configuration spec."""

        try:
            metric_func = import_attribute(spec.import_path, "metric")
        except ImportPathError as error:
            raise ScoringError(str(error)) from error
        return cls(
            name=name,
            metric_func=metric_func,
            prediction_methods=tuple(spec.prediction_methods),
            parameters=MappingProxyType(dict(spec.parameters)),
            higher_is_better=spec.higher_is_better,
        )

    def select_prediction_method(self, estimator: Any) -> str:
        """Return the first configured prediction method available on ``estimator``."""

        for method in self.prediction_methods:
            if callable(getattr(estimator, method, None)):
                return method
        configured = ", ".join(repr(method) for method in self.prediction_methods)
        raise ScoringError(
            f"metric {self.name!r} has no available prediction method; configured: {configured}"
        )

    def __call__(self, y_true: Any, y_pred: Any) -> float:
        """Call the metric function with the true and predicted targets."""

        value = self.metric_func(y_true, y_pred, **dict(self.parameters))
        return _finite_scalar(self.name, value)

    def score_prediction(
        self,
        y_true: Any,
        prediction: Any,
        method: str,
    ) -> ScoringResult:
        """Score one already-computed prediction and record its metadata."""

        return ScoringResult(
            metric_name=self.name,
            value=self(y_true, prediction),
            prediction_method=method,
            prediction_shape=tuple(np.shape(prediction)),
            prediction=prediction,
        )

    def score(self, estimator: Any, X: Any, y_true: Any) -> ScoringResult:
        """Select a prediction method, predict, and score one metric."""

        method = self.select_prediction_method(estimator)
        prediction = getattr(estimator, method)(X)
        return self.score_prediction(y_true, prediction, method)


@dataclass(frozen=True, kw_only=True, slots=True)
class MetricSet:
    """A non-empty set of uniquely named metrics."""

    metrics: tuple[Metric, ...]

    def __post_init__(self) -> None:
        object.__setattr__(self, "metrics", tuple(self.metrics))
        if not self.metrics:
            raise ValueError("metric set must not be empty")
        names = [metric.name for metric in self.metrics]
        duplicates = sorted({name for name in names if names.count(name) > 1})
        if duplicates:
            raise ValueError(f"metric set has duplicate names: {duplicates}")

    @classmethod
    def from_specs(cls, specs: Mapping[str, MetricSpec]) -> MetricSet:
        """Build a runtime metric set from named configuration specs."""

        return cls(
            metrics=tuple(Metric.from_spec(name=name, spec=spec) for name, spec in specs.items())
        )

    def __getitem__(self, name: str) -> Metric:
        for metric in self.metrics:
            if metric.name == name:
                return metric
        available = ", ".join(repr(metric.name) for metric in self.metrics)
        raise KeyError(f"metric {name!r} is not in the set; available: {available}")

    def score(
        self,
        estimator: Any,
        X: Any,
        y_true: Any,
    ) -> dict[str, ScoringResult]:
        """Score every metric, computing each prediction method at most once."""

        predictions: dict[str, Any] = {}
        results: dict[str, ScoringResult] = {}
        for metric in self.metrics:
            method = metric.select_prediction_method(estimator)
            if method not in predictions:
                predictions[method] = getattr(estimator, method)(X)
            results[metric.name] = metric.score_prediction(
                y_true,
                predictions[method],
                method,
            )
        return results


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
