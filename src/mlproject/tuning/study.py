"""Optuna study helpers and one-study-per-model/fold tuning."""

from __future__ import annotations

from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

import numpy as np
import optuna
import pandas as pd

from mlproject.config import ModelSpec, PreprocessorSpec, TuningSpec, WrapperSpec

from .sampling import sample_parameters

Objective = Callable[[optuna.Trial], float | Sequence[float]]


class TuningError(ValueError):
    """Raised when a study cannot be created, resumed, or summarized."""


class StudyMetadataMismatch(TuningError):
    """Raised when an existing study belongs to another config/data version."""


@dataclass(frozen=True, kw_only=True, slots=True)
class StudyMetadata:
    """Immutable study identity recorded in Optuna user attributes."""

    config_hash: str
    split_hash: str
    dataset_digest: str
    model: str
    outer_fold: int
    outer_repeat: int = 0

    def to_user_attrs(self) -> dict[str, str | int]:
        return {
            "config_hash": self.config_hash,
            "split_hash": self.split_hash,
            "dataset_digest": self.dataset_digest,
            "model": self.model,
            "outer_repeat": self.outer_repeat,
            "outer_fold": self.outer_fold,
        }


@dataclass(frozen=True, kw_only=True, slots=True)
class StudyResult:
    """The summary of a completed Optuna study."""

    study_name: str
    best_value: float
    best_params: Mapping[str, Any]
    n_trials: int
    trials: pd.DataFrame = field(compare=False, repr=False)

    @property
    def best_params_dict(self) -> dict[str, Any]:
        return dict(self.best_params)


@dataclass(frozen=True, kw_only=True, slots=True)
class TuningResult:
    """A study summary together with the selected trial's inner-fold scores."""

    study: StudyResult
    inner_scores: tuple[float, ...]


def format_study_name(
    experiment_name: str,
    model_name: str,
    outer_fold: int,
    outer_repeat: int = 0,
    dataset_name: str | None = None,
) -> str:
    """Return the stable study name for one model, dataset, and outer fold."""

    parts = [experiment_name]
    if dataset_name is not None:
        parts.append(dataset_name)
    parts.append(model_name)
    parts.append(f"outer-r{outer_repeat:02d}_fold{outer_fold:02d}")
    return "__".join(parts)


def _prepare_storage(
    storage: str | None,
) -> str | optuna.storages.BaseStorage | None:
    if storage is None:
        return None
    prefix = "sqlite:///"
    if storage.startswith(prefix):
        path = Path(storage.removeprefix(prefix))
        if not path.is_absolute():
            path = Path.cwd() / path
        path.parent.mkdir(parents=True, exist_ok=True)
        # Parallel folds write to the same Optuna storage. A generous SQLite
        # busy timeout avoids transient "database is locked" failures.
        return optuna.storages.RDBStorage(
            storage,
            engine_kwargs={"connect_args": {"timeout": 60}},
        )
    return storage


def _sampler(spec: TuningSpec) -> optuna.samplers.BaseSampler:
    if spec.sampler == "tpe":
        return optuna.samplers.TPESampler(seed=spec.seed)
    if spec.sampler == "random":
        return optuna.samplers.RandomSampler(seed=spec.seed)
    raise TuningError(f"unsupported sampler: {spec.sampler!r}")


def _pruner(spec: TuningSpec) -> optuna.pruners.BasePruner:
    if spec.pruner == "median":
        return optuna.pruners.MedianPruner(n_startup_trials=5)
    if spec.pruner == "hyperband":
        return optuna.pruners.HyperbandPruner()
    if spec.pruner == "none":
        return optuna.pruners.NopPruner()
    raise TuningError(f"unsupported pruner: {spec.pruner!r}")


def _apply_metadata(study: optuna.Study, metadata: StudyMetadata) -> None:
    attributes = metadata.to_user_attrs()
    for key, value in attributes.items():
        existing = study.user_attrs.get(key)
        if existing is not None and existing != value:
            raise StudyMetadataMismatch(
                f"study {study.study_name!r} metadata mismatch for {key!r}: "
                f"existing {existing!r}, requested {value!r}"
            )
    for key, value in attributes.items():
        study.set_user_attr(key, value)


