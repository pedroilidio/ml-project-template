"""Write the small Iris dataset used by the example configuration.

The dataset is derived from scikit-learn's bundled copy. It is intentionally
gitignored; run this script to recreate ``data/iris.csv`` before the example run.
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd
from sklearn.datasets import load_iris

REPO_ROOT = Path(__file__).resolve().parents[2]
OUTPUT_PATH = REPO_ROOT / "data" / "iris.csv"


def main() -> None:
    iris = load_iris(as_frame=True)
    frame = iris.data.copy()
    frame.columns = [
        column.removesuffix(" (cm)").replace(" ", "_") for column in frame.columns
    ]
    frame.insert(0, "row_id", range(len(frame)))
    frame["species"] = iris.target_names[iris.target]

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    frame.to_csv(OUTPUT_PATH, index=False)
    print(f"wrote {len(frame)} rows and {len(frame.columns)} columns to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
