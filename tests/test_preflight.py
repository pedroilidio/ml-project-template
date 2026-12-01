from pathlib import Path

import numpy as np
import pandas as pd

from mlproject.config import load_config
from mlproject.experiments import PreflightCheck, prepare_experiment, run_preflight
from mlproject.experiments.cli import main

CONFIG = """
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

[experiments.main]
kind = "nested_cross_validation"
task_type = "classification"

[experiments.main.tuning]
metric = "accuracy"
n_trials = 1
sampler = "random"
pruner = "none"
seed = 0
storage = "sqlite:///unused.db"

[experiments.main.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 2, shuffle = true, random_state = 0 }

[experiments.main.cross_validation.inner]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 2, shuffle = true, random_state = 0 }
"""


def make_project(tmp_path: Path) -> Path:
    rng = np.random.default_rng(0)
    X = rng.normal(size=(30, 2))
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
    config_path.write_text(CONFIG, encoding="utf-8")
    return config_path


def test_preflight_static_checks_only(tmp_path: Path) -> None:
    config_path = make_project(tmp_path)
    config = load_config(config_path)

    prepared = prepare_experiment(config, "main", root=tmp_path)
    report = run_preflight(prepared, dynamic=False)

    assert report.experiment_name == "main"
    assert report.models == ("logreg",)
    assert report.datasets == ("example",)
    assert report.metrics == ("accuracy",)
    assert report.checks == ()


def test_preflight_dynamic_check_scores_training_only_data(tmp_path: Path) -> None:
    config_path = make_project(tmp_path)
    config = load_config(config_path)

    prepared = prepare_experiment(config, "main", root=tmp_path)
    report = run_preflight(prepared, dynamic=True)

    assert len(report.checks) == 1
    check = report.checks[0]
    assert isinstance(check, PreflightCheck)
    assert check.model == "logreg"
    assert check.dataset == "example"
    assert check.metric == "accuracy"
    assert check.prediction_method == "predict"
    assert len(check.prediction_shape) == 1
    assert 0.0 <= check.value <= 1.0


def test_cli_preflight_only(tmp_path: Path, capsys) -> None:
    config_path = make_project(tmp_path)

    status = main(
        [
            "--config",
            str(config_path),
            "--root",
            str(tmp_path),
            "--preflight-only",
        ]
    )

    captured = capsys.readouterr()
    assert status == 0
    assert "preflight passed" in captured.out
    assert "logreg / example / accuracy" in captured.out


def test_cli_static_preflight_only(tmp_path: Path, capsys) -> None:
    config_path = make_project(tmp_path)

    status = main(
        [
            "--config",
            str(config_path),
            "--root",
            str(tmp_path),
            "--no-preflight",
            "--preflight-only",
        ]
    )

    captured = capsys.readouterr()
    assert status == 0
    assert "preflight passed" in captured.out
    assert "logreg / example / accuracy" not in captured.out
