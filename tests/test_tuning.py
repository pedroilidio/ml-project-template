from pathlib import Path

import optuna
import pytest

from mlproject.config import (
    ModelSpec,
    ParameterSpec,
    PreprocessorSpec,
    TuningOverrides,
    TuningSpec,
    WrapperSpec,
)
from mlproject.tuning import (
    StudyMetadata,
    TuningError,
    create_study,
    format_study_name,
    resolve_tuning,
    run_study,
    tune_model,
)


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


def metadata(split_hash: str = "split-hash") -> StudyMetadata:
    return StudyMetadata(
        config_hash="config-hash",
        split_hash=split_hash,
        dataset_digest="dataset-digest",
        model="logreg",
        outer_fold=2,
        outer_repeat=1,
    )


def test_resolve_tuning_applies_model_overrides() -> None:
    base = TuningSpec(
        metric="accuracy",
        storage="sqlite:///base.db",
        n_trials=10,
        sampler="tpe",
        pruner="median",
        seed=1,
    )
    override = TuningOverrides(n_trials=3, sampler="random", seed=7)

    resolved = resolve_tuning(base, override)

    assert resolved.metric == "accuracy"
    assert resolved.storage == "sqlite:///base.db"
    assert resolved.n_trials == 3
    assert resolved.sampler == "random"
    assert resolved.pruner == "median"
    assert resolved.seed == 7
    assert resolve_tuning(base, None) is base


def test_study_name_includes_model_repeat_and_fold() -> None:
    assert format_study_name("classification", "logreg", outer_fold=3, outer_repeat=1) == (
        "classification__logreg__outer-r01_fold03"
    )
    assert (
        format_study_name(
            "classification", "logreg", outer_fold=3, outer_repeat=1, dataset_name="iris"
        )
        == "classification__iris__logreg__outer-r01_fold03"
    )


def test_create_study_records_metadata(tmp_path: Path) -> None:
    spec = TuningSpec(
        metric="accuracy",
        storage=f"sqlite:///{tmp_path / 'study.db'}",
        n_trials=1,
        sampler="random",
        pruner="none",
        seed=0,
    )
    expected = metadata()

    study = create_study(spec, study_name="metadata", metadata=expected)

    assert study.user_attrs == expected.to_user_attrs()


def test_create_study_rejects_metadata_mismatch(tmp_path: Path) -> None:
    spec = TuningSpec(
        metric="accuracy",
        storage=f"sqlite:///{tmp_path / 'study.db'}",
        n_trials=1,
        sampler="random",
        pruner="none",
        seed=0,
    )
    create_study(spec, study_name="metadata", metadata=metadata())
    changed = metadata(split_hash="different-split")

    with pytest.raises(TuningError, match="metadata mismatch"):
        create_study(spec, study_name="metadata", metadata=changed)


def test_create_study_versions_when_metadata_changes(tmp_path: Path) -> None:
    spec = TuningSpec(
        metric="accuracy",
        storage=f"sqlite:///{tmp_path / 'study.db'}",
        n_trials=1,
        sampler="random",
        pruner="none",
        seed=0,
    )
    create_study(spec, study_name="metadata", metadata=metadata())
    changed = metadata(split_hash="different-split")

    study = create_study(
        spec,
        study_name="metadata",
        metadata=changed,
        version_on_mismatch=True,
    )

    assert study.study_name.startswith("metadata__cfgconfig-h__splitdifferen")
    assert study.user_attrs == changed.to_user_attrs()


def test_run_study_resumes_only_remaining_trials(tmp_path: Path) -> None:
    storage = f"sqlite:///{tmp_path / 'resume.db'}"
    spec = TuningSpec(
        metric="accuracy",
        storage=storage,
        n_trials=2,
        sampler="random",
        pruner="none",
        seed=0,
    )
    calls: list[int] = []

    def objective(trial: optuna.Trial) -> float:
        calls.append(1)
        return 1.0

    run_study(spec, objective, study_name="resume")
    assert len(calls) == 2

    run_study(spec, objective, study_name="resume")
    assert len(calls) == 2

    larger = TuningSpec(
        metric="accuracy",
        storage=storage,
        n_trials=4,
        sampler="random",
        pruner="none",
        seed=0,
    )
    result = run_study(larger, objective, study_name="resume")

    assert len(calls) == 4
    assert result.n_trials == 4


def test_tune_model_evaluates_every_inner_fold(tmp_path: Path) -> None:
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        parameters={
            "alpha": ParameterSpec(
                default=1.0,
                distribution="float",
                low=0.1,
                high=1.0,
            )
        },
    )
    spec = TuningSpec(
        metric="accuracy",
        storage=f"sqlite:///{tmp_path / 'tune.db'}",
        n_trials=2,
        sampler="random",
        pruner="none",
        seed=0,
    )
    calls: list[tuple[float, int]] = []

    def evaluate(parameters: dict[str, object], fold: int) -> float:
        calls.append((parameters["alpha"], fold))
        return float(fold)

    result = tune_model(
        spec,
        model,
        (0, 1),
        evaluate,
        study_name="tune_model",
        direction="maximize",
    )

    assert len(calls) == 4
    assert result.study.n_trials == 2
    assert 0.1 <= float(result.study.best_params["alpha"]) <= 1.0
    assert len(result.inner_scores) == 2


def test_tune_model_rejects_empty_inner_folds(tmp_path: Path) -> None:
    model = ModelSpec(import_path="sklearn.linear_model.LogisticRegression")
    spec = TuningSpec(
        metric="accuracy",
        storage=f"sqlite:///{tmp_path / 'tune.db'}",
        n_trials=1,
        sampler="random",
        pruner="none",
        seed=0,
    )

    with pytest.raises(TuningError, match="at least one inner fold"):
        tune_model(spec, model, (), lambda parameters, fold: 1.0, study_name="empty")


def test_tune_model_samples_nested_parameters(tmp_path: Path) -> None:
    preprocessors = {
        "scaler": PreprocessorSpec(
            import_path="sklearn.preprocessing.StandardScaler",
            parameters={
                "with_mean": ParameterSpec(
                    default=True,
                    distribution="categorical",
                    choices=(True, False),
                )
            },
        ),
    }
    wrappers = {
        "ovr": WrapperSpec(
            import_path="sklearn.multiclass.OneVsRestClassifier",
            parameters={
                "n_jobs": ParameterSpec(
                    default=1,
                    distribution="int",
                    low=1,
                    high=4,
                    step=1,
                )
            },
        ),
    }
    model = ModelSpec(
        import_path="sklearn.linear_model.LogisticRegression",
        preprocessors=("scaler",),
        wrappers=("ovr",),
    )
    spec = TuningSpec(
        metric="accuracy",
        storage=f"sqlite:///{tmp_path / 'nested.db'}",
        n_trials=1,
        sampler="random",
        pruner="none",
        seed=0,
    )
    calls: list[dict[str, object]] = []

    def evaluate(parameters: dict[str, object], fold: int) -> float:
        calls.append(parameters)
        return 1.0

    result = tune_model(
        spec,
        model,
        (0,),
        evaluate,
        study_name="nested",
        preprocessors=preprocessors,
        wrappers=wrappers,
    )

    assert len(calls) == 1
    assert "scaler__with_mean" in calls[0]
    assert "ovr__n_jobs" in calls[0]
    assert "scaler__with_mean" in result.study.best_params
    assert "ovr__n_jobs" in result.study.best_params
