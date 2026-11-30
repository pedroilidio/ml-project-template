"""Dataset loading, row identity, and schema validation."""

from __future__ import annotations

import hashlib
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

from mlproject.config import DatasetSpec, resolve_path


class DatasetError(ValueError):
    """Raised when a dataset cannot be loaded or validated."""


@dataclass(frozen=True, kw_only=True, slots=True, eq=False)
class LoadedDataset:
    """A validated dataset with explicit row identity and targets.

    ``targets`` is a Series for a single target column and a DataFrame for multiple
    target columns. ``row_ids`` always remains a DataFrame so composite indexes are
    supported without changing the type.
    """

    name: str
    source: Path
    features: pd.DataFrame
    targets: pd.Series | pd.DataFrame
    row_ids: pd.DataFrame
    digest: str
    feature_names: tuple[str, ...]
    target_names: tuple[str, ...]
    index_names: tuple[str, ...]

    def __post_init__(self) -> None:
        n_samples = len(self.features)
        if n_samples == 0:
            raise ValueError("loaded dataset has no rows")
        if len(self.targets) != n_samples or len(self.row_ids) != n_samples:
            raise ValueError("features, targets, and row_ids must have the same length")

    @property
    def n_samples(self) -> int:
        return len(self.features)

    @property
    def is_multi_output(self) -> bool:
        return isinstance(self.targets, pd.DataFrame)


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_dataset(name: str, spec: DatasetSpec, root: Path | str) -> LoadedDataset:
    """Load ``spec.path_csv`` relative to ``root`` and validate its columns.

    The raw file is not modified. Rows are never dropped: missing targets, duplicate
    row identifiers, and missing columns are errors. Feature columns may contain
    missing values; those are the model pipeline's responsibility.
    """

    source = resolve_path(spec.path_csv, root)
    if not source.is_file():
        raise DatasetError(f"dataset {name!r} file does not exist: {source}")

    try:
        frame = pd.read_csv(source)
    except (pd.errors.EmptyDataError, pd.errors.ParserError) as error:
        raise DatasetError(f"could not read dataset {name!r} from {source}: {error}") from error

    frame = frame.reset_index(drop=True)
    if frame.empty:
        raise DatasetError(f"dataset {name!r} has no rows: {source}")
    if frame.columns.duplicated().any():
        duplicates = sorted(set(frame.columns[frame.columns.duplicated()]))
        raise DatasetError(f"dataset {name!r} has duplicate columns: {duplicates}")

    index_columns = tuple(spec.index_columns)
    target_columns = tuple(spec.target_columns)
    if not index_columns:
        raise DatasetError(f"dataset {name!r} needs at least one index column")

    missing_index = [column for column in index_columns if column not in frame.columns]
    missing_target = [column for column in target_columns if column not in frame.columns]
    if missing_index:
        raise DatasetError(f"dataset {name!r} is missing index columns: {missing_index}")
    if missing_target:
        raise DatasetError(f"dataset {name!r} is missing target columns: {missing_target}")

    overlap = set(index_columns) & set(target_columns)
    if overlap:
        raise DatasetError(
            f"dataset {name!r} uses columns as both index and target: {sorted(overlap)}"
        )

    row_ids = frame.loc[:, list(index_columns)].copy()
    if row_ids.isna().any().any():
        raise DatasetError(f"dataset {name!r} has missing values in index columns")
    if row_ids.duplicated().any():
        raise DatasetError(f"dataset {name!r} has duplicate row identifiers")

    targets = frame.loc[:, list(target_columns)].copy()
    if targets.isna().any().any():
        raise DatasetError(f"dataset {name!r} has missing values in target columns")
    if len(target_columns) == 1:
        targets = targets.iloc[:, 0]

    features = frame.drop(columns=[*index_columns, *target_columns])
    if features.shape[1] == 0:
        raise DatasetError(f"dataset {name!r} has no feature columns")

    return LoadedDataset(
        name=name,
        source=source,
        features=features,
        targets=targets,
        row_ids=row_ids,
        digest=_sha256_file(source),
        feature_names=tuple(features.columns),
        target_names=target_columns,
        index_names=index_columns,
    )
