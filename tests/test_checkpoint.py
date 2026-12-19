from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from mlproject.evaluation import ScoringResult
from mlproject.experiments.checkpoint import CheckpointError, CheckpointStore, ParentState
from mlproject.experiments.runner import FoldKey, FoldResult


def _store(tmp_path: Path) -> CheckpointStore:
    return CheckpointStore(
        experiment_name="main",
        config_hash="abc123",
        tracking_uri="sqlite:///mlflow.db",
        root=tmp_path,
    )


def _fold() -> FoldResult:
    score = ScoringResult(
        metric_name="rmse",
        value=0.5,
        prediction_method="predict",
        prediction_shape=(4,),
        prediction=np.arange(4.0),
    )
    return FoldResult(
        experiment_name="main",
        model_name="model",
        dataset_name="dataset",
        outer_fold=1,
        study_name="main__dataset__model__outer-r00_fold01",
        best_params={"alpha": 0.1},
        best_inner_value=0.4,
        inner_scores=(0.4, 0.6),
        scores={"rmse": score},
        test_row_ids=pd.DataFrame({"row_id": [1, 2, 3, 4]}),
        trials=pd.DataFrame({"number": [0], "value": [0.4]}),
        dataset_digest="digest",
        split_hash="split",
    )


def test_checkpoint_round_trip_and_clear(tmp_path: Path) -> None:
    store = _store(tmp_path)
    state = ParentState(
        run_id="run-1",
        experiment_name="main",
        config_hash="abc123",
        tracking_uri="sqlite:///mlflow.db",
        git_commit="deadbeef",
    )
    store.save_parent(state)
    assert store.load_parent() == state

    key = FoldKey(model_name="model", dataset_name="dataset", outer_fold=1)
    fold = _fold()
    store.save_fold(key, fold, dataset_digest="digest", split_hash="split")
    loaded = store.load_fold(key, dataset_digest="digest", split_hash="split")
    assert loaded is not None
    assert loaded.study_name == fold.study_name
    assert loaded.best_params == {"alpha": 0.1}
    assert loaded.scores["rmse"].value == 0.5
    np.testing.assert_array_equal(loaded.scores["rmse"].prediction, np.arange(4.0))

    assert store.load_fold(key, dataset_digest="other", split_hash="split") is None
    assert store.load_fold(key, dataset_digest="digest", split_hash="other") is None
    store.clear_state()
    assert store.load_parent() is None
    assert store.load_fold(key, dataset_digest="digest", split_hash="split") is None


def test_corrupt_checkpoint_is_ignored(tmp_path: Path) -> None:
    store = _store(tmp_path)
    key = FoldKey(model_name="model", dataset_name="dataset", outer_fold=1)
    path = store.fold_path(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"not a pickle")
    assert store.load_fold(key, dataset_digest="digest", split_hash="split") is None


def test_nonblocking_lock_rejects_a_second_owner(tmp_path: Path) -> None:
    first = _store(tmp_path)
    second = _store(tmp_path)
    with (
        first.lock(wait=False),
        pytest.raises(CheckpointError, match="another process"),
        second.lock(wait=False),
    ):
        pass
