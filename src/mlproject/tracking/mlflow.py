"""Thin MLflow helpers used by every experiment.

MLflow owns run identity, metrics, parameters, artifacts, and dataset provenance.
These helpers only standardize the local tracking URI and the metadata we always log.
"""

from __future__ import annotations

import importlib.metadata
import platform
import subprocess
import sys
from collections.abc import Generator, Mapping
from contextlib import contextmanager
from typing import Any

import mlflow
import pandas as pd
from mlflow.data.pandas_dataset import from_pandas

from ..config import ProjectConfig, config_to_dict
from .constants import resolve_tracking_uri

_VERSION_PACKAGES = (
    "mlflow",
    "numpy",
    "pandas",
    "pydantic",
    "scikit-learn",
    "scipy",
    "statsmodels",
    "optuna",
    "matplotlib",
    "seaborn",
)


def configure_tracking(tracking_uri: str | None = None) -> None:
    """Point MLflow at the resolved tracking store."""

    mlflow.set_tracking_uri(resolve_tracking_uri(tracking_uri))


@contextmanager
def start_run(
    experiment: str,
    run_name: str | None = None,
    tags: Mapping[str, str] | None = None,
    tracking_uri: str | None = None,
    run_id: str | None = None,
) -> Generator[Any]:
    """Open or resume an MLflow run and yield the active run object.

    When ``run_id`` is supplied, MLflow resumes that run instead of creating a
    new one; ``run_name`` is only used for new runs.
    """

    configure_tracking(tracking_uri)
    mlflow.set_experiment(experiment)
    if run_id is not None:
        with mlflow.start_run(run_id=run_id, tags=dict(tags or {})) as run:
            yield run
    else:
        with mlflow.start_run(run_name=run_name, tags=dict(tags or {})) as run:
            yield run


def log_config(config: ProjectConfig, artifact_file: str = "config.json") -> None:
    """Log the fully resolved configuration as a JSON artifact."""

    mlflow.log_dict(config_to_dict(config), artifact_file)


def log_dataset(
    frame: pd.DataFrame,
    *,
    name: str,
    source: str,
    context: str = "training",
    targets: str | None = None,
) -> None:
    """Log dataset provenance using MLflow's Dataset object."""

    dataset = from_pandas(frame, name=name, source=source, targets=targets)
    mlflow.log_input(dataset, context=context)


def git_metadata() -> dict[str, str]:
    """Return the current commit and whether the working tree is dirty."""

    try:
        commit = subprocess.run(
            ["git", "rev-parse", "HEAD"],
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()
        dirty = bool(
            subprocess.run(
                ["git", "status", "--porcelain"],
                capture_output=True,
                text=True,
                check=True,
            ).stdout.strip()
        )
    except OSError, subprocess.CalledProcessError:
        return {"git_commit": "unknown", "git_dirty": "unknown"}
    return {"git_commit": commit, "git_dirty": str(dirty).lower()}


def log_environment() -> None:
    """Tag the run with software versions and basic environment details."""

    tags = {
        "python_version": platform.python_version(),
        "platform": platform.platform(),
        "executable": sys.executable,
        **git_metadata(),
    }
    for package in _VERSION_PACKAGES:
        try:
            tags[f"version_{package.replace('-', '_')}"] = importlib.metadata.version(package)
        except importlib.metadata.PackageNotFoundError:
            continue
    mlflow.set_tags(tags)
