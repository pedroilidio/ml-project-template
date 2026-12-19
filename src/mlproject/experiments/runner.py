"""Nested cross-validation runner and fold-level aggregation."""

from __future__ import annotations

from collections.abc import Callable, Mapping
from concurrent.futures import ProcessPoolExecutor, as_completed
from dataclasses import dataclass, field, replace
from functools import partial
from itertools import product
from types import MappingProxyType
from typing import Any, Literal

import numpy as np
import pandas as pd

from mlproject.config import ModelSpec, ProjectConfig, TuningSpec
from mlproject.data import CVPlan, Fold, LoadedDataset, OuterFold, load_dataset, make_cv_plan
from mlproject.evaluation import Metric, MetricSet, ScoringResult
from mlproject.pipeline import build_pipeline
from mlproject.tuning import (
    StudyMetadata,
    format_study_name,
    resolve_tuning,
    tune_model,
)

from .datasets import iter_datasets
from .prepared import DatasetInfo, ExperimentError, PreparedExperiment


@dataclass(frozen=True, kw_only=True, slots=True)
class FoldKey:
    """Identity of one model/dataset/outer-fold unit."""

    model_name: str
    dataset_name: str
    outer_fold: int


@dataclass(frozen=True, kw_only=True, slots=True)
class FoldTask:
    """One independently executable fold task for a worker process."""

    prepared: PreparedExperiment
    dataset_name: str
    model_name: str
    outer_fold: int
    ordinal: int


@dataclass(frozen=True, kw_only=True, slots=True)
class FoldResult:
    """Tuning selection and outer-test evaluation for one model/fold."""

    experiment_name: str
    model_name: str
    dataset_name: str
    outer_fold: int
    study_name: str
    best_params: Mapping[str, Any]
    best_inner_value: float
    inner_scores: tuple[float, ...]
    scores: Mapping[str, ScoringResult]
    test_row_ids: pd.DataFrame = field(compare=False, repr=False)
    trials: pd.DataFrame = field(compare=False, repr=False)
    dataset_digest: str = ""
    split_hash: str = ""


@dataclass(frozen=True, kw_only=True, slots=True)
class AggregateScore:
    """Mean and sample standard deviation across outer folds."""

    model_name: str
    dataset_name: str
    metric_name: str
    mean: float
    std: float
    n_folds: int


@dataclass(frozen=True, kw_only=True, slots=True)
class ExperimentResult:
    """All outer-fold results and their per-model/dataset/metric aggregates."""

    experiment_name: str
    config_hash: str
    datasets: tuple[DatasetInfo, ...]
    folds: tuple[FoldResult, ...]
    aggregates: tuple[AggregateScore, ...]


