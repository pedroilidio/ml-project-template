"""Optuna search-space sampling for configured model parameters."""

from __future__ import annotations

from typing import Any

import optuna

from mlproject.config import ModelSpec, ParameterSpec

from .pipeline import ModelError


def sample_parameter(
    trial: optuna.Trial,
    name: str,
    parameter: ParameterSpec,
) -> Any:
    """Sample one configured parameter, or return its fixed default."""

    if parameter.distribution is None:
        return parameter.default

    if parameter.distribution == "categorical":
        return trial.suggest_categorical(name, list(parameter.choices))

    if parameter.low is None or parameter.high is None:
        raise ModelError(f"parameter {name!r} has no bounds")
    if parameter.distribution == "int":
        low = int(parameter.low)
        high = int(parameter.high)
        if parameter.log:
            return trial.suggest_int(name, low, high, log=True)
        if parameter.step is not None:
            return trial.suggest_int(name, low, high, step=int(parameter.step))
        return trial.suggest_int(name, low, high)

    if parameter.distribution == "float":
        low = float(parameter.low)
        high = float(parameter.high)
        if parameter.log:
            return trial.suggest_float(name, low, high, log=True)
        if parameter.step is not None:
            return trial.suggest_float(name, low, high, step=float(parameter.step))
        return trial.suggest_float(name, low, high)

    raise ModelError(f"parameter {name!r} has unsupported distribution {parameter.distribution!r}")


def sample_parameters(trial: optuna.Trial, model: ModelSpec) -> dict[str, Any]:
    """Return a complete model parameter mapping for one Optuna trial.

    Fixed parameters are included at their defaults so every trial yields a fully
    specified base-estimator configuration.
    """

    return {
        name: sample_parameter(trial, name, parameter)
        for name, parameter in model.parameters.items()
    }
