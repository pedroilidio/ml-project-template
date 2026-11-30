from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import optuna
import pytest
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import StandardScaler

from mlproject.config import (
    ModelSpec,
    ParameterSpec,
    PreprocessorSpec,
    WrapperSpec,
    load_config,
)
from mlproject.models import (
    ModelError,
    available_prediction_methods,
    build_pipeline,
    sample_parameters,
)

PREPROCESSORS = {
    "scaler": PreprocessorSpec(import_path="sklearn.preprocessing.StandardScaler"),
}
WRAPPERS = {
    "ovr": WrapperSpec(import_path="sklearn.multiclass.OneVsRestClassifier"),
}


def logistic_model(**overrides: Any) -> ModelSpec:
    values: dict[str, Any] = {
        "import_path": "sklearn.linear_model.LogisticRegression",
        "parameters": {
            "C": ParameterSpec(default=1.0),
            "max_iter": ParameterSpec(default=1000),
        },
    }
    values.update(overrides)
    return ModelSpec(**values)


def binary_data() -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(0)
    X = rng.normal(size=(40, 3))
    y = (X[:, 0] + 0.5 * X[:, 1] > 0).astype(int)
    return X, y


def test_build_pipeline_orders_preprocessing_and_model() -> None:
    X, y = binary_data()
    pipeline = build_pipeline(
        logistic_model(preprocessors=("scaler",)),
        PREPROCESSORS,
        {},
    )

    assert [name for name, _ in pipeline.steps] == ["scaler", "model"]
    assert isinstance(pipeline.named_steps["scaler"], StandardScaler)
    assert isinstance(pipeline.named_steps["model"], LogisticRegression)
    assert pipeline.named_steps["model"].C == 1.0
    assert pipeline.named_steps["model"].max_iter == 1000
    assert "model__C" in pipeline.get_params()

    pipeline.fit(X, y)
    predictions = pipeline.predict(X)
    assert predictions.shape == (X.shape[0],)


def test_parameter_override_reaches_the_base_estimator() -> None:
    pipeline = build_pipeline(
        logistic_model(),
        PREPROCESSORS,
        {},
        parameters={"C": 0.25},
    )

    assert pipeline.named_steps["model"].C == 0.25
    assert pipeline.named_steps["model"].max_iter == 1000


def test_unknown_configured_parameter_is_rejected() -> None:
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        parameters={"not_a_real_parameter": ParameterSpec(default=1)},
    )

    with pytest.raises(ModelError, match="unknown parameters"):
        build_pipeline(model, PREPROCESSORS, {})


def test_unknown_parameter_override_is_rejected() -> None:
    with pytest.raises(ModelError, match="unknown parameters"):
        build_pipeline(logistic_model(), PREPROCESSORS, {}, parameters={"missing": 1})


def test_unknown_preprocessor_is_rejected() -> None:
    model = logistic_model(preprocessors=("missing",))

    with pytest.raises(ModelError, match="unknown preprocessor"):
        build_pipeline(model, PREPROCESSORS, {})


def test_preprocessor_is_fitted_on_training_rows_only() -> None:
    X, y = binary_data()
    train_X, train_y = X[:30], y[:30]
    pipeline = build_pipeline(
        logistic_model(preprocessors=("scaler",)),
        PREPROCESSORS,
        {},
    )

    pipeline.fit(train_X, train_y)

    scaler = pipeline.named_steps["scaler"]
    np.testing.assert_allclose(scaler.mean_, train_X.mean(axis=0))
    assert not np.allclose(scaler.mean_, X.mean(axis=0))


def test_wrapper_receives_the_base_estimator() -> None:
    X, y = binary_data()
    model = logistic_model(wrappers=("ovr",))

    pipeline = build_pipeline(model, PREPROCESSORS, WRAPPERS, parameters={"C": 0.25})
    final = pipeline.named_steps["model"]

    assert isinstance(final, OneVsRestClassifier)
    assert isinstance(final.estimator, LogisticRegression)
    assert final.estimator.C == 0.25

    pipeline.fit(X, y)
    assert pipeline.predict(X).shape == (X.shape[0],)


def test_available_prediction_methods_reflects_the_final_estimator() -> None:
    X, y = binary_data()
    pipeline = build_pipeline(logistic_model(), PREPROCESSORS, {})
    pipeline.fit(X, y)

    assert available_prediction_methods(pipeline) == (
        "predict",
        "predict_proba",
        "decision_function",
    )


def test_parameter_sampling_returns_defaults_and_tuned_values() -> None:
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        parameters={
            "C": ParameterSpec(
                default=1.0,
                distribution="float",
                low=1e-3,
                high=10.0,
                log=True,
            ),
            "max_iter": ParameterSpec(default=1000),
            "solver": ParameterSpec(
                default="lbfgs",
                distribution="categorical",
                choices=("lbfgs", "liblinear"),
            ),
        },
    )
    study = optuna.create_study(direction="maximize")
    captured: dict[str, Any] = {}

    def objective(trial: optuna.Trial) -> float:
        captured.update(sample_parameters(trial, model))
        return 1.0

    study.optimize(objective, n_trials=1)

    assert 1e-3 <= captured["C"] <= 10.0
    assert captured["max_iter"] == 1000
    assert captured["solver"] in {"lbfgs", "liblinear"}

    pipeline = build_pipeline(model, PREPROCESSORS, {}, parameters=captured)
    assert captured["C"] == pipeline.named_steps["model"].C
    assert captured["solver"] == pipeline.named_steps["model"].solver


def test_integer_sampling_honours_step_and_bounds() -> None:
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        parameters={
            "max_iter": ParameterSpec(
                default=10,
                distribution="int",
                low=5,
                high=20,
                step=5,
            )
        },
    )
    study = optuna.create_study(direction="maximize")
    captured: dict[str, Any] = {}

    def objective(trial: optuna.Trial) -> float:
        captured.update(sample_parameters(trial, model))
        return 1.0

    study.optimize(objective, n_trials=1)

    assert isinstance(captured["max_iter"], int)
    assert 5 <= captured["max_iter"] <= 20
    assert captured["max_iter"] % 5 == 0


def test_repository_models_build_pipelines() -> None:
    repository_root = Path(__file__).resolve().parents[1]
    config = load_config(repository_root / "config/main")

    for model in config.models.values():
        pipeline = build_pipeline(model, config.preprocessors, config.wrappers)
        assert pipeline.steps[-1][0] == "model"
