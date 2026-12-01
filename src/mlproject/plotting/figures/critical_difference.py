"""Critical-difference diagram for model comparisons."""

from __future__ import annotations

import matplotlib.pyplot as plt
import pandas as pd
import scikit_posthocs as sp
from matplotlib.figure import Figure


def plot_critical_difference(
    average_ranks: pd.Series,
    nemenyi_pvalues: pd.DataFrame,
    *,
    title: str | None = None,
) -> Figure:
    """Draw a scikit-posthocs critical-difference diagram."""

    _, ax = plt.subplots()
    sp.critical_difference_diagram(average_ranks, nemenyi_pvalues, ax=ax)
    if title:
        ax.set_title(title)
    return ax.figure
