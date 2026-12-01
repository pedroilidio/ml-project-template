"""Declarative figures and tables for research outputs."""

from .base import (
    FigureSpec,
    SubsetInfo,
    TableSpec,
    build_table,
    iter_subsets,
    save_figure,
    save_table,
)
from .figures import CalibrationCurveFigure, HistogramFigure, plot_critical_difference
from .style import label, slugify, use_style

__all__ = [
    "CalibrationCurveFigure",
    "FigureSpec",
    "HistogramFigure",
    "SubsetInfo",
    "TableSpec",
    "build_table",
    "iter_subsets",
    "label",
    "plot_critical_difference",
    "save_figure",
    "save_table",
    "slugify",
    "use_style",
]
