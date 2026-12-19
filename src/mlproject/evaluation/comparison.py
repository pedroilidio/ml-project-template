"""Friedman/Nemenyi comparison of models across datasets."""

from __future__ import annotations

from dataclasses import dataclass

import pandas as pd
import scikit_posthocs as sp
from scipy.stats import friedmanchisquare


class ComparisonError(ValueError):
    """Raised when a model-comparison matrix is invalid."""


@dataclass(frozen=True, kw_only=True, slots=True)
class ModelComparison:
    """Model scores, ranks, and Friedman/Nemenyi results."""

    scores: pd.DataFrame
    ranks: pd.DataFrame
    average_ranks: pd.Series
    friedman_statistic: float
    friedman_pvalue: float
    nemenyi_pvalues: pd.DataFrame


def compare_models(scores: pd.DataFrame, *, higher_is_better: bool = True) -> ModelComparison:
    """Compare models across datasets with Friedman and Nemenyi tests.

    Rows are datasets and columns are models. The input is a single score per
    dataset/model, typically the mean outer-fold value.
    """

    if scores.empty or scores.shape[1] < 3:
        raise ComparisonError("comparison needs at least three models and one dataset")
    if scores.isna().any().any():
        raise ComparisonError("comparison scores contain missing values")

    ordered = scores.sort_index(axis=1)
    ranks = ordered.rank(axis=1, ascending=not higher_is_better, method="average")
    average_ranks = ranks.mean(axis=0)

    # The Nemenyi implementation ranks ascending, so lower is better.
    test_scores = -ordered if higher_is_better else ordered
    statistic, pvalue = friedmanchisquare(
        *(test_scores[column].to_numpy() for column in test_scores.columns)
    )
    nemenyi = sp.posthoc_nemenyi_friedman(test_scores)
    nemenyi = nemenyi.loc[ordered.columns, ordered.columns]

    return ModelComparison(
        scores=ordered,
        ranks=ranks,
        average_ranks=average_ranks,
        friedman_statistic=float(statistic),
        friedman_pvalue=float(pvalue),
        nemenyi_pvalues=nemenyi,
    )
