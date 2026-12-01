"""Nested cross-validation runner and fold-level aggregation."""

from __future__ import annotations

import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass, field
from itertools import product
from pathlib import Path
from types import MappingProxyType
from typing import Any

import numpy as np
import pandas as pd

from mlproject.config import ProjectConfig, config_to_dict, resolve_experiment_selection
from mlproject.data import load_dataset, make_cv_plan
from mlproject.evaluation import ScoringResult, score_metric
from mlproject.models import build_pipeline
from mlproject.tuning import (
    StudyMetadata,
    format_study_name,
    resolve_tuning,
    tune_model,
)


class ExperimentError(ValueError):
    """Raised when a nested-CV experiment cannot be run."""


@dataclass(frozen=True, kw_only=True, slots=True)
class DatasetInfo:
    """Provenance for one dataset used by an experiment."""

    name: str
    digest: str
    split_hash: str
    n_samples: int


@dataclass(frozen=True, kw_only=True, slots=True)
class FoldResult:
    """Tuning selection and outer-test evaluation for one model/fold."""

    experiment_name: str
    model_name: str
    dataset_name: str
    outer_fold: int
    study_name: str
    best_params: Mapping[str, Any]
    best_inner_value: float
    inner_scores: tuple[float, ...]
    scores: Mapping[str, ScoringResult]
    test_row_ids: pd.DataFrame = field(compare=False, repr=False)
    trials: pd.DataFrame = field(compare=False, repr=False)


@dataclass(frozen=True, kw_only=True, slots=True)
class AggregateScore:
    """Mean and sample standard deviation across outer folds."""

    model_name: str
    dataset_name: str
    metric_name: str
    mean: float
    std: float
    n_folds: int


@dataclass(frozen=True, kw_only=True, slots=True)
class ExperimentResult:
    """All outer-fold results and their per-model/dataset/metric aggregates."""

    experiment_name: str
    config_hash: str
    datasets: tuple[DatasetInfo, ...]
    folds: tuple[FoldResult, ...]
    aggregates: tuple[AggregateScore, ...]


