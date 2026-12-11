from pathlib import Path

from mlproject.config import load_config
from mlproject.experiments import PreflightCheck, prepare_experiment, run_preflight
from mlproject.experiments.cli import main


def test_preflight_static_checks_only(tmp_path: Path, project_factory) -> None:
    config_path = project_factory()
    config = load_config(config_path)

    prepared = prepare_experiment(config, "classification", root=tmp_path)
    report = run_preflight(prepared, dynamic=False)

    assert report.experiment_name == "classification"
    assert report.models == ("logreg",)
    assert report.datasets == ("example",)
    assert report.metrics == ("accuracy",)
    assert report.checks == ()


def test_preflight_dynamic_check_scores_training_only_data(tmp_path: Path, project_factory) -> None:
    config_path = project_factory()
    config = load_config(config_path)

    prepared = prepare_experiment(config, "classification", root=tmp_path)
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


def test_cli_preflight_only(tmp_path: Path, project_factory, capsys) -> None:
    config_path = project_factory()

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


def test_cli_static_preflight_only(tmp_path: Path, project_factory, capsys) -> None:
    config_path = project_factory()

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
