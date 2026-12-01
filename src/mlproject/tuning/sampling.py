"""Optuna search-space sampling for configured model parameters."""

from __future__ import annotations

from typing import Any, assert_never, cast

import optuna

from mlproject.config import ModelSpec, ParameterSpec


def sample_parameter(
    trial: optuna.Trial,
    name: str,
    parameter: ParameterSpec,
) -> Any:
    """Sample one configured parameter, or return its fixed default.

    ``ParameterSpec`` has already validated the distribution-specific fields, so
    this function does not repeat those checks. The casts document that invariant.
    """

    match parameter.distribution:
        case None:
            return parameter.default

        case "categorical":
            return trial.suggest_categorical(name, parameter.choices)

        case "int":
            return trial.suggest_int(
                name,
                int(cast(float, parameter.low)),
                int(cast(float, parameter.high)),
                step=int(parameter.step) if parameter.step is not None else 1,
                log=parameter.log,
            )

        case "float":
            return trial.suggest_float(
                name,
                float(cast(float, parameter.low)),
                float(cast(float, parameter.high)),
                step=parameter.step,
                log=parameter.log,
            )

        case _ as unreachable:
            assert_never(unreachable)


def sample_parameters(trial: optuna.Trial, model: ModelSpec) -> dict[str, Any]:
    """Return a complete model parameter mapping for one Optuna trial.

    Fixed parameters are included at their defaults so every trial yields a fully
    specified base-estimator configuration.
    """

    return {
        name: sample_parameter(trial, name, parameter)
        for name, parameter in model.parameters.items()
    }
