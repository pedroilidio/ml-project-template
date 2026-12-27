"""MLflow orchestration for nested-CV experiment runs."""

from __future__ import annotations

import logging
import tempfile
import zipfile
from collections.abc import Mapping, Sequence
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import mlflow
import numpy as np
import pandas as pd
from mlflow import MlflowClient

from mlproject.tracking import (
    git_metadata,
    log_config,
    log_dataset,
    log_environment,
    resolve_tracking_uri,
    start_run,
)

from .checkpoint import CheckpointError, CheckpointStore, ParentState
from .prepared import PreparedExperiment
from .runner import ExperimentResult, FoldKey, FoldResult, run_experiment


@dataclass(frozen=True, kw_only=True, slots=True)
class TrackedExperiment:
    """The MLflow parent run ID and the completed experiment result."""

    run_id: str
    result: ExperimentResult
    resumed_folds: int = 0
    executed_folds: int = 0


_LOGGER = logging.getLogger(__name__)


def _fold_key(fold: FoldResult) -> str:
    return f"{fold.dataset_name}::{fold.model_name}::fold{fold.outer_fold:02d}"


def _metric_key(*parts: str) -> str:
    return "_".join(part.replace("/", "_").replace(" ", "_") for part in parts)


def _parameter_value(value: Any) -> str | int | float | bool:
    if isinstance(value, (str, int, float, bool)):
        return value
    return str(value)


def _is_gitlab_tracking() -> bool:
    """Return whether the active MLflow endpoint is GitLab's compatibility API."""

    return "/ml/mlflow" in mlflow.get_tracking_uri()


def _trials_with_identity(folds: Sequence[FoldResult]) -> pd.DataFrame:
    """Return trial-level results with the fold identity attached."""

    frames = []
    for fold in folds:
        frame = fold.trials.copy()
        frame.insert(0, "study_name", fold.study_name)
        frame.insert(0, "outer_fold", fold.outer_fold)
        frame.insert(0, "model", fold.model_name)
        frame.insert(0, "dataset", fold.dataset_name)
        frames.append(frame)
    return pd.concat(frames, ignore_index=True)


def _selected_params_table(folds: Sequence[FoldResult]) -> pd.DataFrame:
    """Return one row per fold with the selected parameters and inner scores."""

    rows = []
    for fold in folds:
        row = {
            "dataset": fold.dataset_name,
            "model": fold.model_name,
            "outer_fold": fold.outer_fold,
            "study_name": fold.study_name,
            "n_trials": len(fold.trials),
            "best_inner_value": fold.best_inner_value,
        }
        row.update({f"inner_fold_{index}": score for index, score in enumerate(fold.inner_scores)})
        row.update(dict(fold.best_params))
        rows.append(row)
    return pd.DataFrame(rows)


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
                "fold_key": _fold_key(fold),
                "dataset_digest": fold.dataset_digest,
                "split_hash": fold.split_hash,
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
        mlflow.log_text(
            _trials_with_identity([fold]).to_csv(index=False),
            "trials.csv",
        )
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
                    mlflow.log_artifact(str(archive), artifact_path="")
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


def _log_parent_start(
    prepared: PreparedExperiment,
    extra_tags: Mapping[str, str] | None = None,
    run_command: str | None = None,
) -> None:
    """Record parent tags, environment, and config before any fold runs."""

    log_environment()
    log_config(prepared.config)
    mlflow.set_tags(
        {
            "kind": "nested_cross_validation",
            "experiment_name": prepared.experiment_name,
            "config_hash": prepared.config_hash,
            **dict(extra_tags or {}),
        }
    )
    if run_command:
        mlflow.set_tag("run_command", run_command)
        mlflow.log_text(run_command, "run_command.txt")


def _log_parent_finish(result: ExperimentResult) -> None:
    """Record parent dataset provenance and aggregates after the folds."""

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
    aggregates_json = aggregates.to_json(orient="records")
    if aggregates_json is None:
        raise RuntimeError("pandas did not return JSON text for the aggregates")
    mlflow.log_text(aggregates_json, "aggregates.json")
    if result.folds:
        mlflow.log_text(
            _trials_with_identity(result.folds).to_csv(index=False),
            "inner_cv_trials.csv",
        )
        mlflow.log_text(
            _selected_params_table(result.folds).to_csv(index=False),
            "selected_params.csv",
        )
    for aggregate in result.aggregates:
        key = _metric_key(aggregate.model_name, aggregate.dataset_name, aggregate.metric_name)
        mlflow.log_metrics(
            {
                f"{key}_mean": aggregate.mean,
                f"{key}_std": aggregate.std,
            }
        )


