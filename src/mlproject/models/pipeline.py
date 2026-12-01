"""Build sklearn pipelines from model, preprocessor, and wrapper specifications.

Preprocessors are fitted inside the pipeline, so scaling and other learned
transformations never see the outer test fold. Tuned parameters belong to the base
estimator and are applied before any wrapper; wrapper parameters are fixed.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from sklearn.pipeline import Pipeline

from mlproject.config import ModelSpec, PreprocessorSpec, WrapperSpec
from mlproject.imports import ImportPathError, import_attribute


class ModelError(ValueError):
    """Raised when a model or its pipeline cannot be constructed."""


def _import_model(import_path: str) -> Any:
    try:
        return import_attribute(import_path, "model")
    except ImportPathError as error:
        raise ModelError(str(error)) from error


def _import_preprocessor(import_path: str) -> Any:
    try:
        return import_attribute(import_path, "preprocessor")
    except ImportPathError as error:
        raise ModelError(str(error)) from error


def _import_wrapper(import_path: str) -> Any:
    try:
        return import_attribute(import_path, "wrapper")
    except ImportPathError as error:
        raise ModelError(str(error)) from error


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
    estimator_class = _import_model(model.import_path)
    try:
        return estimator_class(**dict(values))
    except TypeError as error:
        raise ModelError(f"could not construct model {model.import_path!r}: {error}") from error


def _build_preprocessor(name: str, spec: PreprocessorSpec) -> Any:
    preprocessor_class = _import_preprocessor(spec.import_path)
    try:
        return preprocessor_class(**dict(spec.parameters))
    except TypeError as error:
        raise ModelError(f"could not construct preprocessor {name!r}: {error}") from error


def _wrap_estimator(
    estimator: Any,
    wrapper_name: str,
    wrapper: WrapperSpec,
) -> Any:
    wrapper_class = _import_wrapper(wrapper.import_path)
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
        estimator = _wrap_estimator(estimator, wrapper_name, wrappers[wrapper_name])

    steps = [
        (
            preprocessor_name,
            _build_preprocessor(preprocessor_name, preprocessors[preprocessor_name]),
        )
        for preprocessor_name in model.preprocessors
    ]
    steps.append(("model", estimator))
    return Pipeline(steps)
