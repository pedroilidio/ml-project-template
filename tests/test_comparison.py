import matplotlib
import pytest

matplotlib.use("Agg")

import numpy as np
import pandas as pd
from matplotlib import pyplot as plt

from mlproject.evaluation import compare_models
from mlproject.plotting import plot_critical_difference


def test_compare_models_returns_ranks_and_tests() -> None:
    scores = pd.DataFrame(
        [
            [0.90, 0.80, 0.70],
            [0.85, 0.75, 0.65],
            [0.70, 0.80, 0.60],
            [0.95, 0.85, 0.75],
            [0.60, 0.70, 0.80],
            [0.75, 0.65, 0.55],
        ],
        index=[f"dataset_{index}" for index in range(6)],
        columns=["model_a", "model_b", "model_c"],
    )

    comparison = compare_models(scores)

    assert comparison.ranks.shape == scores.shape
    assert comparison.average_ranks.index.tolist() == ["model_a", "model_b", "model_c"]
    assert np.isfinite(comparison.friedman_statistic)
    assert 0.0 <= comparison.friedman_pvalue <= 1.0
    assert comparison.nemenyi_pvalues.shape == (3, 3)
    assert np.allclose(comparison.nemenyi_pvalues, comparison.nemenyi_pvalues.T)


def test_critical_difference_diagram_returns_figure() -> None:
    scores = pd.DataFrame(
        [[0.9, 0.8, 0.7], [0.8, 0.7, 0.6], [0.7, 0.8, 0.9]],
        index=["a", "b", "c"],
        columns=["m1", "m2", "m3"],
    )
    comparison = compare_models(scores)

    figure = plot_critical_difference(
        comparison.average_ranks,
        comparison.nemenyi_pvalues,
        title="Synthetic comparison",
    )

    assert figure.axes
    assert figure.axes[0].get_title() == "Synthetic comparison"
    plt.close(figure)


def test_compare_models_requires_three_models() -> None:
    scores = pd.DataFrame(
        [[0.9, 0.8], [0.8, 0.7], [0.7, 0.8]],
        index=["a", "b", "c"],
        columns=["m1", "m2"],
    )

    with pytest.raises(ValueError, match="at least three models"):
        compare_models(scores)
