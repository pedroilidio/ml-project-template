"""Experiment protocols and shared result types."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from pathlib import Path
from typing import ClassVar, Protocol, runtime_checkable

from mlproject_core import DEFAULT_TRACKING_URI, ProjectConfig


@dataclass(frozen=True, kw_only=True, slots=True)
class ExperimentContext:
    """Everything an experiment needs besides its own typed parameters."""

    config: ProjectConfig
    experiment_name: str
    run_name: str
    output_dir: Path
    tracking_uri: str = DEFAULT_TRACKING_URI
    seed: int = 0


@dataclass(frozen=True, kw_only=True, slots=True)
class ExperimentResult:
    """Small in-process return value; MLflow remains the durable record."""

    metrics: Mapping[str, float] = field(default_factory=dict)
    artifacts: tuple[Path, ...] = ()
    summary: str = ""


@runtime_checkable
class Experiment(Protocol):
    """Protocol implemented by one kind of experiment."""

    kind: ClassVar[str]

    def run(self, context: ExperimentContext) -> ExperimentResult:
        """Execute the experiment and return a short summary."""
