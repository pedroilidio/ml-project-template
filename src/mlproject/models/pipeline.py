"""Build sklearn pipelines from model, preprocessor, and wrapper specifications.

Preprocessors are fitted inside the pipeline, so scaling and other learned
transformations never see the outer test fold. Tuned parameters belong to the base
estimator and are applied before any wrapper; wrapper parameters are fixed.
"""

from __future__ import annotations

import importlib
from collections.abc import Mapping
from typing import Any

from sklearn.pipeline import Pipeline

from mlproject.config import ModelSpec, PreprocessorSpec, WrapperSpec

PREDICTION_METHODS = ("predict", "predict_proba", "decision_function")


class ModelError(ValueError):
    """Raised when a model or its pipeline cannot be constructed."""


def import_object(import_path: str, kind: str) -> Any:
    """Import a dotted object path and require a callable object."""

    module_name, separator, attribute = import_path.rpartition(".")
    if not separator:
        raise ModelError(f"{kind} import_path must be a dotted path, got {import_path!r}")
    try:
        module = importlib.import_module(module_name)
    except ImportError as error:
        raise ModelError(f"could not import {kind} module {module_name!r}: {error}") from error
    try:
        imported = getattr(module, attribute)
    except AttributeError as error:
        raise ModelError(f"{kind} module {module_name!r} has no attribute {attribute!r}") from error
    if not callable(imported):
        raise ModelError(f"{kind} import path {import_path!r} is not callable")
    return imported


def resolve_parameters(
    model: ModelSpec,
    overrides: Mapping[str, Any] | None = None,
) -> dict[str, Any]:
    """Return all configured model parameters, with overrides applied.

    Parameters are the base estimator's constructor arguments. A name must be
    declared in ``model.parameters``; undeclared names are rejected rather than
    silently passed through.
    """

    overrides = {} if overrides is None else dict(overrides)
    unknown = sorted(set(overrides) - set(model.parameters))
    if unknown:
        raise ModelError(
            f"model {model.display_name or model.import_path!r} has unknown parameters: {unknown}"
        )
    values = {name: parameter.default for name, parameter in model.parameters.items()}
    values.update(overrides)
    return values


def _build_base_estimator(model: ModelSpec, values: Mapping[str, Any]) -> Any:
    estimator_class = import_object(model.import_path, "model")
    try:
        estimator = estimator_class()
    except TypeError as error:
        raise ModelError(
            f"model {model.import_path!r} must be constructible without arguments"
        ) from error

    get_params = getattr(estimator, "get_params", None)
    if not callable(get_params):
        raise ModelError(f"model {model.import_path!r} does not expose get_params()")
    valid = set(get_params(deep=False))
    unknown = sorted(set(values) - valid)
    if unknown:
        raise ModelError(
            f"model {model.import_path!r} has unknown parameters: {unknown}; "
            f"valid parameters are {sorted(valid)}"
        )
    estimator.set_params(**dict(values))
    return estimator


def _build_preprocessor(name: str, spec: PreprocessorSpec) -> Any:
    preprocessor_class = import_object(spec.import_path, "preprocessor")
    try:
        return preprocessor_class(**dict(spec.parameters))
    except TypeError as error:
        raise ModelError(f"could not construct preprocessor {name!r}: {error}") from error


def _wrap_estimator(
    estimator: Any,
    wrapper_name: str,
    wrapper: WrapperSpec,
) -> Any:
    wrapper_class = import_object(wrapper.import_path, "wrapper")
    parameters = dict(wrapper.parameters)
    if wrapper.estimator_argument in parameters:
        raise ModelError(
            f"wrapper {wrapper_name!r} parameters must not set its estimator argument "
            f"{wrapper.estimator_argument!r}"
        )
    parameters[wrapper.estimator_argument] = estimator
    try:
        return wrapper_class(**parameters)
    except TypeError as error:
        raise ModelError(f"could not construct wrapper {wrapper_name!r}: {error}") from error


def build_pipeline(
    model: ModelSpec,
    preprocessors: Mapping[str, PreprocessorSpec],
    wrappers: Mapping[str, WrapperSpec],
    parameters: Mapping[str, Any] | None = None,
) -> Pipeline:
    """Build a fitted-on-demand pipeline for one model configuration.

    ``parameters`` overrides the configured defaults; it is where a sampled trial
    configuration enters. The final pipeline step is always named ``model``. Without
    wrappers, tuned parameters appear as ``model__<name>`` in
    ``Pipeline.get_params()``. With wrappers, the base estimator is nested under the
    wrapper's ``estimator_argument``, so its paths include that argument.
    """

    resolved = resolve_parameters(model, parameters)
    estimator = _build_base_estimator(model, resolved)

    for wrapper_name in model.wrappers:
        if wrapper_name not in wrappers:
            raise ModelError(f"model references unknown wrapper {wrapper_name!r}")
        estimator = _wrap_estimator(estimator, wrapper_name, wrappers[wrapper_name])

    steps: list[tuple[str, Any]] = []
    used_names: set[str] = {"model"}
    for preprocessor_name in model.preprocessors:
        if preprocessor_name in used_names:
            raise ModelError(
                f"preprocessor step name {preprocessor_name!r} conflicts with another pipeline step"
            )
        if preprocessor_name not in preprocessors:
            raise ModelError(f"model references unknown preprocessor {preprocessor_name!r}")
        steps.append(
            (
                preprocessor_name,
                _build_preprocessor(preprocessor_name, preprocessors[preprocessor_name]),
            )
        )
        used_names.add(preprocessor_name)

    steps.append(("model", estimator))
    return Pipeline(steps)


def available_prediction_methods(pipeline: Pipeline) -> tuple[str, ...]:
    """Return the configured prediction methods available on a fitted pipeline."""

    return tuple(
        method for method in PREDICTION_METHODS if callable(getattr(pipeline, method, None))
    )
