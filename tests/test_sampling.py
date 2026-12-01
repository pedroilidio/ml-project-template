from __future__ import annotations

from typing import Any

import optuna

from mlproject.config import ModelSpec, ParameterSpec
from mlproject.models import build_pipeline
from mlproject.tuning import sample_parameters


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

    pipeline = build_pipeline(model, {}, {}, parameters=captured)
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
