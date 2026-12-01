"""MLflow orchestration for nested-CV experiment runs."""

from __future__ import annotations

import os
import tempfile
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import mlflow
import numpy as np
import pandas as pd

from mlproject.config import ProjectConfig
from mlproject.data import load_dataset
from mlproject.tracking import (
    DEFAULT_TRACKING_URI,
    log_config,
    log_dataset,
    log_environment,
    start_run,
)

from .runner import ExperimentResult, run_experiment


@dataclass(frozen=True, kw_only=True, slots=True)
class TrackedExperiment:
    """The MLflow parent run ID and the completed experiment result."""

    run_id: str
    result: ExperimentResult


def _tracking_uri(uri: str | None) -> str:
    return uri or os.environ.get("MLFLOW_TRACKING_URI") or DEFAULT_TRACKING_URI


def _metric_key(*parts: str) -> str:
    return "_".join(part.replace("/", "_").replace(" ", "_") for part in parts)


def _parameter_value(value: Any) -> str | int | float | bool:
    if isinstance(value, (str, int, float, bool)):
        return value
    return str(value)


def _log_fold(fold, config_hash: str) -> None:
    with mlflow.start_run(nested=True, run_name=fold.study_name):
        mlflow.set_tags(
            {
                "kind": "nested_cross_validation_fold",
                "experiment_name": fold.experiment_name,
                "model": fold.model_name,
                "dataset": fold.dataset_name,
                "outer_fold": str(fold.outer_fold),
                "study_name": fold.study_name,
                "config_hash": config_hash,
            }
        )
        mlflow.log_params(
            {name: _parameter_value(value) for name, value in fold.best_params.items()}
        )
        mlflow.log_metric("best_inner_value", fold.best_inner_value)
        for step, score in enumerate(fold.inner_scores):
            mlflow.log_metric(f"inner_fold_{step}", score)
        for metric_name, score in fold.scores.items():
            prefix = _metric_key("outer", metric_name)
            mlflow.log_metric(prefix, score.value)
            mlflow.set_tag(f"prediction_method_{metric_name}", score.prediction_method)
            mlflow.set_tag(f"prediction_shape_{metric_name}", str(score.prediction_shape))
        mlflow.log_table(fold.trials, "trials.json")
        with tempfile.TemporaryDirectory(prefix="mlproject-predictions-") as directory:
            root = Path(directory)
            fold.test_row_ids.to_csv(root / "row_ids.csv", index=False)
            for metric_name, score in fold.scores.items():
                np.save(root / f"{_metric_key(metric_name)}.npy", np.asarray(score.prediction))
            mlflow.log_artifacts(directory, artifact_path="predictions")


def _log_parent(config: ProjectConfig, root: Path | str, result: ExperimentResult) -> None:
    log_environment()
    log_config(config)
    mlflow.set_tags(
        {
            "kind": "nested_cross_validation",
            "experiment_name": result.experiment_name,
            "config_hash": result.config_hash,
        }
    )
    mlflow.log_dict(
        {
            "experiment_name": result.experiment_name,
            "config_hash": result.config_hash,
            "datasets": [asdict(dataset) for dataset in result.datasets],
        },
        "datasets.json",
    )
    for dataset_info in result.datasets:
        mlflow.set_tag(f"dataset_{dataset_info.name}_digest", dataset_info.digest)
        mlflow.set_tag(f"dataset_{dataset_info.name}_split_hash", dataset_info.split_hash)
        dataset = load_dataset(dataset_info.name, config.datasets[dataset_info.name], root)
        frame = pd.concat([dataset.features, dataset.targets], axis=1)
        log_dataset(
            frame,
            name=dataset_info.name,
            source=dataset.source.resolve().as_uri(),
            context="experiment",
        )

    aggregates = pd.DataFrame(
        [
            {
                "model": aggregate.model_name,
                "dataset": aggregate.dataset_name,
                "metric": aggregate.metric_name,
                "mean": aggregate.mean,
                "std": aggregate.std,
                "n_folds": aggregate.n_folds,
            }
            for aggregate in result.aggregates
        ]
    )
    mlflow.log_table(aggregates, "aggregates.json")
    for aggregate in result.aggregates:
        key = _metric_key(aggregate.model_name, aggregate.dataset_name, aggregate.metric_name)
        mlflow.log_metrics(
            {
                f"{key}_mean": aggregate.mean,
                f"{key}_std": aggregate.std,
            }
        )


def run_and_log(
    config: ProjectConfig,
    experiment_name: str,
    root: Path | str = ".",
    *,
    tracking_uri: str | None = None,
) -> TrackedExperiment:
    """Run nested CV and record the result in MLflow as a parent/child run tree."""

    with start_run(
        experiment_name,
        run_name=experiment_name,
        tags={"kind": "nested_cross_validation"},
        tracking_uri=_tracking_uri(tracking_uri),
    ) as run:
        result = run_experiment(config, experiment_name, root=root)
        _log_parent(config, root, result)
        for fold in result.folds:
            _log_fold(fold, result.config_hash)
        run_id = run.info.run_id
    return TrackedExperiment(run_id=run_id, result=result)