class NestedCVRunner:
    """Run nested CV for one prepared experiment."""

    def __init__(
        self,
        prepared: PreparedExperiment,
        *,
        on_dataset: Callable[[LoadedDataset, CVPlan], None] | None = None,
        lookup_fold: Callable[[FoldKey, str, str], FoldResult | None] | None = None,
        on_fold: Callable[[FoldResult], None] | None = None,
        jobs: int = 1,
    ) -> None:
        self.prepared = prepared
        self.on_dataset = on_dataset
        self.lookup_fold = lookup_fold
        self.on_fold = on_fold
        if jobs < 1:
            raise ValueError(f"jobs must be at least 1, got {jobs!r}")
        self.jobs = jobs
        self.config: ProjectConfig = prepared.config
        self.experiment = prepared.experiment
        self.selection = prepared.selection
        self.experiment_name = prepared.experiment_name
        self.config_hash = prepared.config_hash
        self.metric_set = MetricSet.from_specs(
            {name: self.config.metrics[name] for name in self.selection.metrics}
        )
        self.tuning_metric: Metric = self.metric_set[self.experiment.tuning.metric]
        self.direction: Literal["maximize", "minimize"] = (
            "maximize" if self.tuning_metric.higher_is_better else "minimize"
        )

    def run(self) -> ExperimentResult:
        """Run every selected model/dataset/outer-fold combination."""

        if self.jobs > 1:
            return self._run_parallel()

        folds: list[FoldResult] = []
        dataset_infos: list[DatasetInfo] = []
        for dataset_name, dataset, plan in iter_datasets(self.prepared):
            dataset_infos.append(self._dataset_info(dataset_name, dataset, plan))
            if self.on_dataset is not None:
                self.on_dataset(dataset, plan)
            folds.extend(self._run_dataset(dataset_name, dataset, plan))

        return ExperimentResult(
            experiment_name=self.experiment_name,
            config_hash=self.config_hash,
            datasets=tuple(dataset_infos),
            folds=tuple(folds),
            aggregates=self._aggregate(tuple(folds)),
        )

    def _run_parallel(self) -> ExperimentResult:
        """Run independent folds in worker processes."""

        entries: list[FoldResult | None] = []
        tasks: list[FoldTask] = []
        dataset_infos: list[DatasetInfo] = []
        for dataset_name, dataset, plan in iter_datasets(self.prepared):
            dataset_infos.append(self._dataset_info(dataset_name, dataset, plan))
            if self.on_dataset is not None:
                self.on_dataset(dataset, plan)
            for model_name in self.selection.models:
                for outer in plan.folds:
                    key = FoldKey(
                        model_name=model_name,
                        dataset_name=dataset_name,
                        outer_fold=outer.fold,
                    )
                    cached = (
                        self.lookup_fold(key, dataset.digest, plan.split_hash)
                        if self.lookup_fold is not None
                        else None
                    )
                    ordinal = len(entries)
                    entries.append(cached)
                    if cached is None:
                        tasks.append(
                            FoldTask(
                                prepared=self.prepared,
                                dataset_name=dataset_name,
                                model_name=model_name,
                                outer_fold=outer.fold,
                                ordinal=ordinal,
                            )
                        )

        if tasks:
            with ProcessPoolExecutor(max_workers=min(self.jobs, len(tasks))) as executor:
                futures = {executor.submit(_run_fold_task, task): task.ordinal for task in tasks}
                try:
                    for future in as_completed(futures):
                        ordinal = futures[future]
                        result = future.result()
                        if self.on_fold is not None:
                            self.on_fold(result)
                        entries[ordinal] = result
                except Exception:
                    executor.shutdown(wait=True, cancel_futures=True)
                    raise

        if any(fold is None for fold in entries):
            raise ExperimentError("parallel fold execution did not produce every fold")
        folds = tuple(fold for fold in entries if fold is not None)
        return ExperimentResult(
            experiment_name=self.experiment_name,
            config_hash=self.config_hash,
            datasets=tuple(dataset_infos),
            folds=folds,
            aggregates=self._aggregate(folds),
        )

    def run_task(self, task: FoldTask) -> FoldResult:
        """Execute one fold task in the current process."""

        dataset = load_dataset(
            task.dataset_name,
            self.config.datasets[task.dataset_name],
            self.prepared.root,
        )
        plan = make_cv_plan(
            dataset,
            self.experiment.cross_validation.outer,
            self.experiment.cross_validation.inner,
        )
        outer = next(fold for fold in plan.folds if fold.fold == task.outer_fold)
        model_spec = self.config.models[task.model_name]
        effective_tuning = resolve_tuning(self.experiment.tuning, model_spec.tuning)
        result = self._run_outer_fold(
            task.model_name,
            model_spec,
            effective_tuning,
            task.dataset_name,
            dataset,
            plan,
            outer,
        )
        # A worker result crosses a process boundary. MappingProxyType is not
        # picklable; plain dictionaries preserve the same read-only contract for
        # the main process, which stores the result and logs it immediately.
        return replace(
            result,
            best_params=dict(result.best_params),
            scores=dict(result.scores),
        )

    def _dataset_info(
        self,
        dataset_name: str,
        dataset: LoadedDataset,
        plan: CVPlan,
    ) -> DatasetInfo:
        return DatasetInfo(
            name=dataset_name,
            digest=dataset.digest,
            split_hash=plan.split_hash,
            n_samples=dataset.n_samples,
        )

    def _run_dataset(
        self,
        dataset_name: str,
        dataset: LoadedDataset,
        plan: CVPlan,
    ) -> list[FoldResult]:
        folds: list[FoldResult] = []
        for model_name in self.selection.models:
            model_spec = self.config.models[model_name]
            folds.extend(self._run_model(model_name, model_spec, dataset_name, dataset, plan))
        return folds

    def _run_model(
        self,
        model_name: str,
        model_spec: ModelSpec,
        dataset_name: str,
        dataset: LoadedDataset,
        plan: CVPlan,
    ) -> list[FoldResult]:
        effective_tuning = resolve_tuning(self.experiment.tuning, model_spec.tuning)
        return [
            self._run_outer_fold(
                model_name,
                model_spec,
                effective_tuning,
                dataset_name,
                dataset,
                plan,
                outer,
            )
            for outer in plan.folds
        ]

    def _run_outer_fold(
        self,
        model_name: str,
        model_spec: ModelSpec,
        effective_tuning: TuningSpec,
        dataset_name: str,
        dataset: LoadedDataset,
        plan: CVPlan,
        outer: OuterFold,
    ) -> FoldResult:
        key = FoldKey(
            model_name=model_name,
            dataset_name=dataset_name,
            outer_fold=outer.fold,
        )
        if self.lookup_fold is not None:
            cached = self.lookup_fold(key, dataset.digest, plan.split_hash)
            if cached is not None:
                return cached
        study_name = format_study_name(
            self.experiment_name,
            model_name,
            outer_fold=outer.fold,
            dataset_name=dataset_name,
        )
        metadata = StudyMetadata(
            config_hash=self.config_hash,
            split_hash=plan.split_hash,
            dataset_digest=dataset.digest,
            model=model_name,
            outer_fold=outer.fold,
        )
        evaluate = partial(
            self._evaluate_inner,
            model_spec=model_spec,
            dataset=dataset,
        )
        tuned = tune_model(
            effective_tuning,
            model_spec,
            outer.inner,
            evaluate,
            study_name=study_name,
            direction=self.direction,
            metadata=metadata,
            preprocessors=self.config.preprocessors,
            wrappers=self.config.wrappers,
        )

        pipeline = build_pipeline(
            model_spec,
            self.config.preprocessors,
            self.config.wrappers,
            parameters=tuned.study.best_params,
        )
        pipeline.fit(
            dataset.features.iloc[outer.train_idx],
            dataset.targets.iloc[outer.train_idx],
        )
        scores = self.metric_set.score(
            pipeline,
            dataset.features.iloc[outer.test_idx],
            dataset.targets.iloc[outer.test_idx],
        )

        result = FoldResult(
            experiment_name=self.experiment_name,
            model_name=model_name,
            dataset_name=dataset_name,
            outer_fold=outer.fold,
            study_name=tuned.study.study_name,
            best_params=MappingProxyType(dict(tuned.study.best_params)),
            best_inner_value=tuned.study.best_value,
            inner_scores=tuned.inner_scores,
            scores=MappingProxyType(scores),
            test_row_ids=dataset.row_ids.iloc[outer.test_idx].reset_index(drop=True),
            trials=tuned.study.trials,
            dataset_digest=dataset.digest,
            split_hash=plan.split_hash,
        )
        if self.on_fold is not None:
            self.on_fold(result)
        return result

    def _evaluate_inner(
        self,
        parameters: Mapping[str, Any],
        inner_fold: Fold,
        *,
        model_spec: ModelSpec,
        dataset: LoadedDataset,
    ) -> float:
        pipeline = build_pipeline(
            model_spec,
            self.config.preprocessors,
            self.config.wrappers,
            parameters=parameters,
        )
        pipeline.fit(
            dataset.features.iloc[inner_fold.train_idx],
            dataset.targets.iloc[inner_fold.train_idx],
        )
        return self.tuning_metric.score(
            pipeline,
            dataset.features.iloc[inner_fold.test_idx],
            dataset.targets.iloc[inner_fold.test_idx],
        ).value

    def _aggregate(self, folds: tuple[FoldResult, ...]) -> tuple[AggregateScore, ...]:
        aggregates: list[AggregateScore] = []
        for model_name, dataset_name, metric_name in product(
            self.selection.models,
            self.selection.datasets,
            self.selection.metrics,
        ):
            values = [
                fold.scores[metric_name].value
                for fold in folds
                if fold.model_name == model_name
                and fold.dataset_name == dataset_name
                and metric_name in fold.scores
            ]
            if not values:
                raise ExperimentError(
                    f"no outer-fold values for {model_name}/{dataset_name}/{metric_name}"
                )
            aggregates.append(
                AggregateScore(
                    model_name=model_name,
                    dataset_name=dataset_name,
                    metric_name=metric_name,
                    mean=float(np.mean(values)),
                    std=float(np.std(values, ddof=1)) if len(values) > 1 else 0.0,
                    n_folds=len(values),
                )
            )
        return tuple(aggregates)


def _run_fold_task(task: FoldTask) -> FoldResult:
    """Process-pool entry point for one fold task."""

    runner = NestedCVRunner(task.prepared)
    return runner.run_task(task)


def run_experiment(
    prepared: PreparedExperiment,
    *,
    on_dataset: Callable[[LoadedDataset, CVPlan], None] | None = None,
    lookup_fold: Callable[[FoldKey, str, str], FoldResult | None] | None = None,
    on_fold: Callable[[FoldResult], None] | None = None,
    jobs: int = 1,
) -> ExperimentResult:
    """Run nested CV for every selected model, dataset, and outer fold.

    Datasets are loaded and planned one at a time. ``on_dataset`` is called while the
    dataset is loaded, which lets the tracking layer log provenance without retaining
    every dataset in memory.
    """

    return NestedCVRunner(
        prepared,
        on_dataset=on_dataset,
        lookup_fold=lookup_fold,
        on_fold=on_fold,
        jobs=jobs,
    ).run()
