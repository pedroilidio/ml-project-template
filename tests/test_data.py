from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from mlproject.config import CrossValidationSpec, DatasetSpec
from mlproject.data import (
    DatasetError,
    build_splitter,
    load_dataset,
    make_cv_plan,
    make_inner_folds,
    make_outer_folds,
)


def make_frame(n_samples: int = 30) -> pd.DataFrame:
    rng = np.random.default_rng(0)
    return pd.DataFrame(
        {
            "row_id": np.arange(n_samples),
            "x1": rng.normal(size=n_samples),
            "x2": rng.normal(size=n_samples),
            "target": np.tile([0, 1, 2], n_samples // 3),
        }
    )


def write_dataset(
    tmp_path: Path, frame: pd.DataFrame, target_columns: tuple[str, ...] = ("target",)
) -> DatasetSpec:
    path = tmp_path / "data.csv"
    frame.to_csv(path, index=False)
    return DatasetSpec(
        path_csv=path.name,
        target_columns=target_columns,
        index_columns=("row_id",),
    )


def stratified_spec(seed: int = 0) -> CrossValidationSpec:
    return CrossValidationSpec(
        import_path="sklearn.model_selection.StratifiedKFold",
        parameters={"n_splits": 3, "shuffle": True, "random_state": seed},
    )


def kfold_spec(seed: int = 0) -> CrossValidationSpec:
    return CrossValidationSpec(
        import_path="sklearn.model_selection.KFold",
        parameters={"n_splits": 3, "shuffle": True, "random_state": seed},
    )


def test_load_dataset_preserves_rows_and_target_shape(tmp_path: Path) -> None:
    frame = make_frame()
    spec = write_dataset(tmp_path, frame)

    dataset = load_dataset("toy", spec, tmp_path)

    assert dataset.name == "toy"
    assert dataset.n_samples == len(frame)
    assert dataset.feature_names == ("x1", "x2")
    assert dataset.target_names == ("target",)
    assert dataset.index_names == ("row_id",)
    assert isinstance(dataset.targets, pd.Series)
    assert dataset.targets.tolist() == frame["target"].tolist()
    assert dataset.row_ids["row_id"].tolist() == frame["row_id"].tolist()
    assert len(dataset.digest) == 64
    assert dataset.is_multi_output is False


def test_load_dataset_keeps_multiple_targets_as_frame(tmp_path: Path) -> None:
    frame = make_frame()
    frame["target_b"] = np.tile([0, 1], len(frame) // 2)
    spec = write_dataset(tmp_path, frame, target_columns=("target", "target_b"))

    dataset = load_dataset("toy", spec, tmp_path)

    assert isinstance(dataset.targets, pd.DataFrame)
    assert tuple(dataset.targets.columns) == ("target", "target_b")
    assert dataset.is_multi_output is True


def test_digest_is_stable_and_content_sensitive(tmp_path: Path) -> None:
    frame = make_frame()
    spec = write_dataset(tmp_path, frame)

    first = load_dataset("toy", spec, tmp_path)
    second = load_dataset("toy", spec, tmp_path)
    assert first.digest == second.digest

    (tmp_path / "data.csv").write_text(
        (tmp_path / "data.csv").read_text(encoding="utf-8") + "\n",
        encoding="utf-8",
    )
    changed = load_dataset("toy", spec, tmp_path)
    assert changed.digest != first.digest


@pytest.mark.parametrize(
    "spec_kwargs, message",
    [
        ({"index_columns": ()}, "at least one index column"),
        ({"index_columns": ("missing",)}, "missing index columns"),
        ({"target_columns": ("missing",)}, "missing target columns"),
    ],
)
def test_load_dataset_rejects_invalid_columns(
    tmp_path: Path,
    spec_kwargs: dict[str, object],
    message: str,
) -> None:
    frame = make_frame()
    path = tmp_path / "data.csv"
    frame.to_csv(path, index=False)
    params = {
        "path_csv": path.name,
        "target_columns": ("target",),
        "index_columns": ("row_id",),
    }
    params.update(spec_kwargs)
    spec = DatasetSpec(**params)

    with pytest.raises(DatasetError, match=message):
        load_dataset("toy", spec, tmp_path)


def test_load_dataset_rejects_missing_file(tmp_path: Path) -> None:
    spec = DatasetSpec(
        path_csv="missing.csv",
        target_columns=("target",),
        index_columns=("row_id",),
    )

    with pytest.raises(DatasetError, match="does not exist"):
        load_dataset("toy", spec, tmp_path)


def test_load_dataset_rejects_duplicate_row_ids(tmp_path: Path) -> None:
    frame = make_frame()
    frame.loc[1, "row_id"] = frame.loc[0, "row_id"]
    spec = write_dataset(tmp_path, frame)

    with pytest.raises(DatasetError, match="duplicate row identifiers"):
        load_dataset("toy", spec, tmp_path)


def test_load_dataset_rejects_missing_targets(tmp_path: Path) -> None:
    frame = make_frame()
    frame.loc[0, "target"] = np.nan
    spec = write_dataset(tmp_path, frame)

    with pytest.raises(DatasetError, match="missing values in target"):
        load_dataset("toy", spec, tmp_path)


def test_load_dataset_rejects_no_features(tmp_path: Path) -> None:
    frame = make_frame()[["row_id", "target"]]
    spec = write_dataset(tmp_path, frame)

    with pytest.raises(DatasetError, match="no feature columns"):
        load_dataset("toy", spec, tmp_path)


def test_outer_folds_cover_rows_and_do_not_overlap(tmp_path: Path) -> None:
    frame = make_frame()
    spec = write_dataset(tmp_path, frame)
    dataset = load_dataset("toy", spec, tmp_path)

    folds = make_outer_folds(dataset, stratified_spec())

    assert len(folds) == 3
    covered = np.zeros(dataset.n_samples, dtype=int)
    for fold in folds:
        assert np.intersect1d(fold.train_idx, fold.test_idx).size == 0
        assert fold.n_train + fold.n_test == dataset.n_samples
        covered[fold.test_idx] += 1
    assert np.all(covered == 1)


def test_inner_folds_are_nested_inside_outer_training(tmp_path: Path) -> None:
    frame = make_frame()
    spec = write_dataset(tmp_path, frame)
    dataset = load_dataset("toy", spec, tmp_path)
    outer = make_outer_folds(dataset, stratified_spec())[0]

    inner = make_inner_folds(dataset, outer.train_idx, outer.test_idx, stratified_spec())

    assert len(inner) == 3
    covered = np.zeros(dataset.n_samples, dtype=int)
    for fold in inner:
        assert np.intersect1d(fold.train_idx, fold.test_idx).size == 0
        assert np.intersect1d(fold.test_idx, outer.test_idx).size == 0
        assert np.isin(fold.test_idx, outer.train_idx).all()
        covered[fold.test_idx] += 1
    assert np.all(covered[outer.train_idx] == 1)
    assert np.all(covered[outer.test_idx] == 0)


def test_cv_plan_hash_is_reproducible_and_seed_sensitive(tmp_path: Path) -> None:
    frame = make_frame()
    spec = write_dataset(tmp_path, frame)
    dataset = load_dataset("toy", spec, tmp_path)

    first = make_cv_plan(dataset, stratified_spec(seed=0), stratified_spec(seed=0))
    second = make_cv_plan(dataset, stratified_spec(seed=0), stratified_spec(seed=0))
    changed = make_cv_plan(dataset, stratified_spec(seed=1), stratified_spec(seed=0))

    assert len(first.folds) == 3
    assert first.split_hash == second.split_hash
    assert first.split_hash != changed.split_hash
    assert first.dataset_digest == dataset.digest


def test_multi_output_requires_a_compatible_splitter(tmp_path: Path) -> None:
    frame = make_frame()
    frame["target_b"] = np.tile([0, 1], len(frame) // 2)
    spec = write_dataset(tmp_path, frame, target_columns=("target", "target_b"))
    dataset = load_dataset("toy", spec, tmp_path)

    with pytest.raises(DatasetError, match="cannot split target shape"):
        make_outer_folds(dataset, stratified_spec())

    plan = make_cv_plan(dataset, kfold_spec(), kfold_spec())
    assert len(plan.folds) == 3


def test_invalid_splitter_import_is_reported(tmp_path: Path) -> None:
    spec = CrossValidationSpec(import_path="does.not.exist.Splitter")

    with pytest.raises(DatasetError, match="could not import splitter"):
        build_splitter(spec)


def test_outer_plan_requires_at_least_two_folds(tmp_path: Path) -> None:
    frame = make_frame()
    spec = write_dataset(tmp_path, frame)
    dataset = load_dataset("toy", spec, tmp_path)
    one_fold = CrossValidationSpec(
        import_path="sklearn.model_selection.ShuffleSplit",
        parameters={"n_splits": 1, "test_size": 0.2, "random_state": 0},
    )

    with pytest.raises(DatasetError, match="at least two outer folds"):
        make_outer_folds(dataset, one_fold)
