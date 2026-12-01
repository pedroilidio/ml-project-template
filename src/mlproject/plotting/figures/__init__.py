"""Reusable figure specifications."""

from .calibration import CalibrationCurveFigure
from .critical_difference import plot_critical_difference
from .histogram import HistogramFigure

__all__ = ["CalibrationCurveFigure", "HistogramFigure", "plot_critical_difference"]
