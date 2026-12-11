from pathlib import Path

import mlflow
import numpy as np
import pytest

from mlproject.config import load_config
from mlproject.experiments import (
    AggregateScore,
    prepare_experiment,
    run_and_log,
)
from mlproject.experiments.cli import main

pytestmark = pytest.mark.integration


def test_cli_runs_experiment_after_static_preflight(
    tmp_path: Path, project_factory, capsys
) -> None:
    config_path = project_factory(metrics=("accuracy", "auroc"), n_samples=40, n_trials=2)

    status = main(
        [
            "--config",
            str(config_path),
            "--root",
            str(tmp_path),
            "--no-preflight",
            "--tracking-uri",
            f"sqlite:///{tmp_path / 'mlflow.db'}",
        ]
    )

    captured = capsys.readouterr()
    assert status == 0
    assert "preflight passed" in captured.out
    assert "experiment complete" in captured.out
    assert "logreg / example / accuracy" in captured.out
    assert "logreg / example / auroc" in captured.out


def test_run_and_log_creates_parent_and_nested_runs(
    tmp_path: Path, project_factory, monkeypatch
) -> None:
    config_path = project_factory(metrics=("accuracy", "auroc"), n_samples=40, n_trials=2)
    config = load_config(config_path)
    tracking_uri = f"sqlite:///{tmp_path / 'mlflow.db'}"
    monkeypatch.chdir(tmp_path)

    prepared = prepare_experiment(config, "classification", root=tmp_path)
    tracked = run_and_log(
        prepared,
        tracking_uri=tracking_uri,
        upload_artifacts=True,
    )

    client = mlflow.MlflowClient(tracking_uri=tracking_uri)
    experiment = client.get_experiment_by_name("classification")
    assert experiment is not None
    runs = client.search_runs(experiment_ids=[experiment.experiment_id])
    parents = [run for run in runs if "mlflow.parentRunId" not in run.data.tags]
    nested = [run for run in runs if "mlflow.parentRunId" in run.data.tags]

    assert len(parents) == 1
    assert parents[0].info.run_id == tracked.run_id
    assert len(nested) == 2
    assert parents[0].data.tags["config_hash"] == tracked.result.config_hash

    parent_artifacts = {artifact.path for artifact in client.list_artifacts(tracked.run_id)}
    assert {"config.json", "datasets.json", "aggregates.json"} <= parent_artifacts

    child_artifacts = {artifact.path for artifact in client.list_artifacts(nested[0].info.run_id)}
    assert "trials.json" in child_artifacts
    prediction_artifacts = {
        artifact.path for artifact in client.list_artifacts(nested[0].info.run_id, "predictions")
    }
    assert "predictions/accuracy.npy" in prediction_artifacts
    assert "predictions/auroc.npy" in prediction_artifacts
    assert "predictions/row_ids.csv" in prediction_artifacts

    result = tracked.result
    assert len(result.folds) == 2
    assert all(set(fold.scores) == {"accuracy", "auroc"} for fold in result.folds)
    assert all(fold.study_name.startswith("main__example__logreg__") for fold in result.folds)
    for metric_name in ("accuracy", "auroc"):
        aggregate = next(
            aggregate for aggregate in result.aggregates if aggregate.metric_name == metric_name
        )
        assert isinstance(aggregate, AggregateScore)
        values = [fold.scores[metric_name].value for fold in result.folds]
        assert aggregate.n_folds == 2
        assert aggregate.mean == np.mean(values)
        assert aggregate.std == np.std(values, ddof=1)


def test_fold_artifacts_are_not_uploaded_by_default(
    tmp_path: Path, project_factory, monkeypatch
) -> None:
    config_path = project_factory(metrics=("accuracy",), n_samples=40, n_trials=2)
    config = load_config(config_path)
    tracking_uri = f"sqlite:///{tmp_path / 'mlflow-no-predictions.db'}"
    monkeypatch.chdir(tmp_path)

    prepared = prepare_experiment(config, "classification", root=tmp_path)
    tracked = run_and_log(prepared, tracking_uri=tracking_uri)

    client = mlflow.MlflowClient(tracking_uri=tracking_uri)
    experiment = client.get_experiment_by_name("classification")
    assert experiment is not None
    runs = client.search_runs(experiment_ids=[experiment.experiment_id])
    nested = [run for run in runs if "mlflow.parentRunId" in run.data.tags]
    assert nested

    child_artifacts = {artifact.path for artifact in client.list_artifacts(nested[0].info.run_id)}
    assert "trials.json" not in child_artifacts
    assert not any(path.startswith("predictions") for path in child_artifacts)
    assert tracked.result.folds
