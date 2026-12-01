"""Resolve global tuning settings and per-model overrides."""

from __future__ import annotations

from mlproject.config import TuningOverrides, TuningSpec


def resolve_tuning(base: TuningSpec, override: TuningOverrides | None) -> TuningSpec:
    """Return the effective tuning settings for one model.

    Model overrides may change the budget and sampler/pruner settings, but never
    the tuning metric.
    """

    if override is None:
        return base
    return TuningSpec(
        metric=base.metric,
        storage=base.storage if override.storage is None else override.storage,
        n_trials=base.n_trials if override.n_trials is None else override.n_trials,
        sampler=base.sampler if override.sampler is None else override.sampler,
        pruner=base.pruner if override.pruner is None else override.pruner,
        seed=base.seed if override.seed is None else override.seed,
    )
