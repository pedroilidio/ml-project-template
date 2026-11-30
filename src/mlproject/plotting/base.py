"""Declarative figure and table artifacts.

A spec is a frozen dataclass that describes what to draw. Data are passed to
``render``, so the same spec can be reused across datasets and experiments. The helpers
here iterate facets, build stable paths, and save the result.
"""

from __future__ import annotations

import abc
from collections.abc import Iterator, Mapping
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import pandas as pd
from matplotlib.figure import Figure

from mlproject.config import PlotStyle

from .style import slugify


@dataclass(frozen=True, kw_only=True, slots=True)
class SubsetInfo:
    """Context for one facet of a figure or table."""

    group: str
    values: Mapping[str, Any] = field(default_factory=dict)


@dataclass(frozen=True, kw_only=True, slots=True)
class FigureSpec(abc.ABC):
    """Base class for a declarative figure."""

    name: str
    description: str = ""
    facet_by: tuple[str, ...] = ()
    style: PlotStyle = field(default_factory=PlotStyle)

    @abc.abstractmethod
    def render(self, data: pd.DataFrame, info: SubsetInfo) -> Figure:
        """Draw one figure from one data subset."""


@dataclass(frozen=True, kw_only=True, slots=True)
class TableSpec(abc.ABC):
    """Base class for a declarative statistics table."""

    name: str
    description: str = ""
    facet_by: tuple[str, ...] = ()
    write_index: bool = False

    @abc.abstractmethod
    def render(self, data: pd.DataFrame, info: SubsetInfo) -> pd.DataFrame:
        """Build the table rows for one data subset."""


def _facet_series(data: pd.DataFrame, name: str) -> pd.Series:
    if name in data.columns:
        return data[name]
    if name in data.index.names:
        return pd.Series(data.index.get_level_values(name), index=data.index, name=name)
    raise KeyError(f"facet {name!r} is neither a column nor an index level")


def _facet_name(values: Mapping[str, Any]) -> str:
    if not values:
        return "all"
    return "_".join(f"{key}={slugify(value)}" for key, value in values.items())


def iter_subsets(
    data: pd.DataFrame,
    facet_by: tuple[str, ...],
) -> Iterator[tuple[pd.DataFrame, SubsetInfo]]:
    """Yield the data subset and context for every requested facet."""

    if not facet_by:
        yield data, SubsetInfo(group="all")
        return

    keys = [_facet_series(data, name) for name in facet_by]
    for raw_values, subset in data.groupby(keys, sort=False, dropna=False):
        values = raw_values if isinstance(raw_values, tuple) else (raw_values,)
        mapping = dict(zip(facet_by, values, strict=True))
        yield subset, SubsetInfo(group=_facet_name(mapping), values=mapping)


def build_table(data: pd.DataFrame, spec: TableSpec) -> pd.DataFrame:
    """Render every facet and concatenate the results into one table."""

    frames: list[pd.DataFrame] = []
    for subset, info in iter_subsets(data, spec.facet_by):
        table = spec.render(subset, info).copy()
        for key, value in info.values.items():
            table[key] = value
        frames.append(table)

    if not frames:
        return pd.DataFrame()
    return pd.concat(frames, ignore_index=True)


def save_figure(
    figure: Figure,
    spec: FigureSpec,
    info: SubsetInfo,
    output_directory: Path | str,
) -> tuple[Path, ...]:
    """Write ``figure`` once per configured format and return the paths."""

    directory = Path(output_directory) / spec.name
    directory.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    for output_format in spec.style.formats:
        path = directory / f"{info.group}.{output_format}"
        figure.savefig(
            path,
            bbox_inches="tight",
            transparent=spec.style.transparent,
        )
        paths.append(path)
    return tuple(paths)


def save_table(
    table: pd.DataFrame,
    spec: TableSpec,
    output_directory: Path | str,
) -> Path:
    """Write one concatenated table to a stable path and return it."""

    directory = Path(output_directory)
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f"{spec.name}.csv"
    table.to_csv(path, index=spec.write_index)
    return path
