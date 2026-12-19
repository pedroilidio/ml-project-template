import json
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
    output_dir = tmp_path / "results"

    status = main(
        [
            "--config",
            str(config_path),
            "--root",
            str(tmp_path),
            "--no-preflight",
            "--tracking-uri",
            f"sqlite:///{tmp_path / 'mlflow.db'}",
            "--output-dir",
            str(output_dir),
        ]
    )

    captured = capsys.readouterr()
    assert status == 0
    assert "preflight passed" in captured.out
    assert "experiment complete" in captured.out
    assert "logreg / example / accuracy" in captured.out
    assert "logreg / example / auroc" in captured.out
    assert "results written to" in captured.out
    assert (output_dir / "manifest.json").is_file()
    assert (output_dir / "results.csv").is_file()
    assert (output_dir / "folds.csv").is_file()
    assert not (output_dir / "critical_difference.pdf").exists()
    manifest = json.loads((output_dir / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["experiment"] == "classification"
    assert isinstance(manifest["run_id"], str) and manifest["run_id"]


def test_cli_preflight_only_writes_no_results(tmp_path: Path, project_factory, capsys) -> None:
    config_path = project_factory(n_samples=40, n_trials=1)
    output_dir = tmp_path / "preflight-results"

    status = main(
        [
            "--config",
            str(config_path),
            "--root",
            str(tmp_path),
            "--no-preflight",
            "--preflight-only",
            "--output-dir",
            str(output_dir),
        ]
    )

    assert status == 0
    assert "preflight passed" in capsys.readouterr().out
    assert not output_dir.exists()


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
    assert all(
        fold.study_name.startswith("classification__example__logreg__") for fold in result.folds
    )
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


def test_run_and_log_resumes_after_an_interrupted_fold(
    tmp_path: Path, project_factory, monkeypatch
) -> None:
    from mlproject.experiments.runner import NestedCVRunner

    config_path = project_factory(metrics=("accuracy",), n_samples=40, n_trials=2)
    config = load_config(config_path)
    tracking_uri = f"sqlite:///{tmp_path / 'mlflow-resume.db'}"
    monkeypatch.chdir(tmp_path)
    prepared = prepare_experiment(config, "classification", root=tmp_path)

    original = NestedCVRunner._run_outer_fold
    calls = []

    def interrupted(self, *args, **kwargs):
        if calls:
            raise RuntimeError("simulated interruption")
        calls.append(1)
        return original(self, *args, **kwargs)

    monkeypatch.setattr(NestedCVRunner, "_run_outer_fold", interrupted)
    with pytest.raises(RuntimeError, match="simulated interruption"):
        run_and_log(prepared, tracking_uri=tracking_uri)
    monkeypatch.setattr(NestedCVRunner, "_run_outer_fold", original)

    tracked = run_and_log(prepared, tracking_uri=tracking_uri)
    assert tracked.resumed_folds == 1
    assert tracked.executed_folds == 1

    client = mlflow.MlflowClient(tracking_uri=tracking_uri)
    experiment = client.get_experiment_by_name("classification")
    assert experiment is not None
    runs = client.search_runs(experiment_ids=[experiment.experiment_id])
    parents = [run for run in runs if "mlflow.parentRunId" not in run.data.tags]
    nested = [run for run in runs if "mlflow.parentRunId" in run.data.tags]
    assert len(parents) == 1
    assert parents[0].info.run_id == tracked.run_id
    assert len(nested) == 2
    assert len(tracked.result.folds) == 2
    assert all(fold.scores for fold in tracked.result.folds)


def test_finished_checkpoint_requires_no_resume(
    tmp_path: Path, project_factory, monkeypatch
) -> None:
    from mlproject.experiments.checkpoint import CheckpointError

    config_path = project_factory(metrics=("accuracy",), n_samples=40, n_trials=2)
    config = load_config(config_path)
    tracking_uri = f"sqlite:///{tmp_path / 'mlflow-finished.db'}"
    monkeypatch.chdir(tmp_path)
    prepared = prepare_experiment(config, "classification", root=tmp_path)

    first = run_and_log(prepared, tracking_uri=tracking_uri)
    with pytest.raises(CheckpointError, match="already finished"):
        run_and_log(prepared, tracking_uri=tracking_uri)

    second = run_and_log(prepared, tracking_uri=tracking_uri, resume=False)
    assert second.run_id != first.run_id


def test_parallel_jobs_match_sequential(tmp_path: Path, project_factory, monkeypatch) -> None:
    from concurrent.futures import ThreadPoolExecutor

    from mlproject.experiments import runner as runner_module

    monkeypatch.setattr(runner_module, "ProcessPoolExecutor", ThreadPoolExecutor)
    config_path = project_factory(metrics=("accuracy",), n_samples=40, n_trials=2)
    config = load_config(config_path)
    monkeypatch.chdir(tmp_path)
    prepared = prepare_experiment(config, "classification", root=tmp_path)

    sequential = run_and_log(
        prepared,
        tracking_uri=f"sqlite:///{tmp_path / 'mlflow-seq.db'}",
        checkpoint_dir=tmp_path / "checkpoints-seq",
        jobs=1,
    )
    parallel = run_and_log(
        prepared,
        tracking_uri=f"sqlite:///{tmp_path / 'mlflow-par.db'}",
        checkpoint_dir=tmp_path / "checkpoints-par",
        jobs=2,
    )

    assert len(parallel.result.folds) == len(sequential.result.folds)
    for left, right in zip(
        sorted(sequential.result.folds, key=lambda fold: fold.study_name),
        sorted(parallel.result.folds, key=lambda fold: fold.study_name),
        strict=True,
    ):
        assert left.study_name == right.study_name
        assert left.scores["accuracy"].value == pytest.approx(right.scores["accuracy"].value)
        np.testing.assert_array_equal(
            left.scores["accuracy"].prediction,
            right.scores["accuracy"].prediction,
        )


def test_fold_task_and_result_survive_pickling(
    tmp_path: Path, project_factory, monkeypatch
) -> None:
    import pickle

    from mlproject.experiments.runner import FoldTask, _run_fold_task

    config_path = project_factory(metrics=("accuracy",), n_samples=40, n_trials=1)
    config = load_config(config_path)
    monkeypatch.chdir(tmp_path)
    prepared = prepare_experiment(config, "classification", root=tmp_path)
    task = FoldTask(
        prepared=prepared,
        dataset_name="example",
        model_name="logreg",
        outer_fold=1,
        ordinal=0,
    )
    restored = pickle.loads(pickle.dumps(task))
    result = _run_fold_task(restored)
    payload = pickle.loads(pickle.dumps(result))
    assert payload.study_name == result.study_name
    assert payload.dataset_digest == result.dataset_digest
    assert payload.scores["accuracy"].value == result.scores["accuracy"].value


def test_run_command_is_recorded_on_parent_run(
    tmp_path: Path, project_factory, monkeypatch
) -> None:
    config_path = project_factory(metrics=("accuracy",), n_samples=40, n_trials=1)
    config = load_config(config_path)
    tracking_uri = f"sqlite:///{tmp_path / 'run-command.db'}"
    monkeypatch.chdir(tmp_path)
    prepared = prepare_experiment(config, "classification", root=tmp_path)
    command = "uv run python scripts/run_experiment.py --test"
    tracked = run_and_log(
        prepared,
        tracking_uri=tracking_uri,
        run_command=command,
    )
    client = mlflow.MlflowClient(tracking_uri=tracking_uri)
    run = client.get_run(tracked.run_id)
    assert run.data.tags["run_command"] == command
    artifacts = {artifact.path for artifact in client.list_artifacts(tracked.run_id)}
    assert "run_command.txt" in artifacts