def create_study(
    spec: TuningSpec,
    storage: str | None = None,
    *,
    study_name: str | None = None,
    direction: Literal["minimize", "maximize"] = "maximize",
    metadata: StudyMetadata | None = None,
    version_on_mismatch: bool = False,
) -> optuna.Study:
    """Create or load the persistent study described by ``spec``.

    ``study_name`` and ``direction`` are supplied by the experiment runner. When
    metadata is provided, an existing study must match it before resuming.
    """

    storage_obj = _prepare_storage(storage or spec.storage)
    study = optuna.create_study(
        study_name=study_name,
        storage=storage_obj,
        direction=direction,
        sampler=_sampler(spec),
        pruner=_pruner(spec),
        load_if_exists=True,
    )
    if metadata is not None:
        try:
            _apply_metadata(study, metadata)
        except StudyMetadataMismatch:
            if not version_on_mismatch or study_name is None:
                raise
            versioned_name = (
                f"{study_name}__cfg{metadata.config_hash[:8]}"
                f"__split{metadata.split_hash[:8]}"
                f"__data{metadata.dataset_digest[:8]}"
            )
            study = optuna.create_study(
                study_name=versioned_name,
                storage=storage_obj,
                direction=direction,
                sampler=_sampler(spec),
                pruner=_pruner(spec),
                load_if_exists=True,
            )
            _apply_metadata(study, metadata)
    return study


def _optimize(study: optuna.Study, objective: Objective, n_trials: int) -> None:
    remaining = n_trials - len(study.trials)
    if remaining > 0:
        study.optimize(objective, n_trials=remaining)


def _study_result(study: optuna.Study) -> StudyResult:
    try:
        best_value = study.best_value
    except ValueError as error:
        raise TuningError(f"study {study.study_name!r} has no completed trials") from error
    return StudyResult(
        study_name=study.study_name,
        best_value=best_value,
        best_params=dict(study.best_params),
        n_trials=len(study.trials),
        trials=study.trials_dataframe(),
    )


def run_study(
    spec: TuningSpec,
    objective: Objective,
    storage: str | None = None,
    *,
    study_name: str | None = None,
    direction: Literal["minimize", "maximize"] = "maximize",
    metadata: StudyMetadata | None = None,
) -> StudyResult:
    """Run ``objective`` until the study contains ``spec.n_trials`` trials."""

    study = create_study(
        spec,
        storage=storage,
        study_name=study_name,
        direction=direction,
        metadata=metadata,
        version_on_mismatch=True,
    )
    _optimize(study, objective, spec.n_trials)
    return _study_result(study)


def tune_model(
    spec: TuningSpec,
    model: ModelSpec,
    inner_folds: Sequence[Any],
    evaluate: Callable[[Mapping[str, Any], Any], float],
    *,
    study_name: str,
    direction: Literal["minimize", "maximize"] = "maximize",
    storage: str | None = None,
    metadata: StudyMetadata | None = None,
    preprocessors: Mapping[str, PreprocessorSpec] | None = None,
    wrappers: Mapping[str, WrapperSpec] | None = None,
) -> TuningResult:
    """Tune one model over fixed inner folds.

    ``evaluate(parameters, fold)`` fits the candidate pipeline on an inner training
    fold and returns its validation score. ``parameters`` contains the model's own
    parameters and any tuned parameters from nested preprocessors and wrappers, keyed
    by their final path-qualified names. After each fold the score is reported to
    Optuna; pruning is therefore only possible between inner folds. The objective is
    the mean of the inner-fold scores.
    """

    if not inner_folds:
        raise TuningError("tuning needs at least one inner fold")

    study = create_study(
        spec,
        storage=storage,
        study_name=study_name,
        direction=direction,
        metadata=metadata,
        version_on_mismatch=True,
    )

    def objective(trial: optuna.Trial) -> float:
        parameters = sample_parameters(trial, model, preprocessors, wrappers)
        scores: list[float] = []
        for step, fold in enumerate(inner_folds):
            score = float(evaluate(parameters, fold))
            if not np.isfinite(score):
                raise TuningError(f"inner-fold score is not finite: {score!r}")
            scores.append(score)
            trial.set_user_attr(f"inner_fold_{step}", score)
            trial.report(score, step)
            if trial.should_prune():
                raise optuna.TrialPruned()
        return float(np.mean(scores))

    _optimize(study, objective, spec.n_trials)
    result = _study_result(study)
    best = study.best_trial
    inner_scores = tuple(
        float(best.intermediate_values[step]) for step in sorted(best.intermediate_values)
    )
    return TuningResult(
        study=result,
        inner_scores=inner_scores,
    )


def log_study(result: StudyResult, prefix: str = "tuning") -> None:
    """Log a study summary and its trials table to the active MLflow run."""

    import mlflow

    mlflow.set_tag("optuna_study", result.study_name)
    mlflow.log_metric("best_value", result.best_value)
    mlflow.log_dict(
        {
            "study_name": result.study_name,
            "best_value": result.best_value,
            "best_params": result.best_params_dict,
            "n_trials": result.n_trials,
        },
        f"{prefix}/best.json",
    )
    mlflow.log_table(result.trials, f"{prefix}/trials.json")
