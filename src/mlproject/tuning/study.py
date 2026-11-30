"""Optuna study helpers.

Optuna owns the search: trials, samplers, pruners, and the persistent study. These
functions only standardize storage, seeding, result extraction, and MLflow logging.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

import optuna
import pandas as pd

from mlproject.config import TuningSpec

Objective = Callable[[optuna.Trial], float | Sequence[float]]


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


def _prepare_storage(storage: str | None) -> str | None:
    if storage is None:
        return None
    prefix = "sqlite:///"
    if storage.startswith(prefix):
        path = Path(storage.removeprefix(prefix))
        if not path.is_absolute():
            path = Path.cwd() / path
        path.parent.mkdir(parents=True, exist_ok=True)
    return storage


def _sampler(spec: TuningSpec) -> optuna.samplers.BaseSampler:
    if spec.sampler == "tpe":
        return optuna.samplers.TPESampler(seed=spec.seed)
    if spec.sampler == "random":
        return optuna.samplers.RandomSampler(seed=spec.seed)
    raise ValueError(f"unsupported sampler: {spec.sampler!r}")


def _pruner(spec: TuningSpec) -> optuna.pruners.BasePruner:
    if spec.pruner == "median":
        return optuna.pruners.MedianPruner(n_startup_trials=5)
    if spec.pruner == "hyperband":
        return optuna.pruners.HyperbandPruner()
    if spec.pruner == "none":
        return optuna.pruners.NopPruner()
    raise ValueError(f"unsupported pruner: {spec.pruner!r}")


def create_study(
    spec: TuningSpec,
    storage: str | None = None,
    *,
    study_name: str | None = None,
    direction: Literal["minimize", "maximize"] = "maximize",
) -> optuna.Study:
    """Create or load the persistent study described by ``spec``.

    The study name and direction are supplied by the experiment runner: the
    configuration stores the study settings, while the runner adds model and fold
    identifiers to the name and derives the direction from the metric specification's
    `higher_is_better` field.
    """

    return optuna.create_study(
        study_name=study_name,
        storage=_prepare_storage(storage or spec.storage),
        direction=direction,
        sampler=_sampler(spec),
        pruner=_pruner(spec),
        load_if_exists=True,
    )


def run_study(
    spec: TuningSpec,
    objective: Objective,
    storage: str | None = None,
    *,
    study_name: str | None = None,
    direction: Literal["minimize", "maximize"] = "maximize",
) -> StudyResult:
    """Run ``objective`` for ``spec.n_trials`` trials and return the summary."""

    study = create_study(
        spec,
        storage=storage,
        study_name=study_name,
        direction=direction,
    )
    study.optimize(objective, n_trials=spec.n_trials)
    return StudyResult(
        study_name=study.study_name,
        best_value=study.best_value,
        best_params=dict(study.best_params),
        n_trials=len(study.trials),
        trials=study.trials_dataframe(),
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
