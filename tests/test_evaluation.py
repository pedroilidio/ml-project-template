import numpy as np
import pytest
from sklearn.metrics import roc_auc_score

from mlproject.evaluation import binary_auroc


@pytest.fixture
def binary_data() -> tuple[np.ndarray, np.ndarray]:
    y_true = np.array([0, 0, 1, 1])
    probabilities = np.array(
        [
            [0.9, 0.1],
            [0.8, 0.2],
            [0.3, 0.7],
            [0.1, 0.9],
        ]
    )
    return y_true, probabilities


def test_binary_auroc_uses_positive_probability_column(binary_data) -> None:
    y_true, probabilities = binary_data

    value = binary_auroc(y_true, probabilities)

    assert value == pytest.approx(roc_auc_score(y_true, probabilities[:, 1]))


def test_binary_auroc_accepts_one_dimensional_scores(binary_data) -> None:
    y_true, probabilities = binary_data
    scores = probabilities[:, 1]

    value = binary_auroc(y_true, scores)

    assert value == pytest.approx(roc_auc_score(y_true, scores))


def test_binary_auroc_rejects_multiclass_probabilities(binary_data) -> None:
    y_true, _ = binary_data
    probabilities = np.array(
        [
            [0.8, 0.1, 0.1],
            [0.1, 0.8, 0.1],
            [0.1, 0.1, 0.8],
            [0.2, 0.2, 0.6],
        ]
    )

    with pytest.raises(ValueError, match="two-column probability"):
        binary_auroc(y_true, probabilities)


def test_binary_auroc_rejects_non_binary_target_shape(binary_data) -> None:
    _, probabilities = binary_data
    y_true = np.array([[0, 1], [1, 0], [0, 0], [1, 1]])

    with pytest.raises(ValueError, match="1D y_true"):
        binary_auroc(y_true, probabilities)


def test_binary_auroc_rejects_length_mismatch(binary_data) -> None:
    y_true, probabilities = binary_data

    with pytest.raises(ValueError, match="different lengths"):
        binary_auroc(y_true, probabilities[:2])
