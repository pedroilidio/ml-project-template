from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pytest
from sklearn.calibration import CalibratedClassifierCV
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from mlproject.config import (
    ModelSpec,
    ParameterSpec,
    PreprocessorSpec,
    WrapperSpec,
    load_config,
)
from mlproject.pipeline import (
    ModelError,
    build_pipeline,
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
            "alpha": ParameterSpec(default=1.0),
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
    assert pipeline.named_steps["model"].alpha == 1.0
    assert pipeline.named_steps["model"].max_iter == 1000
    assert "model__alpha" in pipeline.get_params()

    pipeline.fit(X, y)
    predictions = pipeline.predict(X)
    assert predictions.shape == (X.shape[0],)


def test_parameter_override_reaches_the_base_estimator() -> None:
    pipeline = build_pipeline(
        logistic_model(),
        PREPROCESSORS,
        {},
        parameters={"alpha": 0.25},
    )

    assert pipeline.named_steps["model"].alpha == 0.25
    assert pipeline.named_steps["model"].max_iter == 1000


def test_unknown_configured_parameter_is_rejected() -> None:
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        parameters={"not_a_real_parameter": ParameterSpec(default=1)},
    )

    with pytest.raises(ModelError, match="could not construct model"):
        build_pipeline(model, PREPROCESSORS, {})


def test_unknown_parameter_override_is_rejected() -> None:
    with pytest.raises(ModelError, match="unknown parameters"):
        build_pipeline(logistic_model(), PREPROCESSORS, {}, parameters={"missing": 1})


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

    pipeline = build_pipeline(model, PREPROCESSORS, WRAPPERS, parameters={"alpha": 0.25})
    final = pipeline.named_steps["model"]

    assert isinstance(final, OneVsRestClassifier)
    assert isinstance(final.estimator, LogisticRegression)
    assert final.estimator.alpha == 0.25

    pipeline.fit(X, y)
    assert pipeline.predict(X).shape == (X.shape[0],)


def test_repository_models_build_pipelines() -> None:
    repository_root = Path(__file__).resolve().parents[1]
    config = load_config(repository_root / "config/classification")

    for model in config.models.values():
        pipeline = build_pipeline(model, config.preprocessors, config.wrappers)
        assert pipeline.steps[-1][0] == "model"


def test_nested_preprocessors_are_applied_in_order() -> None:
    X, y = binary_data()
    preprocessors = {
        "imputer": PreprocessorSpec(
            import_path="sklearn.impute.SimpleImputer",
            parameters={"strategy": ParameterSpec(default="mean")},
        ),
        "scaler": PreprocessorSpec(
            import_path="sklearn.preprocessing.StandardScaler",
            preprocessors=("imputer",),
        ),
    }

    pipeline = build_pipeline(
        logistic_model(preprocessors=("scaler",)),
        preprocessors,
        {},
    )
    pipeline.fit(X, y)

    scaler_component = pipeline.named_steps["scaler"]
    assert isinstance(scaler_component, Pipeline)
    assert [name for name, _ in scaler_component.steps] == ["imputer", "model"]
    assert isinstance(scaler_component.named_steps["imputer"], SimpleImputer)
    assert isinstance(scaler_component.named_steps["model"], StandardScaler)
    assert pipeline.predict(X).shape == (X.shape[0],)


def test_wrapper_preprocessors_run_before_the_wrapper() -> None:
    X, y = binary_data()
    wrappers = {
        "ovr": WrapperSpec(
            import_path="sklearn.multiclass.OneVsRestClassifier",
            preprocessors=("scaler",),
        ),
    }

    pipeline = build_pipeline(
        logistic_model(wrappers=("ovr",)),
        PREPROCESSORS,
        wrappers,
    )

    final = pipeline.named_steps["model"]
    assert isinstance(final, Pipeline)
    assert [name for name, _ in final.steps] == ["scaler", "model"]
    assert isinstance(final.named_steps["scaler"], StandardScaler)
    assert isinstance(final.named_steps["model"], OneVsRestClassifier)

    pipeline.fit(X, y)
    assert pipeline.predict(X).shape == (X.shape[0],)


def test_nested_wrappers_wrap_the_base_in_order() -> None:
    wrappers = {
        "ovr": WrapperSpec(
            import_path="sklearn.multiclass.OneVsRestClassifier",
            wrappers=("calibrated",),
        ),
        "calibrated": WrapperSpec(import_path="sklearn.calibration.CalibratedClassifierCV"),
    }

    pipeline = build_pipeline(
        logistic_model(wrappers=("ovr",)),
        PREPROCESSORS,
        wrappers,
    )

    final = pipeline.named_steps["model"]
    assert isinstance(final, CalibratedClassifierCV)
    assert isinstance(final.estimator, OneVsRestClassifier)
    assert isinstance(final.estimator.estimator, LogisticRegression)


def test_nested_parameters_reach_their_components() -> None:
    preprocessors = {
        "scaler": PreprocessorSpec(
            import_path="sklearn.preprocessing.StandardScaler",
            parameters={
                "with_mean": ParameterSpec(
                    default=True,
                    distribution="categorical",
                    choices=(True, False),
                )
            },
        ),
    }
    wrappers = {
        "ovr": WrapperSpec(
            import_path="sklearn.multiclass.OneVsRestClassifier",
            parameters={
                "n_jobs": ParameterSpec(
                    default=1,
                    distribution="int",
                    low=1,
                    high=4,
                    step=1,
                )
            },
        ),
    }

    pipeline = build_pipeline(
        logistic_model(preprocessors=("scaler",), wrappers=("ovr",)),
        preprocessors,
        wrappers,
        parameters={"scaler__with_mean": False, "ovr__n_jobs": 3},
    )

    assert pipeline.named_steps["scaler"].with_mean is False
    assert pipeline.named_steps["model"].n_jobs == 3


def test_unknown_nested_parameter_override_is_rejected() -> None:
    with pytest.raises(ModelError, match="unknown parameters"):
        build_pipeline(
            logistic_model(preprocessors=("scaler",)),
            PREPROCESSORS,
            {},
            parameters={"scaler__missing": 1},
        )


def test_build_pipeline_rejects_component_cycle() -> None:
    preprocessors = {
        "a": PreprocessorSpec(
            import_path="sklearn.preprocessing.StandardScaler",
            preprocessors=("b",),
        ),
        "b": PreprocessorSpec(
            import_path="sklearn.preprocessing.StandardScaler",
            preprocessors=("a",),
        ),
    }

    with pytest.raises(ModelError, match="configuration cycle detected"):
        build_pipeline(logistic_model(preprocessors=("a",)), preprocessors, {})


def test_build_pipeline_rejects_unknown_model_reference() -> None:
    with pytest.raises(ModelError, match="unknown preprocessor"):
        build_pipeline(logistic_model(preprocessors=("missing",)), {}, {})
