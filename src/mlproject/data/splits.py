"""Cross-validation split planning and validation.

The configured sklearn splitter is used as-is. This module does not infer the target
type or switch splitters: sklearn reports an incompatible splitter, and the
experiment preflight surfaces that error. The planning functions validate the fold
geometry that nested cross-validation relies on: disjoint train/test sets, complete
outer coverage, and inner folds nested strictly inside each outer training set.
"""

from __future__ import annotations

import hashlib
import importlib
from collections.abc import Iterable
from dataclasses import dataclass
from typing import Any, Protocol, cast

import numpy as np
from numpy.typing import NDArray

from mlproject.config import CrossValidationSpec

from .loader import DatasetError, LoadedDataset


class Splitter(Protocol):
    """The subset of the sklearn splitter API used here."""

    def split(
        self,
        X: Any,
        y: Any = None,
        groups: Any = None,
    ) -> Iterable[tuple[Any, Any]]: ...


@dataclass(frozen=True, kw_only=True, slots=True, eq=False)
class Fold:
    """One train/test split, expressed as positional row indices."""

    fold: int
    train_idx: NDArray[np.int64]
    test_idx: NDArray[np.int64]

    @property
    def n_train(self) -> int:
        return int(self.train_idx.size)

    @property
    def n_test(self) -> int:
        return int(self.test_idx.size)


@dataclass(frozen=True, kw_only=True, slots=True, eq=False)
class OuterFold:
    """One outer fold and its inner folds."""

    fold: int
    train_idx: NDArray[np.int64]
    test_idx: NDArray[np.int64]
    inner: tuple[Fold, ...]

    @property
    def n_train(self) -> int:
        return int(self.train_idx.size)

    @property
    def n_test(self) -> int:
        return int(self.test_idx.size)


@dataclass(frozen=True, kw_only=True, slots=True, eq=False)
class CVPlan:
    """A validated nested-CV split plan."""

    dataset_name: str
    dataset_digest: str
    outer_spec: CrossValidationSpec
    inner_spec: CrossValidationSpec
    folds: tuple[OuterFold, ...]
    split_hash: str


def build_splitter(spec: CrossValidationSpec) -> Splitter:
    """Import and instantiate the configured sklearn-compatible splitter."""

    module_name, _, attribute = spec.import_path.rpartition(".")
    if not module_name:
        raise DatasetError(f"splitter import_path must be a dotted path, got {spec.import_path!r}")
    try:
        module = importlib.import_module(module_name)
        factory = getattr(module, attribute)
    except (ImportError, AttributeError) as error:
        raise DatasetError(f"could not import splitter {spec.import_path!r}: {error}") from error

    try:
        splitter = factory(**dict(spec.parameters))
    except (TypeError, ValueError) as error:
        raise DatasetError(
            f"could not construct splitter {spec.import_path!r} with "
            f"parameters {dict(spec.parameters)!r}: {error}"
        ) from error

    if not callable(getattr(splitter, "split", None)):
        raise DatasetError(f"{spec.import_path!r} does not provide a split() method")
    return cast(Splitter, splitter)


def _as_indices(values: Any, n_samples: int, label: str) -> NDArray[np.int64]:
    indices = np.asarray(values)
    if indices.dtype == np.bool_:
        if indices.ndim != 1 or indices.shape[0] != n_samples:
            raise DatasetError(f"{label} returned a boolean mask with an invalid shape")
        indices = np.flatnonzero(indices)
    indices = np.asarray(indices, dtype=np.int64)
    if indices.ndim != 1:
        raise DatasetError(f"{label} returned non-1D indices")
    if indices.size == 0:
        raise DatasetError(f"{label} returned an empty index set")
    if int(indices.min()) < 0 or int(indices.max()) >= n_samples:
        raise DatasetError(f"{label} returned indices outside [0, {n_samples})")
    return indices


def _validate_pair(
    train_idx: NDArray[np.int64],
    test_idx: NDArray[np.int64],
    label: str,
) -> None:
    if np.intersect1d(train_idx, test_idx).size:
        raise DatasetError(f"{label} has overlapping training and test indices")
    if np.unique(train_idx).size != train_idx.size or np.unique(test_idx).size != test_idx.size:
        raise DatasetError(f"{label} has duplicate indices")


def make_outer_folds(dataset: LoadedDataset, spec: CrossValidationSpec) -> tuple[Fold, ...]:
    """Create and validate outer folds from the configured splitter."""

    splitter = build_splitter(spec)
    try:
        raw_splits = list(splitter.split(dataset.features, dataset.targets))
    except (TypeError, ValueError) as error:
        raise DatasetError(
            f"outer splitter {spec.import_path!r} cannot split target shape "
            f"{getattr(dataset.targets, 'shape', None)}: {error}"
        ) from error

    if len(raw_splits) < 2:
        raise DatasetError(
            f"outer splitter {spec.import_path!r} produced {len(raw_splits)} fold(s); "
            "nested cross-validation needs at least two outer folds"
        )

    folds: list[Fold] = []
    n_samples = dataset.n_samples
    counts = np.zeros(n_samples, dtype=np.int64)
    for fold_number, (raw_train, raw_test) in enumerate(raw_splits):
        train_idx = _as_indices(raw_train, n_samples, f"outer fold {fold_number} train")
        test_idx = _as_indices(raw_test, n_samples, f"outer fold {fold_number} test")
        _validate_pair(train_idx, test_idx, f"outer fold {fold_number}")

        expected_train = np.setdiff1d(np.arange(n_samples), test_idx)
        if not np.array_equal(np.sort(train_idx), expected_train):
            raise DatasetError(
                f"outer fold {fold_number} training indices are not the complement "
                "of its test indices"
            )
        counts[test_idx] += 1
        folds.append(Fold(fold=fold_number, train_idx=train_idx, test_idx=test_idx))

    if not np.all(counts == 1):
        missing = int(np.count_nonzero(counts == 0))
        duplicated = int(np.count_nonzero(counts > 1))
        raise DatasetError(
            "outer folds must cover every row exactly once; "
            f"{missing} rows are unassigned and {duplicated} are assigned more than once"
        )
    return tuple(folds)


