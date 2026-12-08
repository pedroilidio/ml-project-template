"""Optuna search-space sampling for configured component parameters."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any, assert_never, cast

import optuna

from mlproject.config import ModelSpec, ParameterSpec, PreprocessorSpec, WrapperSpec
from mlproject.models.plan import (
    build_component_plan,
    collect_parameter_names,
    fixed_parameters,
    iter_plan_nodes,
    parameter_name,
    tuned_parameters,
)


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


def sample_parameters(
    trial: optuna.Trial,
    model: ModelSpec,
    preprocessors: Mapping[str, PreprocessorSpec] | None = None,
    wrappers: Mapping[str, WrapperSpec] | None = None,
) -> dict[str, Any]:
    """Return a complete parameter mapping for one Optuna trial.

    Fixed parameters are included at their defaults so every trial yields a fully
    specified configuration. Tuned parameters from nested preprocessors and wrappers
    are sampled under their final path-qualified names.
    """

    plan = build_component_plan(
        model,
        {} if preprocessors is None else preprocessors,
        {} if wrappers is None else wrappers,
    )
    collect_parameter_names(plan)

    values: dict[str, Any] = {}
    for node in iter_plan_nodes(plan):
        for name, value in fixed_parameters(node).items():
            values[parameter_name(node.path, name)] = value
        for name, parameter in tuned_parameters(node).items():
            final_name = parameter_name(node.path, name)
            values[final_name] = sample_parameter(trial, final_name, parameter)
    return values
