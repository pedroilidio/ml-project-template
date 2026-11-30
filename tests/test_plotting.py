from dataclasses import dataclass

import matplotlib

matplotlib.use("Agg")

import pandas as pd
import pytest
from matplotlib import pyplot as plt

from mlproject.config import PlotStyle
from mlproject.plotting import (
    CalibrationCurveFigure,
    HistogramFigure,
    SubsetInfo,
    TableSpec,
    build_table,
    iter_subsets,
    save_figure,
    save_table,
)


@dataclass(frozen=True, kw_only=True, slots=True)
class MeanTable(TableSpec):
    name: str = "mean"
    value_column: str = "value"

    def render(self, data: pd.DataFrame, info) -> pd.DataFrame:
        return pd.DataFrame(
            {
                "mean": [data[self.value_column].mean()],
                "n": [len(data)],
            }
        )


@pytest.fixture
def frame() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "value": [1.0, 2.0, 3.0, 4.0],
            "metric": ["a", "a", "b", "b"],
        }
    )


def test_iter_subsets(frame: pd.DataFrame) -> None:
    subsets = list(iter_subsets(frame, ("metric",)))

    assert [info.group for _, info in subsets] == ["metric=a", "metric=b"]
    assert [len(subset) for subset, _ in subsets] == [2, 2]
    assert subsets[0][1].values == {"metric": "a"}


def test_histogram_saves_one_file_per_format(frame: pd.DataFrame, tmp_path) -> None:
    spec = HistogramFigure(
        column="value",
        facet_by=("metric",),
        bins=2,
        style=PlotStyle(formats=("pdf", "png")),
    )

    paths = []
    for subset, info in iter_subsets(frame, spec.facet_by):
        figure = spec.render(subset, info)
        paths.extend(save_figure(figure, spec, info, tmp_path))
        plt.close(figure)

    assert all(path.exists() and path.stat().st_size > 0 for path in paths)
    assert len(paths) == 4
    assert {path.suffix for path in paths} == {".pdf", ".png"}
    assert paths[0].parent.name == "histogram"


def test_table_facets_are_concatenated(frame: pd.DataFrame, tmp_path) -> None:
    spec = MeanTable(value_column="value", facet_by=("metric",))

    table = build_table(frame, spec)
    path = save_table(table, spec, tmp_path)

    assert table.to_dict("records") == [
        {"mean": 1.5, "n": 2, "metric": "a"},
        {"mean": 3.5, "n": 2, "metric": "b"},
    ]
    assert path.exists()


def test_calibration_figure_uses_sklearn_display(tmp_path) -> None:
    frame = pd.DataFrame(
        {
            "target": [0, 0, 0, 1, 1, 1],
            "probability": [0.05, 0.2, 0.4, 0.6, 0.8, 0.95],
        }
    )
    spec = CalibrationCurveFigure(n_bins=3)
    info = SubsetInfo(group="all")

    figure = spec.render(frame, info)
    paths = save_figure(figure, spec, info, tmp_path)
    plt.close(figure)

    assert len(paths) == 1
    assert paths[0].exists()
    assert paths[0].parent.name == "calibration_curve"