def make_inner_folds(
    dataset: LoadedDataset,
    outer_train_idx: NDArray[np.int64],
    outer_test_idx: NDArray[np.int64],
    spec: CrossValidationSpec,
) -> tuple[Fold, ...]:
    """Create and validate inner folds inside one outer training set.

    Returned indices are global row positions, not positions inside the outer
    training subset.
    """

    outer_train_idx = np.asarray(outer_train_idx, dtype=np.int64)
    outer_test_idx = np.asarray(outer_test_idx, dtype=np.int64)
    if np.intersect1d(outer_train_idx, outer_test_idx).size:
        raise DatasetError("outer training and test indices overlap")

    splitter = build_splitter(spec)
    features_train = dataset.features.iloc[outer_train_idx]
    targets_train = dataset.targets.iloc[outer_train_idx]
    try:
        raw_splits = list(splitter.split(features_train, targets_train))
    except (TypeError, ValueError) as error:
        raise DatasetError(
            f"inner splitter {spec.import_path!r} cannot split target shape "
            f"{getattr(targets_train, 'shape', None)}: {error}"
        ) from error

    if len(raw_splits) < 2:
        raise DatasetError(
            f"inner splitter {spec.import_path!r} produced {len(raw_splits)} fold(s); "
            "nested cross-validation needs at least two inner folds"
        )

    folds: list[Fold] = []
    n_samples = dataset.n_samples
    counts = np.zeros(n_samples, dtype=np.int64)
    for fold_number, (raw_train, raw_test) in enumerate(raw_splits):
        local_train = _as_indices(
            raw_train,
            outer_train_idx.size,
            f"inner fold {fold_number} train",
        )
        local_test = _as_indices(
            raw_test,
            outer_train_idx.size,
            f"inner fold {fold_number} test",
        )
        global_train = outer_train_idx[local_train]
        global_test = outer_train_idx[local_test]
        _validate_pair(global_train, global_test, f"inner fold {fold_number}")

        expected_train = np.setdiff1d(outer_train_idx, global_test)
        if not np.array_equal(np.sort(global_train), expected_train):
            raise DatasetError(
                f"inner fold {fold_number} training indices are not the complement "
                "of its validation indices inside the outer training set"
            )
        if np.intersect1d(global_test, outer_test_idx).size:
            raise DatasetError(f"inner fold {fold_number} uses outer test rows")

        counts[global_test] += 1
        folds.append(Fold(fold=fold_number, train_idx=global_train, test_idx=global_test))

    if not np.all(counts[outer_train_idx] == 1):
        raise DatasetError("inner folds must cover every outer training row exactly once")
    if np.any(counts[outer_test_idx] != 0):
        raise DatasetError("inner folds must not cover outer test rows")
    return tuple(folds)


def _split_hash(
    dataset: LoadedDataset,
    outer_spec: CrossValidationSpec,
    inner_spec: CrossValidationSpec,
    folds: tuple[OuterFold, ...],
) -> str:
    digest = hashlib.sha256()
    digest.update(dataset.name.encode("utf-8"))
    digest.update(dataset.digest.encode("utf-8"))
    digest.update(outer_spec.import_path.encode("utf-8"))
    digest.update(inner_spec.import_path.encode("utf-8"))
    for outer in folds:
        digest.update(b"outer")
        digest.update(np.int64(outer.fold).tobytes())
        digest.update(np.sort(outer.train_idx).tobytes())
        digest.update(np.sort(outer.test_idx).tobytes())
        for inner in outer.inner:
            digest.update(b"inner")
            digest.update(np.int64(inner.fold).tobytes())
            digest.update(np.sort(inner.train_idx).tobytes())
            digest.update(np.sort(inner.test_idx).tobytes())
    return digest.hexdigest()


def make_cv_plan(
    dataset: LoadedDataset,
    outer_spec: CrossValidationSpec,
    inner_spec: CrossValidationSpec,
) -> CVPlan:
    """Build and validate a complete outer/inner split plan."""

    outer_folds = make_outer_folds(dataset, outer_spec)
    folds: list[OuterFold] = []
    for outer in outer_folds:
        inner_folds = make_inner_folds(
            dataset,
            outer.train_idx,
            outer.test_idx,
            inner_spec,
        )
        folds.append(
            OuterFold(
                fold=outer.fold,
                train_idx=outer.train_idx,
                test_idx=outer.test_idx,
                inner=inner_folds,
            )
        )
    result = tuple(folds)
    return CVPlan(
        dataset_name=dataset.name,
        dataset_digest=dataset.digest,
        outer_spec=outer_spec,
        inner_spec=inner_spec,
        folds=result,
        split_hash=_split_hash(dataset, outer_spec, inner_spec, result),
    )
