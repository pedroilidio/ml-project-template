"""Lazy dataset and split-plan iteration for experiments."""

from __future__ import annotations

from collections.abc import Iterator

from mlproject.data import CVPlan, LoadedDataset, load_dataset, make_cv_plan

from .prepared import PreparedExperiment


def iter_datasets(
    prepared: PreparedExperiment,
) -> Iterator[tuple[str, LoadedDataset, CVPlan]]:
    """Yield each selected dataset and its CV plan, one dataset at a time."""

    for name in prepared.selection.datasets:
        dataset = load_dataset(name, prepared.config.datasets[name], prepared.root)
        plan = make_cv_plan(
            dataset,
            prepared.experiment.cross_validation.outer,
            prepared.experiment.cross_validation.inner,
        )
        yield name, dataset, plan
