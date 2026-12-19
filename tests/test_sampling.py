from __future__ import annotations

from typing import Any

import optuna
from sklearn.pipeline import Pipeline

from mlproject.config import ModelSpec, ParameterSpec, PreprocessorSpec, WrapperSpec
from mlproject.pipeline import build_pipeline
from mlproject.tuning import sample_parameters


def test_parameter_sampling_returns_defaults_and_tuned_values() -> None:
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        parameters={
            "alpha": ParameterSpec(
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

    assert 1e-3 <= captured["alpha"] <= 10.0
    assert captured["max_iter"] == 1000
    assert captured["solver"] in {"lbfgs", "liblinear"}

    pipeline = build_pipeline(model, {}, {}, parameters=captured)
    assert captured["alpha"] == pipeline.named_steps["model"].alpha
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


def test_nested_parameters_are_sampled_with_path_qualified_names() -> None:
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
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        parameters={
            "alpha": ParameterSpec(
                default=1.0,
                distribution="float",
                low=0.1,
                high=1.0,
            )
        },
        preprocessors=("scaler",),
        wrappers=("ovr",),
    )
    study = optuna.create_study(direction="maximize")
    captured: dict[str, Any] = {}

    def objective(trial: optuna.Trial) -> float:
        captured.update(sample_parameters(trial, model, preprocessors, wrappers))
        return 1.0

    study.optimize(objective, n_trials=1)

    assert {"alpha", "scaler__with_mean", "ovr__n_jobs"} <= set(captured)
    pipeline = build_pipeline(model, preprocessors, wrappers, parameters=captured)
    assert pipeline.named_steps["scaler"].with_mean == captured["scaler__with_mean"]
    assert pipeline.named_steps["model"].n_jobs == captured["ovr__n_jobs"]


def test_reused_component_at_two_paths_gets_distinct_parameter_names() -> None:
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
            preprocessors=("scaler",),
        ),
    }
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        preprocessors=("scaler",),
        wrappers=("ovr",),
    )

    pipeline = build_pipeline(
        model,
        preprocessors,
        wrappers,
        parameters={"scaler__with_mean": False, "ovr__scaler__with_mean": True},
    )

    assert pipeline.named_steps["scaler"].with_mean is False
    wrapper_component = pipeline.named_steps["model"]
    assert isinstance(wrapper_component, Pipeline)
    assert wrapper_component.named_steps["scaler"].with_mean is True
