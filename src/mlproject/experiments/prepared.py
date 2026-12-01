"""Prepared experiment data shared by preflight, runner, and tracking."""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from pathlib import Path

from mlproject.config import (
    ExperimentSelection,
    NestedCrossValidationExperimentSpec,
    ProjectConfig,
    config_to_dict,
    resolve_experiment_selection,
)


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
    """Configuration and selection, without loaded data or split plans."""

    config: ProjectConfig
    experiment_name: str
    experiment: NestedCrossValidationExperimentSpec
    selection: ExperimentSelection
    config_hash: str
    root: Path


def prepare_experiment(
    config: ProjectConfig,
    experiment_name: str,
    root: Path | str = ".",
) -> PreparedExperiment:
    """Resolve the experiment without loading any datasets.

    ``root`` is retained for lazy dataset loading by preflight and the runner. No
    dataset is loaded here.
    """
    if experiment_name not in config.experiments:
        raise ExperimentError(f"unknown experiment {experiment_name!r}")
    experiment = config.experiments[experiment_name]
    selection = resolve_experiment_selection(config, experiment, experiment_name)
    payload = json.dumps(config_to_dict(config), sort_keys=True, separators=(",", ":"))
    config_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()
    return PreparedExperiment(
        config=config,
        experiment_name=experiment_name,
        experiment=experiment,
        selection=selection,
        config_hash=config_hash,
        root=Path(root),
    )