def _finished_fold_run(
    client: MlflowClient,
    experiment_name: str,
    fold: FoldResult,
    config_hash: str,
    parent_run_id: str,
) -> bool:
    """Return whether a finished child run already records this fold."""

    experiment = client.get_experiment_by_name(experiment_name)
    if experiment is None:
        return False
    filter_string = (
        f"tags.fold_key = '{_fold_key(fold)}' "
        f"and tags.config_hash = '{config_hash}' "
        "and attributes.status = 'FINISHED'"
    )
    runs = client.search_runs(
        experiment_ids=[experiment.experiment_id],
        filter_string=filter_string,
        max_results=1,
    )
    return any(
        run.info.status == "FINISHED" and run.data.tags.get("mlflow.parentRunId") == parent_run_id
        for run in runs
    )


def run_and_log(
    prepared: PreparedExperiment,
    *,
    tracking_uri: str | None = None,
    upload_artifacts: bool = False,
    resume: bool = True,
    checkpoint_dir: Path | None = None,
    wait_for_lock: bool = True,
    jobs: int = 1,
    tracking_tags: Mapping[str, str] | None = None,
    run_command: str | None = None,
) -> TrackedExperiment:
    """Run nested CV with fold checkpoints and MLflow parent/child logging."""

    if jobs < 1:
        raise ValueError(f"jobs must be at least 1, got {jobs!r}")
    resolved_uri = resolve_tracking_uri(tracking_uri)
    store = CheckpointStore(
        experiment_name=prepared.experiment_name,
        config_hash=prepared.config_hash,
        tracking_uri=resolved_uri,
        root=Path("runs/checkpoints") if checkpoint_dir is None else checkpoint_dir,
    )
    with store.lock(wait=wait_for_lock):
        if not resume:
            store.clear_state()

        client = MlflowClient(tracking_uri=resolved_uri)
        commit = str(git_metadata().get("git_commit", ""))
        parent_id: str | None = None
        parent_state = store.load_parent() if resume else None
        if parent_state is not None:
            if parent_state.git_commit and commit and parent_state.git_commit != commit:
                _LOGGER.warning(
                    "resuming a checkpoint created at commit %s with commit %s",
                    parent_state.git_commit,
                    commit,
                )
            try:
                status = client.get_run(parent_state.run_id).info.status
            except Exception as error:  # MLflow backend may not know the run
                _LOGGER.warning("cannot reopen parent run %s: %s", parent_state.run_id, error)
                status = None
            if status in ("RUNNING", "FAILED", "KILLED"):
                parent_id = parent_state.run_id
            elif status == "FINISHED":
                raise CheckpointError(
                    f"run {parent_state.run_id} is already finished; "
                    "pass --no-resume to start a fresh run"
                )

        with start_run(
            prepared.experiment_name,
            run_name=prepared.experiment_name if parent_id is None else None,
            tags={"kind": "nested_cross_validation", **dict(tracking_tags or {})},
            tracking_uri=resolved_uri,
            run_id=parent_id,
        ) as run:
            if parent_id is None:
                store.save_parent(
                    ParentState(
                        run_id=run.info.run_id,
                        experiment_name=prepared.experiment_name,
                        config_hash=prepared.config_hash,
                        tracking_uri=resolved_uri,
                        git_commit=commit,
                    )
                )
            _log_parent_start(prepared, tracking_tags, run_command)

            resumed_folds = 0
            executed_folds = 0
            logged_keys: set[FoldKey] = set()

            def lookup_fold(
                key: FoldKey,
                dataset_digest: str,
                split_hash: str,
            ) -> FoldResult | None:
                nonlocal resumed_folds
                cached = store.load_fold(
                    key,
                    dataset_digest=dataset_digest,
                    split_hash=split_hash,
                )
                if cached is not None:
                    resumed_folds += 1
                return cached

            def on_fold(fold: FoldResult) -> None:
                nonlocal executed_folds
                key = FoldKey(
                    model_name=fold.model_name,
                    dataset_name=fold.dataset_name,
                    outer_fold=fold.outer_fold,
                )
                store.save_fold(
                    key,
                    fold,
                    dataset_digest=fold.dataset_digest,
                    split_hash=fold.split_hash,
                )
                _log_fold(fold, prepared.config_hash, upload_artifacts=upload_artifacts)
                logged_keys.add(key)
                executed_folds += 1

            result = run_experiment(
                prepared,
                on_dataset=_log_dataset_input,
                lookup_fold=lookup_fold,
                on_fold=on_fold,
                jobs=jobs,
            )

            for fold in result.folds:
                key = FoldKey(
                    model_name=fold.model_name,
                    dataset_name=fold.dataset_name,
                    outer_fold=fold.outer_fold,
                )
                if key in logged_keys:
                    continue
                if not _finished_fold_run(
                    client,
                    prepared.experiment_name,
                    fold,
                    prepared.config_hash,
                    run.info.run_id,
                ):
                    _log_fold(fold, prepared.config_hash, upload_artifacts=upload_artifacts)

            _log_parent_finish(result)
            run_id = run.info.run_id

        store.clear_folds()
    return TrackedExperiment(
        run_id=run_id,
        result=result,
        resumed_folds=resumed_folds,
        executed_folds=executed_folds,
    )
