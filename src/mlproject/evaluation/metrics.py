"""Small, explicit metric callables used by experiment configurations.

The runner does not adapt prediction shapes. A metric is responsible for accepting
the output of the selected estimator method and returning a scalar. These helpers are
examples of that contract; project-specific metrics can live beside them or in a
project package.
"""

from __future__ import annotations

import numpy as np
from numpy.typing import ArrayLike
from sklearn.metrics import roc_auc_score


def binary_auroc(
    y_true: ArrayLike,
    prediction: ArrayLike,
    **parameters: object,
) -> float:
    """Area under the ROC curve for a binary target.

    Parameters
    ----------
    y_true:
        Shape ``(n_samples,)`` binary labels.
    prediction:
        Either shape ``(n_samples,)`` decision scores or shape
        ``(n_samples, 2)`` probabilities, in which case the second column is used.
        Multi-column probability matrices are rejected: this wrapper is binary-only.
    **parameters:
        Passed to :func:`sklearn.metrics.roc_auc_score`.

    Returns
    -------
    float
        The AUROC value.
    """

    truth = np.asarray(y_true)
    scores = np.asarray(prediction)

    if truth.ndim != 1:
        raise ValueError(f"binary_auroc expects 1D y_true, got shape {truth.shape}")
    if scores.ndim == 2:
        if scores.shape[1] != 2:
            raise ValueError(
                "binary_auroc expects a 1D score vector or a two-column probability "
                f"matrix, got shape {scores.shape}"
            )
        scores = scores[:, 1]
    elif scores.ndim != 1:
        raise ValueError(
            "binary_auroc expects a 1D score vector or a two-column probability "
            f"matrix, got shape {scores.shape}"
        )

    if scores.shape[0] != truth.shape[0]:
        raise ValueError(
            f"y_true and prediction have different lengths: {truth.shape[0]} != {scores.shape[0]}"
        )

    return float(roc_auc_score(truth, scores, **parameters))


def auroc(
    y_true: ArrayLike,
    prediction: ArrayLike,
    **parameters: object,
) -> float:
    """Area under the ROC curve for binary or multiclass targets.

    Binary probability matrices use their second column; multiclass probability or
    decision matrices are passed through to scikit-learn.
    """

    truth = np.asarray(y_true)
    scores = np.asarray(prediction)
    if scores.ndim == 2 and scores.shape[1] == 2:
        scores = scores[:, 1]
    return float(roc_auc_score(truth, scores, **parameters))
