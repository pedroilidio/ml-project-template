"""Prepared experiment data shared by preflight, runner, and tracking."""

from __future__ import annotations

import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from types import MappingProxyType

from mlproject.config import (
    ExperimentSelection,
    NestedCrossValidationExperimentSpec,
    ProjectConfig,
    config_to_dict,
    resolve_experiment_selection,
)
from mlproject.data import CVPlan, LoadedDataset, load_dataset, make_cv_plan


class ExperimentError(ValueError):
    """Raised when an experiment cannot be prepared or run."""


@dataclass(frozen=True, kw_only=True, slots=True)
class DatasetInfo:
    """Provenance for one dataset used by an experiment."""

    name: str
    digest: str
    split_hash: str
    n_samples: int


@dataclass(frozen=True, kw_only=True, slots=True)
class PreparedExperiment:
    """Loaded datasets, fixed split plans, and the resolved selection."""

    config: ProjectConfig
    experiment_name: str
    experiment: NestedCrossValidationExperimentSpec
    selection: ExperimentSelection
    config_hash: str
    datasets: Mapping[str, LoadedDataset]
    plans: Mapping[str, CVPlan]

    def dataset_infos(self) -> tuple[DatasetInfo, ...]:
        return tuple(
            DatasetInfo(
                name=name,
                digest=self.datasets[name].digest,
                split_hash=self.plans[name].split_hash,
                n_samples=self.datasets[name].n_samples,
            )
            for name in self.selection.datasets
        )


def prepare_experiment(
    config: ProjectConfig,
    experiment_name: str,
    root: Path | str = ".",
) -> PreparedExperiment:
    """Load selected datasets and build their nested-CV plans once."""

    if experiment_name not in config.experiments:
        raise ExperimentError(f"unknown experiment {experiment_name!r}")
    experiment = config.experiments[experiment_name]
    selection = resolve_experiment_selection(config, experiment, experiment_name)
    datasets = {
        name: load_dataset(name, config.datasets[name], root) for name in selection.datasets
    }
    plans = {
        name: make_cv_plan(
            dataset,
            experiment.cross_validation.outer,
            experiment.cross_validation.inner,
        )
        for name, dataset in datasets.items()
    }
    payload = json.dumps(config_to_dict(config), sort_keys=True, separators=(",", ":"))
    config_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()
    return PreparedExperiment(
        config=config,
        experiment_name=experiment_name,
        experiment=experiment,
        selection=selection,
        config_hash=config_hash,
        datasets=MappingProxyType(datasets),
        plans=MappingProxyType(plans),
    )
