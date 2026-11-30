"""Reusable figure specifications."""

from __future__ import annotations

from dataclasses import dataclass

import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from matplotlib.figure import Figure

from ..base import FigureSpec, SubsetInfo
from ..style import label, use_style


@dataclass(frozen=True, kw_only=True, slots=True)
class HistogramFigure(FigureSpec):
    """Distribution of one column, optionally faceted by other columns or index levels."""

    name: str = "histogram"
    column: str = "value"
    bins: int = 30

    def render(self, data: pd.DataFrame, info: SubsetInfo) -> Figure:
        values = data[self.column].dropna()
        with use_style(self.style):
            figure, axis = plt.subplots(figsize=self.style.figure_size)
            axis.hist(
                values,
                bins=self.bins,
                color=sns.color_palette(self.style.palette)[0],
                edgecolor="white",
                linewidth=0.4,
            )
            axis.set_xlabel(label(self.column))
            axis.set_ylabel("Count")
            title = self.description or label(self.name)
            if info.group != "all":
                title = f"{title} ({info.group})"
            axis.set_title(title)
            figure.tight_layout()
        return figure
