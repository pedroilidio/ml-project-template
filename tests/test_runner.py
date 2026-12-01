from pathlib import Path

import mlflow
import numpy as np
import pandas as pd

from mlproject.config import load_config
from mlproject.experiments import AggregateScore, FoldResult, run_and_log, run_experiment
from mlproject.experiments.cli import main

CONFIG_TEMPLATE = """
[datasets.example]
path_csv = "data.csv"
target_columns = ["target"]
index_columns = ["row_id"]

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"

[metrics.accuracy]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = ["predict"]

[metrics.auroc]
import_path = "mlproject.evaluation.binary_auroc"
higher_is_better = true
prediction_methods = ["predict_proba"]

[experiments.main]
kind = "nested_cross_validation"
task_type = "classification"

[experiments.main.tuning]
metric = "accuracy"
n_trials = 2
sampler = "random"
pruner = "none"
seed = 0
storage = "sqlite:///{storage}"

[experiments.main.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = {{ n_splits = 2, shuffle = true, random_state = 0 }}

[experiments.main.cross_validation.inner]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = {{ n_splits = 2, shuffle = true, random_state = 0 }}
"""


def make_project(tmp_path: Path) -> Path:
    rng = np.random.default_rng(0)
    X = rng.normal(size=(40, 2))
    y = (X[:, 0] > 0).astype(int)
    pd.DataFrame(
        {
            "row_id": np.arange(len(y)),
            "x1": X[:, 0],
            "x2": X[:, 1],
            "target": y,
        }
    ).to_csv(tmp_path / "data.csv", index=False)

    config_path = tmp_path / "config.toml"
    config_path.write_text(
        CONFIG_TEMPLATE.format(storage=tmp_path / "optuna.db"),
        encoding="utf-8",
    )
    return config_path


def test_run_experiment_tunes_and_aggregates_outer_folds(tmp_path: Path) -> None:
    config_path = make_project(tmp_path)
    config = load_config(config_path)

    result = run_experiment(config, "main", root=tmp_path)

    assert len(result.folds) == 2
    assert all(isinstance(fold, FoldResult) for fold in result.folds)
    assert [fold.outer_fold for fold in result.folds] == [0, 1]
    assert all(set(fold.scores) == {"accuracy", "auroc"} for fold in result.folds)
    assert all(fold.study_name.startswith("main__example__logreg__") for fold in result.folds)
    assert (tmp_path / "optuna.db").exists()

    for metric_name in ("accuracy", "auroc"):
        aggregate = next(
            aggregate for aggregate in result.aggregates if aggregate.metric_name == metric_name
        )
        assert isinstance(aggregate, AggregateScore)
        values = [fold.scores[metric_name].value for fold in result.folds]
        assert aggregate.n_folds == 2
        assert aggregate.mean == np.mean(values)
        assert aggregate.std == np.std(values, ddof=1)


def test_cli_runs_experiment_after_static_preflight(tmp_path: Path, capsys) -> None:
    config_path = make_project(tmp_path)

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


def test_run_and_log_creates_parent_and_nested_runs(tmp_path: Path, monkeypatch) -> None:
    config_path = make_project(tmp_path)
    config = load_config(config_path)
    tracking_uri = f"sqlite:///{tmp_path / 'mlflow.db'}"
    monkeypatch.chdir(tmp_path)

    tracked = run_and_log(
        config,
        "main",
        root=tmp_path,
        tracking_uri=tracking_uri,
    )

    client = mlflow.MlflowClient(tracking_uri=tracking_uri)
    experiment = client.get_experiment_by_name("main")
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
