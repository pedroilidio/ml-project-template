import numpy as np
import pytest
from sklearn.exceptions import UndefinedMetricWarning
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, balanced_accuracy_score, roc_auc_score

from mlproject.config import MetricSpec
from mlproject.evaluation import (
    Metric,
    MetricSet,
    ScoringError,
    auroc,
    binary_auroc,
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


class _CountingEstimator:
    def __init__(self, prediction):
        self.prediction = prediction
        self.predict_calls = 0

    def predict(self, X):
        self.predict_calls += 1
        return np.full(len(X), self.prediction)


def fitted_logistic_model() -> tuple[object, np.ndarray, np.ndarray]:
    rng = np.random.default_rng(0)
    X = rng.normal(size=(30, 3))
    y = (X[:, 0] + 0.5 * X[:, 1] > 0).astype(int)
    model = LogisticRegression().fit(X, y)
    return model, X, y


def accuracy_spec(**overrides) -> MetricSpec:
    values = {
        "import_path": "sklearn.metrics.accuracy_score",
        "higher_is_better": True,
        "prediction_methods": ("predict",),
    }
    values.update(overrides)
    return MetricSpec(**values)


def test_metric_from_spec_builds_a_runtime_metric() -> None:
    metric = Metric.from_spec("accuracy", accuracy_spec())

    assert metric.name == "accuracy"
    assert metric.metric_func is accuracy_score
    assert metric.prediction_methods == ("predict",)
    assert metric.higher_is_better is True
    assert dict(metric.parameters) == {}


def test_metric_from_spec_rejects_unknown_import() -> None:
    spec = MetricSpec(
        import_path="mlproject.evaluation.not_a_metric",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    with pytest.raises(ScoringError, match="has no attribute"):
        Metric.from_spec("bad", spec)


def test_metric_parameters_are_read_only() -> None:
    metric = Metric.from_spec("accuracy", accuracy_spec(parameters={"normalize": True}))

    with pytest.raises(TypeError):
        metric.parameters["normalize"] = False  # type: ignore[index]


def test_metric_selects_first_available_prediction_method() -> None:
    spec = MetricSpec(
        import_path="sklearn.metrics.accuracy_score",
        higher_is_better=True,
        prediction_methods=("decision_function", "predict_proba", "predict"),
    )

    metric = Metric.from_spec("accuracy", spec)

    assert metric.select_prediction_method(_ProbaOnlyEstimator()) == "predict_proba"


def test_metric_rejects_missing_prediction_methods() -> None:
    metric = Metric.from_spec("accuracy", accuracy_spec())

    with pytest.raises(ScoringError, match="no available prediction method"):
        metric.select_prediction_method(_NoPredictionEstimator())


def test_metric_score_returns_value_and_prediction_metadata() -> None:
    model, X, y = fitted_logistic_model()
    metric = Metric.from_spec("accuracy", accuracy_spec())

    result = metric.score(model, X, y)

    assert result.metric_name == "accuracy"
    assert result.prediction_method == "predict"
    assert result.prediction_shape == (len(y),)
    assert result.value == pytest.approx(accuracy_score(y, model.predict(X)))


def test_metric_score_passes_parameters() -> None:
    model, X, y = fitted_logistic_model()
    metric = Metric.from_spec(
        "accuracy_count",
        accuracy_spec(parameters={"normalize": False}),
    )

    result = metric.score(model, X, y)

    assert result.value == pytest.approx(
        float(accuracy_score(y, model.predict(X), normalize=False))
    )


def test_metric_score_uses_probability_output_for_auroc() -> None:
    model, X, y = fitted_logistic_model()
    spec = MetricSpec(
        import_path="mlproject.evaluation.binary_auroc",
        higher_is_better=True,
        prediction_methods=("predict_proba",),
    )
    metric = Metric.from_spec("auroc", spec)

    result = metric.score(model, X, y)

    assert result.prediction_method == "predict_proba"
    assert result.prediction_shape == (len(y), 2)
    assert result.value == pytest.approx(roc_auc_score(y, model.predict_proba(X)[:, 1]))


def test_metric_score_rejects_non_scalar_results() -> None:
    model = _ConstantEstimator(0)
    y = np.array([0, 0, 1, 1])
    spec = MetricSpec(
        import_path="sklearn.metrics.confusion_matrix",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    with pytest.raises(ScoringError, match="expected a scalar"):
        Metric.from_spec("confusion", spec).score(model, np.zeros((4, 1)), y)


def test_metric_score_rejects_non_finite_results() -> None:
    model = _ConstantEstimator(0.5)
    y = np.zeros(4)
    spec = MetricSpec(
        import_path="sklearn.metrics.roc_auc_score",
        higher_is_better=True,
        prediction_methods=("predict",),
    )

    with pytest.warns(UndefinedMetricWarning), pytest.raises(ScoringError, match="non-finite"):
        Metric.from_spec("auroc", spec).score(model, np.zeros((4, 1)), y)


def test_metric_set_scores_every_metric_and_caches_predictions() -> None:
    specs = {
        "accuracy": accuracy_spec(),
        "balanced_accuracy": MetricSpec(
            import_path="sklearn.metrics.balanced_accuracy_score",
            higher_is_better=True,
            prediction_methods=("predict",),
        ),
    }
    metric_set = MetricSet.from_specs(specs)
    model = _CountingEstimator(1)
    X = np.zeros((4, 1))
    y = np.array([0, 0, 1, 1])

    results = metric_set.score(model, X, y)

    assert set(results) == {"accuracy", "balanced_accuracy"}
    assert model.predict_calls == 1
    assert results["accuracy"].value == pytest.approx(0.5)
    assert results["balanced_accuracy"].value == pytest.approx(
        balanced_accuracy_score(y, model.predict(X))
    )


def test_metric_set_lookup_and_duplicate_validation() -> None:
    metric = Metric.from_spec("accuracy", accuracy_spec())
    metric_set = MetricSet(metrics=(metric,))

    assert metric_set["accuracy"] is metric
    with pytest.raises(KeyError, match="not in the set"):
        metric_set["missing"]
    with pytest.raises(ValueError, match="duplicate names"):
        MetricSet(metrics=(metric, metric))


def test_metric_set_fails_loudly_when_a_metric_fails() -> None:
    def failing_metric(y_true, y_pred):
        raise RuntimeError("metric exploded")

    broken = Metric(
        name="broken",
        metric_func=failing_metric,
        prediction_methods=("predict",),
    )
    metric_set = MetricSet(metrics=(broken,))

    with pytest.raises(RuntimeError, match="metric exploded"):
        metric_set.score(_ConstantEstimator(0), np.zeros((4, 1)), np.array([0, 0, 1, 1]))


def test_metric_set_requires_at_least_one_metric() -> None:
    with pytest.raises(ValueError, match="must not be empty"):
        MetricSet(metrics=())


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
