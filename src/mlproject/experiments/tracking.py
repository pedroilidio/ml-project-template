"""MLflow orchestration for nested-CV experiment runs."""

from __future__ import annotations

import tempfile
import zipfile
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import mlflow
import numpy as np
import pandas as pd

from mlproject.tracking import (
    log_config,
    log_dataset,
    log_environment,
    resolve_tracking_uri,
    start_run,
)

from .prepared import PreparedExperiment
from .runner import ExperimentResult, run_experiment


@dataclass(frozen=True, kw_only=True, slots=True)
class TrackedExperiment:
    """The MLflow parent run ID and the completed experiment result."""

    run_id: str
    result: ExperimentResult


def _metric_key(*parts: str) -> str:
    return "_".join(part.replace("/", "_").replace(" ", "_") for part in parts)


def _parameter_value(value: Any) -> str | int | float | bool:
    if isinstance(value, (str, int, float, bool)):
        return value
    return str(value)


def _is_gitlab_tracking() -> bool:
    """Return whether the active MLflow endpoint is GitLab's compatibility API."""

    return "/ml/mlflow" in mlflow.get_tracking_uri()


def _log_fold(fold, config_hash: str, *, upload_artifacts: bool = False) -> None:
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
            key = _metric_key(metric_name)
            mlflow.log_metric(_metric_key("outer", metric_name), score.value)
            mlflow.set_tag(f"prediction_method_{key}", score.prediction_method)
            mlflow.set_tag(f"prediction_shape_{key}", str(score.prediction_shape))
        if upload_artifacts:
            mlflow.log_text(fold.trials.to_json(orient="records"), "trials.json")
            with tempfile.TemporaryDirectory(prefix="mlproject-predictions-") as directory:
                root = Path(directory)
                fold.test_row_ids.to_csv(root / "row_ids.csv", index=False)
                for metric_name, score in fold.scores.items():
                    np.save(root / f"{_metric_key(metric_name)}.npy", np.asarray(score.prediction))
                if _is_gitlab_tracking():
                    archive = root / "predictions.zip"
                    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                        for path in sorted(root.iterdir()):
                            if path != archive:
                                zf.write(path, arcname=path.name)
                    mlflow.log_artifact(archive, artifact_path="")
                else:
                    mlflow.log_artifacts(directory, artifact_path="predictions")


def _log_dataset_input(dataset, plan) -> None:
    mlflow.set_tag(f"dataset_{dataset.name}_digest", dataset.digest)
    mlflow.set_tag(f"dataset_{dataset.name}_split_hash", plan.split_hash)
    frame = pd.concat([dataset.features, dataset.targets], axis=1)
    if not _is_gitlab_tracking():
        log_dataset(
            frame,
            name=dataset.name,
            source=dataset.source.resolve().as_uri(),
            context="experiment",
        )


def _log_parent(prepared: PreparedExperiment, result: ExperimentResult) -> None:
    config = prepared.config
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
    mlflow.log_text(aggregates.to_json(orient="records"), "aggregates.json")
    for aggregate in result.aggregates:
        key = _metric_key(aggregate.model_name, aggregate.dataset_name, aggregate.metric_name)
        mlflow.log_metrics(
            {
                f"{key}_mean": aggregate.mean,
                f"{key}_std": aggregate.std,
            }
        )


def run_and_log(
    prepared: PreparedExperiment,
    *,
    tracking_uri: str | None = None,
    upload_artifacts: bool = False,
) -> TrackedExperiment:
    """Run nested CV and record the result in MLflow as a parent/child run tree."""

    with start_run(
        prepared.experiment_name,
        run_name=prepared.experiment_name,
        tags={"kind": "nested_cross_validation"},
        tracking_uri=resolve_tracking_uri(tracking_uri),
    ) as run:
        result = run_experiment(prepared, on_dataset=_log_dataset_input)
        _log_parent(prepared, result)
        for fold in result.folds:
            _log_fold(fold, result.config_hash, upload_artifacts=upload_artifacts)
        run_id = run.info.run_id
    return TrackedExperiment(run_id=run_id, result=result)
