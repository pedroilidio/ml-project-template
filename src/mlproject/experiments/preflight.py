"""Static and dynamic checks before a nested-CV run.

Static checks import every metric and construct every model pipeline with its
configured defaults. Dynamic checks sample one configuration per model, fit on an
inner training fold, and call every configured metric on the corresponding inner
validation fold. Outer test rows are never used. Datasets are processed one at a
time.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import optuna

from mlproject.data import load_dataset, make_cv_plan
from mlproject.evaluation import load_metric, score_metric
from mlproject.models import build_pipeline
from mlproject.tuning import resolve_tuning, sample_parameters

from .prepared import PreparedExperiment


class PreflightError(ValueError):
    """Raised when the selected experiment cannot pass preflight."""


@dataclass(frozen=True, kw_only=True, slots=True)
class PreflightCheck:
    """One successful metric call on training-only data."""

    model: str
    dataset: str
    metric: str
    prediction_method: str
    prediction_shape: tuple[int, ...]
    value: float


@dataclass(frozen=True, kw_only=True, slots=True)
class PreflightReport:
    """The selected experiment and any dynamic checks that were run."""

    experiment_name: str
    models: tuple[str, ...]
    datasets: tuple[str, ...]
    metrics: tuple[str, ...]
    checks: tuple[PreflightCheck, ...]


def _sample_configuration(model, seed: int) -> dict[str, Any]:
    study = optuna.create_study(
        direction="maximize",
        sampler=optuna.samplers.RandomSampler(seed=seed),
    )
    trial = study.ask()
    return sample_parameters(trial, model)


def run_preflight(prepared: PreparedExperiment, *, dynamic: bool = True) -> PreflightReport:
    """Run static checks and, optionally, the dynamic smoke checks."""

    config = prepared.config
    experiment = prepared.experiment
    selection = prepared.selection

    for metric_name in selection.metrics:
        load_metric(config.metrics[metric_name])
    for model_name in selection.models:
        build_pipeline(
            config.models[model_name],
            config.preprocessors,
            config.wrappers,
        )

    sampled = (
        {
            model_name: _sample_configuration(
                config.models[model_name],
                resolve_tuning(experiment.tuning, config.models[model_name].tuning).seed,
            )
            for model_name in selection.models
        }
        if dynamic
        else {}
    )

    checks: list[PreflightCheck] = []
    for dataset_name in selection.datasets:
        dataset = load_dataset(dataset_name, config.datasets[dataset_name], prepared.root)
        plan = make_cv_plan(
            dataset,
            experiment.cross_validation.outer,
            experiment.cross_validation.inner,
        )
        if not dynamic:
            continue

        for model_name in selection.models:
            inner = plan.folds[0].inner[0]
            X_train = dataset.features.iloc[inner.train_idx]
            y_train = dataset.targets.iloc[inner.train_idx]
            X_test = dataset.features.iloc[inner.test_idx]
            y_test = dataset.targets.iloc[inner.test_idx]

            pipeline = build_pipeline(
                config.models[model_name],
                config.preprocessors,
                config.wrappers,
                parameters=sampled[model_name],
            )
            pipeline.fit(X_train, y_train)
            for metric_name in selection.metrics:
                result = score_metric(
                    metric_name,
                    config.metrics[metric_name],
                    pipeline,
                    X_test,
                    y_test,
                )
                checks.append(
                    PreflightCheck(
                        model=model_name,
                        dataset=dataset_name,
                        metric=metric_name,
                        prediction_method=result.prediction_method,
                        prediction_shape=result.prediction_shape,
                        value=result.value,
                    )
                )

    return PreflightReport(
        experiment_name=prepared.experiment_name,
        models=selection.models,
        datasets=selection.datasets,
        metrics=selection.metrics,
        checks=tuple(checks),
    )
