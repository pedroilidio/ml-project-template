import json
from dataclasses import replace
from pathlib import Path
from types import MappingProxyType

import matplotlib

matplotlib.use("Agg")

import pandas as pd
import pytest

from mlproject.config import PlotConfig, PlotStyle, load_config
from mlproject.evaluation import ScoringResult
from mlproject.experiments.outputs import write_experiment_outputs
from mlproject.experiments.runner import (
    AggregateScore,
    ExperimentResult,
    FoldResult,
)

REPOSITORY_ROOT = Path(__file__).resolve().parents[1]


def _config():
    return load_config(REPOSITORY_ROOT / "config" / "classification")


def _fold_result() -> FoldResult:
    score = ScoringResult(
        metric_name="accuracy",
        value=0.9,
        prediction_method="predict",
        prediction_shape=(3,),
        prediction=None,
    )
    return FoldResult(
        experiment_name="classification",
        model_name="logreg",
        dataset_name="iris",
        outer_fold=0,
        study_name="study",
        best_params=MappingProxyType({"C": 1.0}),
        best_inner_value=0.9,
        inner_scores=(0.9,),
        scores=MappingProxyType({"accuracy": score}),
        test_row_ids=pd.DataFrame({"row_id": [1, 2, 3]}),
        trials=pd.DataFrame({"number": [0]}),
    )


def _result(
    *,
    models: tuple[str, ...] = ("logreg", "random_forest", "svc"),
    datasets: tuple[str, ...] = ("iris", "wine"),
    folds: tuple[FoldResult, ...] = (),
    metric_name: str = "accuracy",
) -> ExperimentResult:
    aggregates = tuple(
        AggregateScore(
            model_name=model,
            dataset_name=dataset,
            metric_name=metric_name,
            mean=0.9 - 0.01 * model_index - 0.02 * dataset_index,
            std=0.01,
            n_folds=3,
        )
        for model_index, model in enumerate(models)
        for dataset_index, dataset in enumerate(datasets)
    )
    return ExperimentResult(
        experiment_name="classification",
        config_hash="test",
        datasets=(),
        folds=folds,
        aggregates=aggregates,
    )


def test_write_experiment_outputs_writes_tables_and_comparison(tmp_path: Path) -> None:
    config = _config()
    result = _result(folds=(_fold_result(),))

    paths = write_experiment_outputs(result, config, tmp_path, run_id="run-123")

    assert paths.manifest.exists()
    assert paths.results_csv.exists()
    assert paths.folds_csv.exists()
    assert paths.critical_difference_scores_csv.exists()
    assert paths.average_ranks_csv is not None
    assert paths.nemenyi_pvalues_csv is not None
    assert paths.friedman_test is not None
    assert {path.suffix for path in paths.critical_difference} == {
        f".{output_format}" for output_format in config.plotting.defaults.formats
    }

    manifest = json.loads(paths.manifest.read_text(encoding="utf-8"))
    assert manifest["experiment"] == "classification"
    assert manifest["run_id"] == "run-123"
    assert manifest["config_hash"] == "test"
    assert "critical_difference.pdf" in manifest["files"]

    results = pd.read_csv(paths.results_csv)
    assert list(results.columns) == ["model", "dataset", "metric", "mean", "std", "n_folds"]
    assert len(results) == 6

    folds = pd.read_csv(paths.folds_csv)
    assert list(folds.columns) == [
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
    ]
    assert len(folds) == 1

    scores = pd.read_csv(paths.critical_difference_scores_csv, index_col="dataset")
    assert scores.shape == (2, 3)


def test_write_experiment_outputs_skips_cd_for_single_model(tmp_path: Path) -> None:
    config = _config()
    result = _result(models=("logreg",), datasets=("iris",))

    paths = write_experiment_outputs(result, config, tmp_path)

    assert paths.results_csv.exists()
    assert paths.folds_csv.exists()
    assert paths.critical_difference_scores_csv.exists()
    assert paths.average_ranks_csv is None
    assert paths.nemenyi_pvalues_csv is None
    assert paths.friedman_test is None
    assert paths.critical_difference == ()


def test_write_experiment_outputs_skips_cd_for_two_models(tmp_path: Path) -> None:
    config = _config()
    result = _result(
        models=("logreg", "random_forest"),
        datasets=("iris", "wine"),
    )

    paths = write_experiment_outputs(result, config, tmp_path)

    assert paths.results_csv.exists()
    assert paths.critical_difference_scores_csv.exists()
    assert paths.average_ranks_csv is None
    assert paths.nemenyi_pvalues_csv is None
    assert paths.friedman_test is None
    assert paths.critical_difference == ()


def test_write_experiment_outputs_uses_configured_formats(tmp_path: Path) -> None:
    config = replace(
        _config(),
        plotting=PlotConfig(defaults=PlotStyle(formats=("pdf",))),
    )
    result = _result()

    paths = write_experiment_outputs(result, config, tmp_path)

    assert {path.suffix for path in paths.critical_difference} == {".pdf"}


def test_write_experiment_outputs_rejects_missing_tuning_metric(tmp_path: Path) -> None:
    config = _config()
    result = _result(metric_name="f1_macro")

    with pytest.raises(ValueError, match="no aggregate values"):
        write_experiment_outputs(result, config, tmp_path)
