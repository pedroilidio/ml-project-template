from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
import pytest


@pytest.fixture
def project_factory(tmp_path: Path):
    def make(
        *,
        n_samples: int = 30,
        metrics: tuple[str, ...] = ("accuracy",),
        n_trials: int = 1,
    ) -> Path:
        rng = np.random.default_rng(0)
        X = rng.normal(size=(n_samples, 2))
        y = (X[:, 0] > 0).astype(int)
        pd.DataFrame(
            {
                "row_id": np.arange(n_samples),
                "x1": X[:, 0],
                "x2": X[:, 1],
                "target": y,
            }
        ).to_csv(tmp_path / "data.csv", index=False)

        metric_blocks: list[str] = []
        if "accuracy" in metrics:
            metric_blocks.append(
                """
[metrics.accuracy]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = ["predict"]
"""
            )
        if "auroc" in metrics:
            metric_blocks.append(
                """
[metrics.auroc]
import_path = "mlproject.evaluation.binary_auroc"
higher_is_better = true
prediction_methods = ["predict_proba"]
"""
            )

        config = f"""
[datasets.example]
path_csv = "data.csv"
target_columns = ["target"]
index_columns = ["row_id"]

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"

{"".join(metric_blocks)}
[experiments.classification]
kind = "nested_cross_validation"
task_type = "classification"

[experiments.classification.tuning]
metric = "accuracy"
n_trials = {n_trials}
sampler = "random"
pruner = "none"
seed = 0
storage = "sqlite:///{tmp_path / "optuna.db"}"

[experiments.classification.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = {{ n_splits = 2, shuffle = true, random_state = 0 }}

[experiments.classification.cross_validation.inner]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = {{ n_splits = 2, shuffle = true, random_state = 0 }}
"""
        config_path = tmp_path / "config.toml"
        config_path.write_text(config, encoding="utf-8")
        return config_path

    return make
