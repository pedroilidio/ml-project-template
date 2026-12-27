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

from .plan import ComponentPlan, PlanError

FINAL_STEP_NAME = "model"


class ModelError(ValueError):
    """Raised when a model or its pipeline cannot be constructed."""


def _import(import_path: str, kind: str) -> Any:
    try:
        return import_attribute(import_path, kind)
    except ImportPathError as error:
        raise ModelError(str(error)) from error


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


class PipelineBuilder:
    """Construct one sklearn pipeline from a resolved component plan."""

    def __init__(
        self,
        plan: ComponentPlan,
        parameters: Mapping[str, Any] | None = None,
    ) -> None:
        self.plan = plan
        self.parameters = {} if parameters is None else dict(parameters)

    def build(self) -> Pipeline:
        """Build the root pipeline, validating sampled parameter names."""

        try:
            known = self.plan.parameter_name_set()
        except PlanError as error:
            raise ModelError(str(error)) from error
        unknown = sorted(set(self.parameters) - known)
        if unknown:
            model = self.plan.spec
            model_label = (
                model.display_name or model.import_path
                if isinstance(model, ModelSpec)
                else model.import_path
            )
            raise ModelError(
                f"model {model_label!r} has unknown parameters: {unknown}"
            )
        return self._build_component(self.plan, wrap_single=True)

    def _build_component(
        self,
        plan: ComponentPlan,
        inner: Any = None,
        *,
        wrap_single: bool = False,
    ) -> Any:
        base = self._build_base_and_wrappers(plan, inner=inner)
        if not plan.preprocessors:
            return Pipeline([(FINAL_STEP_NAME, base)]) if wrap_single else base

        steps: list[tuple[str, Any]] = []
        for child in plan.preprocessors:
            if child.name == FINAL_STEP_NAME:
                raise ModelError(
                    f"preprocessor name {FINAL_STEP_NAME!r} is reserved for the final step "
                    f"of the component {plan.name!r}"
                )
            steps.append((child.name, self._build_component(child)))
        steps.append((FINAL_STEP_NAME, base))
        return Pipeline(steps)

    def _build_base_and_wrappers(
        self,
        plan: ComponentPlan,
        inner: Any = None,
    ) -> Any:
        current = _construct(plan, plan.resolved_parameters(self.parameters), inner)
        for wrapper_plan in plan.wrappers:
            current = self._build_component(wrapper_plan, inner=current)
        return current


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
        plan = ComponentPlan.from_model(model, preprocessors, wrappers)
    except PlanError as error:
        raise ModelError(str(error)) from error
    return PipelineBuilder(plan, parameters).build()
