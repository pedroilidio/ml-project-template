"""Calibration curve built on scikit-learn's display object."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

import pandas as pd
from matplotlib.figure import Figure
from sklearn.calibration import CalibrationDisplay

from ..base import FigureSpec, SubsetInfo
from ..style import label, use_style


@dataclass(frozen=True, kw_only=True, slots=True)
class CalibrationCurveFigure(FigureSpec):
    """Reliability diagram for one probabilistic classifier."""

    name: str = "calibration_curve"
    probability_column: str = "probability"
    target_column: str = "target"
    n_bins: int = 10
    strategy: Literal["uniform", "quantile"] = "uniform"

    def render(self, data: pd.DataFrame, info: SubsetInfo) -> Figure:
        with use_style(self.style):
            display = CalibrationDisplay.from_predictions(
                data[self.target_column],
                data[self.probability_column],
                n_bins=self.n_bins,
                strategy=self.strategy,
                name=info.group if info.group != "all" else "model",
            )
            figure = display.figure_
            figure.set_size_inches(*self.style.figure_size)
            display.ax_.set_xlabel("Predicted probability")
            display.ax_.set_ylabel("Observed frequency")
            display.ax_.set_title(self.description or label(self.name))
            figure.tight_layout()
        return figure
