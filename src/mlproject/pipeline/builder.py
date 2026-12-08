"""Build sklearn pipelines from model, preprocessor, and wrapper specifications.

Preprocessors are fitted inside the pipeline, so scaling and other learned
transformations never see the outer test fold. Definitions compose recursively:
wrappers are applied in order around the base object, and preprocessors are added as
steps before the result. Tuned parameters may target any component; their final names
come from :mod:`mlproject.pipeline.plan`.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from sklearn.pipeline import Pipeline

from mlproject.config import ModelSpec, PreprocessorSpec, WrapperSpec
from mlproject.imports import ImportPathError, import_attribute

from .plan import (
    ComponentPlan,
    PlanError,
    build_component_plan,
    collect_parameter_names,
    resolved_parameters,
)

FINAL_STEP_NAME = "model"


class ModelError(ValueError):
    """Raised when a model or its pipeline cannot be constructed."""


def _import(import_path: str, kind: str) -> Any:
    try:
        return import_attribute(import_path, kind)
    except ImportPathError as error:
        raise ModelError(str(error)) from error


def resolve_parameters(
    model: ModelSpec,
    overrides: Mapping[str, Any] | None = None,
) -> dict[str, Any]:
    """Return a model's own parameters, with overrides applied.

    This helper covers only the base estimator. Nested preprocessor and wrapper
    parameters are resolved by :func:`build_pipeline` from the component plan.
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


def _construct(
    plan: ComponentPlan,
    values: Mapping[str, Any],
    inner: Any,
) -> Any:
    component_class = _import(plan.spec.import_path, plan.kind)
    parameters = dict(values)
    if isinstance(plan.spec, WrapperSpec):
        if plan.spec.estimator_argument in parameters:
            raise ModelError(
                f"wrapper {plan.name!r} parameters must not set its estimator argument "
                f"{plan.spec.estimator_argument!r}"
            )
        parameters[plan.spec.estimator_argument] = inner
    try:
        return component_class(**parameters)
    except TypeError as error:
        raise ModelError(
            f"could not construct {plan.kind} {plan.name!r} ({plan.spec.import_path!r}): {error}"
        ) from error


def _build_base_and_wrappers(
    plan: ComponentPlan,
    overrides: Mapping[str, Any],
    inner: Any = None,
) -> Any:
    current = _construct(plan, resolved_parameters(plan, overrides), inner)
    for wrapper_plan in plan.wrappers:
        current = _build_component(wrapper_plan, overrides, inner=current)
    return current


def _build_component(
    plan: ComponentPlan,
    overrides: Mapping[str, Any],
    inner: Any = None,
) -> Any:
    base = _build_base_and_wrappers(plan, overrides, inner=inner)
    if not plan.preprocessors:
        return base

    steps: list[tuple[str, Any]] = []
    for child in plan.preprocessors:
        if child.name == FINAL_STEP_NAME:
            raise ModelError(
                f"preprocessor name {FINAL_STEP_NAME!r} is reserved for the final step "
                f"of the component {plan.name!r}"
            )
        steps.append((child.name, _build_component(child, overrides)))
    steps.append((FINAL_STEP_NAME, base))
    return Pipeline(steps)


def build_pipeline(
    model: ModelSpec,
    preprocessors: Mapping[str, PreprocessorSpec],
    wrappers: Mapping[str, WrapperSpec],
    parameters: Mapping[str, Any] | None = None,
) -> Pipeline:
    """Build a fitted-on-demand pipeline for one model configuration.

    ``parameters`` contains sampled values keyed by their final names, for example
    ``C`` for the model, ``standard_scaler__with_mean`` for a preprocessor, or
    ``one_vs_rest__n_jobs`` for a wrapper. Unknown names are rejected rather than
    silently passed through. The final pipeline step is always named ``model``.
    """

    try:
        plan = build_component_plan(model, preprocessors, wrappers)
    except PlanError as error:
        raise ModelError(str(error)) from error

    overrides = {} if parameters is None else dict(parameters)
    try:
        known = collect_parameter_names(plan)
    except PlanError as error:
        raise ModelError(str(error)) from error
    unknown = sorted(set(overrides) - known)
    if unknown:
        raise ModelError(
            f"model {model.display_name or model.import_path!r} has unknown parameters: {unknown}"
        )

    steps: list[tuple[str, Any]] = []
    for child in plan.preprocessors:
        if child.name == FINAL_STEP_NAME:
            raise ModelError(
                f"preprocessor name {FINAL_STEP_NAME!r} is reserved for the final step of the model"
            )
        steps.append((child.name, _build_component(child, overrides)))
    steps.append((FINAL_STEP_NAME, _build_base_and_wrappers(plan, overrides)))
    return Pipeline(steps)
