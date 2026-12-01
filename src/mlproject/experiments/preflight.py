"""Static and dynamic checks before a nested-CV run.

Static checks load the selected datasets, build the split plans, import every metric,
and construct every model pipeline with its configured defaults. Dynamic checks sample
one configuration per model, fit on an inner training fold, and call every configured
metric on the corresponding inner validation fold. Outer test rows are never used.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import optuna

from mlproject.config import ProjectConfig, resolve_experiment_selection
from mlproject.data import CVPlan, load_dataset, make_cv_plan
from mlproject.evaluation import load_metric, score_metric
from mlproject.models import build_pipeline
from mlproject.tuning import resolve_tuning, sample_parameters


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


def run_preflight(
    config: ProjectConfig,
    experiment_name: str,
    root: Path | str = ".",
    *,
    dynamic: bool = True,
) -> PreflightReport:
    """Run static checks and, optionally, the dynamic smoke checks."""

    if experiment_name not in config.experiments:
        raise PreflightError(f"unknown experiment {experiment_name!r}")
    experiment = config.experiments[experiment_name]
    selection = resolve_experiment_selection(config, experiment, experiment_name)

    for metric_name in selection.metrics:
        load_metric(config.metrics[metric_name])
    datasets = {
        name: load_dataset(name, config.datasets[name], root) for name in selection.datasets
    }
    plans: dict[str, CVPlan] = {
        name: make_cv_plan(
            dataset,
            experiment.cross_validation.outer,
            experiment.cross_validation.inner,
        )
        for name, dataset in datasets.items()
    }

    for model_name in selection.models:
        build_pipeline(
            config.models[model_name],
            config.preprocessors,
            config.wrappers,
        )

    if not dynamic:
        return PreflightReport(
            experiment_name=experiment_name,
            models=selection.models,
            datasets=selection.datasets,
            metrics=selection.metrics,
            checks=(),
        )

    sampled = {
        model_name: _sample_configuration(
            config.models[model_name],
            resolve_tuning(experiment.tuning, config.models[model_name].tuning).seed,
        )
        for model_name in selection.models
    }

    checks: list[PreflightCheck] = []
    for dataset_name, dataset in datasets.items():
        outer = plans[dataset_name].folds[0]
        inner = outer.inner[0]
        X_train = dataset.features.iloc[inner.train_idx]
        y_train = dataset.targets.iloc[inner.train_idx]
        X_test = dataset.features.iloc[inner.test_idx]
        y_test = dataset.targets.iloc[inner.test_idx]

        for model_name in selection.models:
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
        experiment_name=experiment_name,
        models=selection.models,
        datasets=selection.datasets,
        metrics=selection.metrics,
        checks=tuple(checks),
    )
