"""Cross-validation split planning and validation.

The configured sklearn splitter is used as-is. This module does not infer the target
type or switch splitters: sklearn reports an incompatible splitter, and the
experiment preflight surfaces that error. The planning functions validate the fold
geometry that nested cross-validation relies on: disjoint train/test sets, complete
outer coverage, and inner folds nested strictly inside each outer training set.
"""

from __future__ import annotations

import hashlib
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from typing import Any, Protocol, cast

import numpy as np
from numpy.typing import NDArray

from mlproject.config import CrossValidationSpec
from mlproject.imports import ImportPathError, import_attribute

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

    try:
        factory = import_attribute(spec.import_path, "splitter")
    except ImportPathError as error:
        raise DatasetError(str(error)) from error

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


def _identity(indices: NDArray[np.int64]) -> NDArray[np.int64]:
    return indices


def _validate_folds(
    raw_splits: list[tuple[Any, Any]],
    *,
    splitter_name: str,
    label: str,
    n_local: int,
    n_total: int,
    coverage_indices: NDArray[np.int64] | None = None,
    forbidden_indices: NDArray[np.int64] | None = None,
    index_map: Callable[[NDArray[np.int64]], NDArray[np.int64]] | None = None,
) -> tuple[Fold, ...]:
    if len(raw_splits) < 2:
        raise DatasetError(
            f"{label} splitter {splitter_name!r} produced {len(raw_splits)} fold(s); "
            f"nested cross-validation needs at least two {label} folds"
        )

    if coverage_indices is None:
        coverage_indices = np.arange(n_total, dtype=np.int64)
    if index_map is None:
        index_map = _identity
    if forbidden_indices is None:
        forbidden_indices = np.empty(0, dtype=np.int64)

    folds: list[Fold] = []
    counts = np.zeros(n_total, dtype=np.int64)
    for fold_number, (raw_train, raw_test) in enumerate(raw_splits):
        local_train = _as_indices(raw_train, n_local, f"{label} fold {fold_number} train")
        local_test = _as_indices(raw_test, n_local, f"{label} fold {fold_number} test")
        train_idx = index_map(local_train)
        test_idx = index_map(local_test)
        _validate_pair(train_idx, test_idx, f"{label} fold {fold_number}")

        expected_train = np.setdiff1d(coverage_indices, test_idx)
        if not np.array_equal(np.sort(train_idx), expected_train):
            raise DatasetError(
                f"{label} fold {fold_number} training indices are not the complement "
                f"of its {label} test indices"
            )
        if np.intersect1d(test_idx, forbidden_indices).size:
            raise DatasetError(f"{label} fold {fold_number} uses forbidden outer test rows")

        counts[test_idx] += 1
        folds.append(Fold(fold=fold_number, train_idx=train_idx, test_idx=test_idx))

    if not np.all(counts[coverage_indices] == 1):
        missing = int(np.count_nonzero(counts[coverage_indices] == 0))
        duplicated = int(np.count_nonzero(counts[coverage_indices] > 1))
        raise DatasetError(
            f"{label} folds must cover every row exactly once; "
            f"{missing} rows are unassigned and {duplicated} are assigned more than once"
        )
    if np.any(counts[forbidden_indices] != 0):
        raise DatasetError(f"{label} folds must not cover forbidden outer test rows")
    return tuple(folds)


def _split_raw(
    data: Any,
    targets: Any,
    spec: CrossValidationSpec,
    label: str,
) -> list[tuple[Any, Any]]:
    splitter = build_splitter(spec)
    try:
        return list(splitter.split(data, targets))
    except (TypeError, ValueError) as error:
        raise DatasetError(
            f"{label} splitter {spec.import_path!r} cannot split target shape "
            f"{getattr(targets, 'shape', None)}: {error}"
        ) from error


def make_outer_folds(dataset: LoadedDataset, spec: CrossValidationSpec) -> tuple[Fold, ...]:
    """Create and validate outer folds from the configured splitter."""

    raw_splits = _split_raw(dataset.features, dataset.targets, spec, "outer")
    return _validate_folds(
        raw_splits,
        splitter_name=spec.import_path,
        label="outer",
        n_local=dataset.n_samples,
        n_total=dataset.n_samples,
    )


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

    raw_splits = _split_raw(
        dataset.features.iloc[outer_train_idx],
        dataset.targets.iloc[outer_train_idx],
        spec,
        "inner",
    )
    return _validate_folds(
        raw_splits,
        splitter_name=spec.import_path,
        label="inner",
        n_local=outer_train_idx.size,
        n_total=dataset.n_samples,
        coverage_indices=outer_train_idx,
        forbidden_indices=outer_test_idx,
        index_map=lambda indices: outer_train_idx[indices],
    )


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
