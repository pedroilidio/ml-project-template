from pathlib import Path

import optuna

from mlproject.config import TuningSpec
from mlproject.tuning import run_study


def test_run_study_returns_summary_and_trials(tmp_path: Path) -> None:
    spec = TuningSpec(
        metric="accuracy",
        storage=f"sqlite:///{tmp_path / 'study.db'}",
        n_trials=3,
        sampler="random",
        pruner="none",
        seed=0,
    )

    def objective(trial: optuna.Trial) -> float:
        trial.suggest_float("x", 0.0, 1.0)
        return 1.0

    result = run_study(spec, objective, study_name="test_study", direction="maximize")

    assert result.study_name == "test_study"
    assert result.n_trials == 3
    assert result.best_value == 1.0
    assert "x" in result.best_params
    assert len(result.trials) == 3


def test_sqlite_storage_parent_is_created(tmp_path: Path) -> None:
    storage = f"sqlite:///{tmp_path / 'nested' / 'study.db'}"
    spec = TuningSpec(
        metric="accuracy",
        storage=storage,
        n_trials=1,
        sampler="random",
        pruner="none",
        seed=0,
    )

    def objective(trial: optuna.Trial) -> float:
        return float(trial.suggest_int("x", 0, 2))

    run_study(spec, objective, storage=storage, study_name="sqlite_study")

    assert (tmp_path / "nested" / "study.db").exists()
