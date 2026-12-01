import numpy as np
import pytest
from sklearn.exceptions import UndefinedMetricWarning
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score

from mlproject.config import MetricSpec
from mlproject.evaluation import (
    ScoringError,
    auroc,
    binary_auroc,
    load_metric,
    score_metric,
    select_prediction_method,
)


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


class _ProbaOnlyEstimator:
    def predict_proba(self, X):
        return np.tile([0.4, 0.6], (len(X), 1))


class _NoPredictionEstimator:
    pass


class _ConstantEstimator:
    def __init__(self, prediction):
        self.prediction = prediction

    def predict(self, X):
        return np.full(len(X), self.prediction)


def fitted_logistic_model() -> tuple[object, np.ndarray, np.ndarray]:
    rng = np.random.default_rng(0)
    X = rng.normal(size=(30, 3))
    y = (X[:, 0] + 0.5 * X[:, 1] > 0).astype(int)
    model = LogisticRegression().fit(X, y)
    return model, X, y


def test_load_metric_returns_configured_callable() -> None:
    spec = MetricSpec(
        import_path="sklearn.metrics.accuracy_score",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    assert load_metric(spec) is accuracy_score


def test_load_metric_rejects_unknown_attribute() -> None:
    spec = MetricSpec(
        import_path="mlproject.evaluation.not_a_metric",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    with pytest.raises(ScoringError, match="has no attribute"):
        load_metric(spec)


def test_select_prediction_method_uses_first_available() -> None:
    spec = MetricSpec(
        import_path="sklearn.metrics.accuracy_score",
        higher_is_better=True,
        prediction_methods=("decision_function", "predict_proba", "predict"),
    )

    method = select_prediction_method(_ProbaOnlyEstimator(), spec)

    assert method == "predict_proba"


def test_select_prediction_method_rejects_missing_methods() -> None:
    spec = MetricSpec(
        import_path="sklearn.metrics.accuracy_score",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    with pytest.raises(ScoringError, match="no available prediction method"):
        select_prediction_method(_NoPredictionEstimator(), spec)


def test_score_metric_returns_value_and_prediction_metadata() -> None:
    model, X, y = fitted_logistic_model()
    spec = MetricSpec(
        import_path="sklearn.metrics.accuracy_score",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    result = score_metric("accuracy", spec, model, X, y)

    assert result.metric_name == "accuracy"
    assert result.prediction_method == "predict"
    assert result.prediction_shape == (len(y),)
    assert result.value == pytest.approx(accuracy_score(y, model.predict(X)))


def test_score_metric_passes_metric_parameters() -> None:
    model, X, y = fitted_logistic_model()
    spec = MetricSpec(
        import_path="sklearn.metrics.accuracy_score",
        higher_is_better=True,
        prediction_methods=("predict",),
        parameters={"normalize": False},
    )

    result = score_metric("accuracy_count", spec, model, X, y)

    assert result.value == pytest.approx(
        float(accuracy_score(y, model.predict(X), normalize=False))
    )


def test_score_metric_uses_probability_output_for_auroc() -> None:
    model, X, y = fitted_logistic_model()
    spec = MetricSpec(
        import_path="mlproject.evaluation.binary_auroc",
        higher_is_better=True,
        prediction_methods=("predict_proba",),
    )

    result = score_metric("auroc", spec, model, X, y)

    assert result.prediction_method == "predict_proba"
    assert result.prediction_shape == (len(y), 2)
    assert result.value == pytest.approx(roc_auc_score(y, model.predict_proba(X)[:, 1]))


def test_score_metric_rejects_non_scalar_results() -> None:
    model = _ConstantEstimator(0)
    y = np.array([0, 0, 1, 1])
    spec = MetricSpec(
        import_path="sklearn.metrics.confusion_matrix",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    with pytest.raises(ScoringError, match="expected a scalar"):
        score_metric("confusion", spec, model, np.zeros((4, 1)), y)


def test_score_metric_rejects_non_finite_results() -> None:
    model = _ConstantEstimator(0.5)
    y = np.zeros(4)
    spec = MetricSpec(
        import_path="sklearn.metrics.roc_auc_score",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    with pytest.warns(UndefinedMetricWarning), pytest.raises(ScoringError, match="non-finite"):
        score_metric("auroc", spec, model, np.zeros((4, 1)), y)


def test_auroc_selects_binary_probability_column(binary_data) -> None:
    y_true, probabilities = binary_data

    value = auroc(y_true, probabilities)

    assert value == pytest.approx(roc_auc_score(y_true, probabilities[:, 1]))


def test_auroc_accepts_multiclass_probabilities() -> None:
    y_true = np.array([0, 1, 2, 2])
    probabilities = np.array(
        [
            [0.8, 0.1, 0.1],
            [0.1, 0.8, 0.1],
            [0.1, 0.1, 0.8],
            [0.1, 0.2, 0.7],
        ]
    )

    value = auroc(y_true, probabilities, average="macro", multi_class="ovr")

    assert value == pytest.approx(
        roc_auc_score(y_true, probabilities, average="macro", multi_class="ovr")
    )