def _config_hash(config: ProjectConfig) -> str:
    payload = json.dumps(config_to_dict(config), sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _direction(config: ProjectConfig, metric_name: str) -> str:
    return "maximize" if config.metrics[metric_name].higher_is_better else "minimize"


def _aggregate(
    folds: tuple[FoldResult, ...],
    models: tuple[str, ...],
    datasets: tuple[str, ...],
    metrics: tuple[str, ...],
) -> tuple[AggregateScore, ...]:
    aggregates: list[AggregateScore] = []
    for model_name, dataset_name, metric_name in product(models, datasets, metrics):
        values = [
            fold.scores[metric_name].value
            for fold in folds
            if fold.model_name == model_name
            and fold.dataset_name == dataset_name
            and metric_name in fold.scores
        ]
        if not values:
            raise ExperimentError(
                f"no outer-fold values for {model_name}/{dataset_name}/{metric_name}"
            )
        aggregates.append(
            AggregateScore(
                model_name=model_name,
                dataset_name=dataset_name,
                metric_name=metric_name,
                mean=float(np.mean(values)),
                std=float(np.std(values, ddof=1)) if len(values) > 1 else 0.0,
                n_folds=len(values),
            )
        )
    return tuple(aggregates)


def run_experiment(
    config: ProjectConfig,
    experiment_name: str,
    root: Path | str = ".",
) -> ExperimentResult:
    """Run nested CV for every selected model, dataset, and outer fold.

    Each outer fold gets an independent study. The inner evaluator only ever sees
    rows from that outer fold's training set. The selected configuration is refit on
    the full outer training set and every configured metric is evaluated once on the
    outer test fold.
    """

    if experiment_name not in config.experiments:
        raise ExperimentError(f"unknown experiment {experiment_name!r}")
    experiment = config.experiments[experiment_name]
    selection = resolve_experiment_selection(config, experiment, experiment_name)
    config_hash = _config_hash(config)
    direction = _direction(config, experiment.tuning.metric)
    tuning_metric = experiment.tuning.metric
    tuning_metric_spec = config.metrics[tuning_metric]

    folds: list[FoldResult] = []
    dataset_infos: list[DatasetInfo] = []
    for dataset_name in selection.datasets:
        dataset = load_dataset(dataset_name, config.datasets[dataset_name], root)
        plan = make_cv_plan(
            dataset,
            experiment.cross_validation.outer,
            experiment.cross_validation.inner,
        )
        dataset_infos.append(
            DatasetInfo(
                name=dataset_name,
                digest=dataset.digest,
                split_hash=plan.split_hash,
                n_samples=dataset.n_samples,
            )
        )
        for model_name in selection.models:
            model_spec = config.models[model_name]
            effective_tuning = resolve_tuning(experiment.tuning, model_spec.tuning)

            for outer in plan.folds:
                study_name = format_study_name(
                    experiment_name,
                    model_name,
                    outer_fold=outer.fold,
                    dataset_name=dataset_name,
                )
                metadata = StudyMetadata(
                    config_hash=config_hash,
                    split_hash=plan.split_hash,
                    dataset_digest=dataset.digest,
                    model=model_name,
                    outer_fold=outer.fold,
                )

                def evaluate(
                    parameters: Mapping[str, Any],
                    inner_fold,
                    model_spec=model_spec,
                    dataset=dataset,
                ) -> float:
                    pipeline = build_pipeline(
                        model_spec,
                        config.preprocessors,
                        config.wrappers,
                        parameters=parameters,
                    )
                    X_train = dataset.features.iloc[inner_fold.train_idx]
                    y_train = dataset.targets.iloc[inner_fold.train_idx]
                    X_validation = dataset.features.iloc[inner_fold.test_idx]
                    y_validation = dataset.targets.iloc[inner_fold.test_idx]
                    pipeline.fit(X_train, y_train)
                    return score_metric(
                        tuning_metric,
                        tuning_metric_spec,
                        pipeline,
                        X_validation,
                        y_validation,
                    ).value

                tuned = tune_model(
                    effective_tuning,
                    model_spec,
                    outer.inner,
                    evaluate,
                    study_name=study_name,
                    direction=direction,
                    metadata=metadata,
                )

                pipeline = build_pipeline(
                    model_spec,
                    config.preprocessors,
                    config.wrappers,
                    parameters=tuned.best_params,
                )
                X_outer_train = dataset.features.iloc[outer.train_idx]
                y_outer_train = dataset.targets.iloc[outer.train_idx]
                X_outer_test = dataset.features.iloc[outer.test_idx]
                y_outer_test = dataset.targets.iloc[outer.test_idx]
                pipeline.fit(X_outer_train, y_outer_train)

                scores = {
                    metric_name: score_metric(
                        metric_name,
                        config.metrics[metric_name],
                        pipeline,
                        X_outer_test,
                        y_outer_test,
                    )
                    for metric_name in selection.metrics
                }

                folds.append(
                    FoldResult(
                        experiment_name=experiment_name,
                        model_name=model_name,
                        dataset_name=dataset_name,
                        outer_fold=outer.fold,
                        study_name=tuned.study.study_name,
                        best_params=MappingProxyType(dict(tuned.best_params)),
                        best_inner_value=tuned.study.best_value,
                        inner_scores=tuned.inner_scores,
                        scores=MappingProxyType(scores),
                        test_row_ids=dataset.row_ids.iloc[outer.test_idx].reset_index(drop=True),
                        trials=tuned.study.trials,
                    )
                )

    return ExperimentResult(
        experiment_name=experiment_name,
        config_hash=config_hash,
        datasets=tuple(dataset_infos),
        folds=tuple(folds),
        aggregates=_aggregate(folds, selection.models, selection.datasets, selection.metrics),
    )
