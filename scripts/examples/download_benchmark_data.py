"""Download the ten small OpenML datasets used by the benchmark example."""

from __future__ import annotations

import os
from pathlib import Path

import pandas as pd

REPO_ROOT = Path(__file__).resolve().parents[2]
CACHE_ROOT = REPO_ROOT / ".openml_cache"
OUTPUT_ROOT = REPO_ROOT / "data" / "examples"

DATASETS = {
    "iris": 61,
    "wine": 187,
    "breast_w": 15,
    "diabetes": 37,
    "blood_transfusion": 1464,
    "ionosphere": 59,
    "sonar": 40,
    "heart_statlog": 53,
    "vehicle": 54,
    "segment": 36,
}


def main() -> None:
    os.environ.setdefault("SCIKIT_LEARN_DATA", str(CACHE_ROOT))
    from sklearn.datasets import fetch_openml

    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    for name, data_id in DATASETS.items():
        bunch = fetch_openml(
            data_id=data_id, as_frame=False, parser="liac-arff"
        )
        frame = pd.DataFrame(bunch.data, columns=bunch.feature_names)
        labels = pd.Series(bunch.target).astype(str)
        classes = sorted(labels.unique())
        mapping = {label: index for index, label in enumerate(classes)}
        frame.insert(0, "row_id", range(len(frame)))
        frame["target"] = labels.map(mapping).astype(int)

        feature_columns = [
            column
            for column in frame.columns
            if column not in {"row_id", "target"}
        ]
        categorical = [
            column
            for column in feature_columns
            if not pd.api.types.is_numeric_dtype(frame[column])
        ]
        if categorical:
            frame = pd.get_dummies(frame, columns=categorical, dtype=int)

        if frame["target"].isna().any():
            raise ValueError(f"dataset {name!r} has missing target values")

        frame.columns = [str(column) for column in frame.columns]
        path = OUTPUT_ROOT / f"{name}.csv"
        frame.to_csv(path, index=False)
        print(
            f"{name}: {frame.shape[0]} rows, {frame.shape[1] - 2} features, {len(classes)} classes"
        )


if __name__ == "__main__":
    main()
