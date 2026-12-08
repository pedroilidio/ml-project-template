from pathlib import Path

import mlflow
import pytest

from mlproject.config import ProjectConfig
from mlproject.tracking import log_config, log_environment, start_run

pytestmark = pytest.mark.integration


def test_start_run_logs_config_and_environment(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    tracking_uri = f"sqlite:///{tmp_path / 'mlflow.db'}"

    with start_run("smoke", run_name="smoke-run", tracking_uri=tracking_uri) as run:
        log_config(ProjectConfig())
        log_environment()
        mlflow.log_metric("score", 0.5)
        run_id = run.info.run_id

    client = mlflow.MlflowClient(tracking_uri=tracking_uri)
    experiment = client.get_experiment_by_name("smoke")
    assert experiment is not None

    runs = client.search_runs(experiment_ids=[experiment.experiment_id])
    assert len(runs) == 1
    assert runs[0].data.metrics["score"] == 0.5
    assert "git_dirty" in runs[0].data.tags

    artifacts = {item.path for item in client.list_artifacts(run_id)}
    assert "config.json" in artifacts


def test_start_run_uses_environment_tracking_uri(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    tracking_uri = f"sqlite:///{tmp_path / 'env-mlflow.db'}"
    monkeypatch.setenv("MLFLOW_TRACKING_URI", tracking_uri)

    with start_run("env-smoke", run_name="env-smoke") as run:
        assert mlflow.get_tracking_uri() == tracking_uri
        run_id = run.info.run_id

    client = mlflow.MlflowClient(tracking_uri=tracking_uri)
    experiment = client.get_experiment_by_name("env-smoke")
    assert experiment is not None
    assert run_id
