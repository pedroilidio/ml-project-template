"""Optuna's own matplotlib visualizations, wrapped as figures."""

from __future__ import annotations

import optuna
import optuna.visualization.matplotlib as optuna_plots
from matplotlib.figure import Figure


def _as_figure(plotted: object) -> Figure:
    if isinstance(plotted, Figure):
        return plotted
    figure = getattr(plotted, "figure", None)
    if isinstance(figure, Figure):
        return figure
    raise TypeError(f"expected a matplotlib Figure or Axes, got {type(plotted)!r}")


def optimization_history(study: optuna.Study) -> Figure:
    """Figure showing the best value after each completed trial."""

    return _as_figure(optuna_plots.plot_optimization_history(study))


def parameter_importances(study: optuna.Study) -> Figure:
    """Figure showing the relative importance of the tuned parameters."""

    return _as_figure(optuna_plots.plot_param_importances(study))
