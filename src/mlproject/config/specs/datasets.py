"""Dataset configuration records."""

from __future__ import annotations

from dataclasses import field

from pydantic.dataclasses import dataclass

from .common import _STRICT, _validate_unique


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class DatasetSpec:
    """A CSV dataset and the columns that identify rows and targets.

    ``group_column`` and ``time_column`` are optional hooks for grouped and
    time-ordered splitters. They are not used by the initial iid splitter path, but
    they let group/time support be added without a schema migration.
    """

    path_csv: str
    target_columns: tuple[str, ...]
    index_columns: tuple[str, ...] = field(default_factory=tuple)
    group_column: str | None = None
    time_column: str | None = None
    display_name: str = ""
    description: str = ""

    def __post_init__(self) -> None:
        if not self.path_csv.strip():
            raise ValueError("dataset path_csv must not be empty")
        if not self.target_columns:
            raise ValueError("dataset needs at least one target column")
        if any(not column.strip() for column in self.target_columns):
            raise ValueError("target column names must not be empty")
        if any(not column.strip() for column in self.index_columns):
            raise ValueError("index column names must not be empty")
        _validate_unique(self.target_columns, "target columns")
        _validate_unique(self.index_columns, "index columns")
        overlap = set(self.target_columns) & set(self.index_columns)
        if overlap:
            raise ValueError(f"columns cannot be both targets and index columns: {sorted(overlap)}")
        for name, column in (
            ("group_column", self.group_column),
            ("time_column", self.time_column),
        ):
            if column is None:
                continue
            if not column.strip():
                raise ValueError(f"{name} must not be empty")
            if column in self.target_columns or column in self.index_columns:
                raise ValueError(f"{name} {column!r} conflicts with a target or index column")
        if self.group_column is not None and self.group_column == self.time_column:
            raise ValueError("group_column and time_column must be different columns")
