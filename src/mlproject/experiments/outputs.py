"""Write experiment results and comparison figures to the reports folder."""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from mlproject.config import ProjectConfig
from mlproject.evaluation import compare_models
from mlproject.plotting import plot_critical_difference

from .runner import ExperimentResult

LOGGER = logging.getLogger(__name__)


class OutputError(ValueError):
    """Raised when experiment outputs cannot be produced."""


@dataclass(frozen=True, kw_only=True, slots=True)
class OutputPaths:
    """Files written for one experiment."""

    directory: Path
    manifest: Path
    results_csv: Path
    folds_csv: Path
    critical_difference_scores_csv: Path
    average_ranks_csv: Path | None
    nemenyi_pvalues_csv: Path | None
    friedman_test: Path | None
    critical_difference: tuple[Path, ...]


def _results_frame(result: ExperimentResult) -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "model": aggregate.model_name,
                "dataset": aggregate.dataset_name,
                "metric": aggregate.metric_name,
                "mean": aggregate.mean,
                "std": aggregate.std,
                "n_folds": aggregate.n_folds,
            }
            for aggregate in result.aggregates
        ],
        columns=["model", "dataset", "metric", "mean", "std", "n_folds"],
    )


def _folds_frame(result: ExperimentResult) -> pd.DataFrame:
    rows: list[dict[str, Any]] = []
    for fold in result.folds:
        for metric_name, score in fold.scores.items():
            rows.append(
                {
                    "model": fold.model_name,
                    "dataset": fold.dataset_name,
                    "outer_fold": fold.outer_fold,
                    "metric": metric_name,
                    "value": score.value,
                    "prediction_method": score.prediction_method,
                    "prediction_shape": str(score.prediction_shape),
                    "best_inner_value": fold.best_inner_value,
                    "best_params": json.dumps(dict(fold.best_params), default=str),
                    "inner_scores": json.dumps(list(fold.inner_scores)),
                }
            )
    return pd.DataFrame(
        rows,
        columns=[
            "model",
            "dataset",
            "outer_fold",
            "metric",
            "value",
            "prediction_method",
            "prediction_shape",
            "best_inner_value",
            "best_params",
            "inner_scores",
        ],
    )


def _comparison_matrix(result: ExperimentResult, metric_name: str) -> pd.DataFrame:
    rows = [aggregate for aggregate in result.aggregates if aggregate.metric_name == metric_name]
    if not rows:
        raise OutputError(f"no aggregate values found for tuning metric {metric_name!r}")

    scores = pd.DataFrame(
        [
            {
                "dataset": aggregate.dataset_name,
                "model": aggregate.model_name,
                "mean": aggregate.mean,
            }
            for aggregate in rows
        ]
    ).pivot(index="dataset", columns="model", values="mean")
    if scores.isna().any().any():
        raise OutputError(f"incomplete comparison scores for metric {metric_name!r}")
    if not np.isfinite(scores.to_numpy(dtype=float)).all():
        raise OutputError(f"non-finite comparison scores for metric {metric_name!r}")
    return scores.sort_index(axis=0).sort_index(axis=1)


def _manifest(
    result: ExperimentResult,
    run_id: str | None,
    files: tuple[Path, ...],
) -> dict[str, Any]:
    return {
        "experiment": result.experiment_name,
        "run_id": run_id,
        "config_hash": result.config_hash,
        "generated_at_utc": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "files": [path.name for path in files],
    }


def write_experiment_outputs(
    result: ExperimentResult,
    config: ProjectConfig,
    output_dir: Path | str,
    *,
    run_id: str | None = None,
) -> OutputPaths:
    """Write aggregate/fold results and, when possible, a critical-difference diagram."""

    if result.experiment_name not in config.experiments:
        raise OutputError(f"unknown experiment {result.experiment_name!r}")
    experiment = config.experiments[result.experiment_name]
    metric_name = experiment.tuning.metric

    directory = Path(output_dir)
    directory.mkdir(parents=True, exist_ok=True)

    manifest = directory / "manifest.json"
    results_csv = directory / "results.csv"
    folds_csv = directory / "folds.csv"
    scores_csv = directory / "critical_difference_scores.csv"
    results = _results_frame(result)
    folds = _folds_frame(result)
    if not np.isfinite(results[["mean", "std"]].to_numpy(dtype=float)).all():
        raise OutputError("results contain non-finite mean or standard deviation values")
    scores = _comparison_matrix(result, metric_name)

    results.to_csv(results_csv, index=False)
    folds.to_csv(folds_csv, index=False)
    scores.to_csv(scores_csv, index_label="dataset")

    if scores.shape[0] < 2 or scores.shape[1] < 3:
        LOGGER.warning(
            "skipping critical-difference diagram: requires at least three models and "
            "two datasets (got %d models and %d datasets)",
            scores.shape[1],
            scores.shape[0],
        )
        manifest_files = (results_csv, folds_csv, scores_csv)
        manifest.write_text(
            json.dumps(_manifest(result, run_id, manifest_files), indent=2) + "\n",
            encoding="utf-8",
        )
        return OutputPaths(
            directory=directory,
            manifest=manifest,
            results_csv=results_csv,
            folds_csv=folds_csv,
            critical_difference_scores_csv=scores_csv,
            average_ranks_csv=None,
            nemenyi_pvalues_csv=None,
            friedman_test=None,
            critical_difference=(),
        )

    comparison = compare_models(
        scores,
        higher_is_better=config.metrics[metric_name].higher_is_better,
    )
    average_ranks_csv = directory / "average_ranks.csv"
    nemenyi_pvalues_csv = directory / "nemenyi_pvalues.csv"
    friedman_test = directory / "friedman_test.txt"
    comparison.average_ranks.rename("average_rank").to_csv(average_ranks_csv, index_label="model")
    comparison.nemenyi_pvalues.to_csv(nemenyi_pvalues_csv, index_label="model")
    friedman_test.write_text(
        f"statistic={comparison.friedman_statistic:.12g}\n"
        f"p_value={comparison.friedman_pvalue:.12g}\n",
        encoding="utf-8",
    )

    figure = plot_critical_difference(
        comparison.average_ranks,
        comparison.nemenyi_pvalues,
        title=f"{result.experiment_name}: {metric_name}",
    )
    critical_difference: list[Path] = []
    for output_format in config.plotting.defaults.formats:
        path = directory / f"critical_difference.{output_format}"
        figure.savefig(
            path,
            bbox_inches="tight",
            dpi=config.plotting.defaults.dpi,
            transparent=config.plotting.defaults.transparent,
        )
        critical_difference.append(path)
    plt.close(figure)

    manifest_files = (
        results_csv,
        folds_csv,
        scores_csv,
        average_ranks_csv,
        nemenyi_pvalues_csv,
        friedman_test,
        *critical_difference,
    )
    manifest.write_text(
        json.dumps(_manifest(result, run_id, manifest_files), indent=2) + "\n",
        encoding="utf-8",
    )

    return OutputPaths(
        directory=directory,
        manifest=manifest,
        results_csv=results_csv,
        folds_csv=folds_csv,
        critical_difference_scores_csv=scores_csv,
        average_ranks_csv=average_ranks_csv,
        nemenyi_pvalues_csv=nemenyi_pvalues_csv,
        friedman_test=friedman_test,
        critical_difference=tuple(critical_difference),
    )
