"""Metric configuration records."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import field
from typing import Any

from pydantic.dataclasses import dataclass

from .common import _STRICT, _validate_import_path


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class MetricSpec:
    """One metric and the ordered estimator methods that can supply its input.

    ``prediction_methods`` is deliberately not validated here. Whether a method
    exists, whether it returns labels, values, probabilities, or scores, and whether
    the imported metric accepts that output all depend on the fitted estimator and
    the data. The experiment preflight resolves the method and calls the metric on a
    training-only slice before the expensive nested-CV run.
    """

    import_path: str
    higher_is_better: bool
    prediction_methods: tuple[str, ...]
    display_name: str = ""
    description: str = ""
    parameters: Mapping[str, Any] = field(default_factory=dict)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "metric")
        if not self.prediction_methods:
            raise ValueError("metric needs at least one prediction method")
