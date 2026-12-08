# ML Project Template

A research template for reproducible machine learning experiments. It provides a
typed TOML configuration loader, MLflow tracking, Optuna tuning helpers, declarative
plotting artifacts, and a single-package `src` layout.

The template is intentionally infrastructure-first: add project-specific data,
models, and experiment kinds without rebuilding run tracking or plotting plumbing.

## Quick start

```bash
uv sync
uv run python scripts/data/make_example_data.py
uv run pytest
uv run ruff format .
uv run ruff check .
```

Inspect runs with the local MLflow UI:

```bash
uv run mlflow ui --backend-store-uri sqlite:///mlflow.db
```

## Layout

```text
config/<root>/           # one recursively merged configuration per root
src/mlproject/           # single namespace package
  config/                # typed configuration specs and loader
  tracking/              # MLflow tracking and run metadata
  data/                  # dataset loading, row identity, split planning
  models/                # preprocessor/wrapper/estimator pipeline construction
  evaluation/            # metric evaluation and aggregation
  plotting/              # FigureSpec/TableSpec base, styles, figures
  tuning/                # Optuna sampling, study helpers, and plots
  experiments/           # nested-CV preflight, runner, and orchestration
tests/                   # unit tests mirroring src/
docs/                    # methods notes, method changes, templates
data/                    # gitignored raw/interim/processed data
mlflow.db                # gitignored MLflow SQLite tracking store
mlruns/                  # gitignored MLflow artifacts
runs/                    # gitignored Optuna databases and scratch
reports/                 # curated manuscript figures and tables
```

## Configuration

`config/main/` and `config/minimal/` are separate configuration roots. A root may be
a directory, which is searched recursively, or a single `.toml` file. Every file below
the selected root is deep-merged into one namespace. Filenames are irrelevant; table
headers define the schema. Duplicate keys across files are errors, and unknown keys
are rejected.

Select one coherent root at a time. Pointing the loader at `config/` itself would
merge every root below it; duplicate keys will normally reject that, but it is not a
supported configuration.

```toml
[datasets.iris]
path_csv = "data/iris.csv"
target_columns = ["species"]
index_columns = ["row_id"]

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"

[models.logreg.parameters.C]
default = 1.0
distribution = "float"
low = 1e-4
high = 1e2
log = true

[metrics.accuracy]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = ["predict"]

[experiments.main]
kind = "nested_cross_validation"

[experiments.main.tuning]
metric = "accuracy"
storage = "sqlite:///runs/optuna/main.db"

[experiments.main.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 5, shuffle = true, random_state = 1729 }

[experiments.main.cross_validation.inner]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 5, shuffle = true, random_state = 1729 }
```

Load it with:

```python
from mlproject.config import load_config

config = load_config("config/main")
dataset = config.datasets["iris"]
experiment = config.experiments["main"]
```

## Tracking

MLflow is the source of truth for runs. Log the resolved config, metrics, figures,
tables, and dataset provenance explicitly:

```python
from mlproject.tracking import log_config, log_environment, start_run

with start_run("my_experiment", run_name="baseline", tags={"kind": "model_comparison"}):
    log_environment()
    log_config(config)
```

The nested-CV runner creates one parent run and one nested run per model/dataset/outer
fold. It logs the resolved config, environment, dataset provenance, aggregate results
table, per-fold metrics, Optuna trials, and prediction arrays. Set
`MLFLOW_TRACKING_URI` or pass `--tracking-uri` to the CLI.

## Experiments

`mlproject.config` validates each `[experiments.<name>]` table into a
`NestedCrossValidationExperimentSpec`: models, datasets, metrics, Optuna settings,
and outer/inner splitters. Selection defaults to every model, dataset, and metric in
the configuration root; optional `[experiments.<name>.only]` or
`[experiments.<name>.exclude]` tables restrict it. `src/mlproject/experiments/`
hosts the nested-CV preflight and runner.

```python
from mlproject.config import load_config

config = load_config("config/main")
experiment = config.experiments["main"]
```

Preflight checks the selected data, split plans, metric imports, and model pipelines.
Run it without starting an experiment:

```bash
uv run python scripts/run_experiment.py \
  --config config/main --experiment main --preflight-only
```

`--no-preflight` limits the same command to static checks. It can be combined with
`--preflight-only` for a fast configuration check.

Run the full nested CV, including preflight, with a small smoke configuration:

```bash
uv run python scripts/run_experiment.py --config config/minimal
```

The runner reports every outer-fold result and the mean and sample standard
deviation across outer folds for each model, dataset, and metric. Use
`--no-preflight` to skip the dynamic smoke checks.

### Benchmark and critical-difference example

`config/benchmark/` compares five scikit-learn classifiers over ten small OpenML
datasets with twelve metrics. Download the datasets and run the complete example:

```bash
uv run python scripts/examples/download_benchmark_data.py
uv run python scripts/examples/run_model_comparison.py
```

The comparison script runs nested CV, creates MLflow runs, computes the Friedman and
Nemenyi tests with `scikit-posthocs`, and writes the critical-difference diagram and
summary tables to `reports/benchmark/`. See
[docs/experiments/benchmark.md](docs/experiments/benchmark.md) for the result and
interpretation. A standalone, configuration-free walkthrough is in
[notebooks/minimal_example.ipynb](notebooks/minimal_example.ipynb). A plain scikit-learn/Optuna version is in [notebooks/minimal_sklearn_optuna.ipynb](notebooks/minimal_sklearn_optuna.ipynb).

## Tuning

Use Optuna `Study` objects through `mlproject.tuning`; do not write custom search
loops. Tune inside training data, use nested CV when estimating performance, and
evaluate the test set once. The nested-CV runner supplies the study name and metric
direction; the helpers accept both explicitly.

```python
import optuna
from mlproject.config import load_config
from mlproject.tuning import run_study

config = load_config("config/main")
spec = config.experiments["main"].tuning


def objective(trial: optuna.Trial) -> float:
    c = trial.suggest_float("C", 1e-4, 1e2, log=True)
    return train_and_validate(c)


result = run_study(spec, objective, study_name="example", direction="maximize")
```

## Plotting

Figures and tables are declarative frozen dataclasses. The base helpers handle facet
iteration, stable filenames, and saving. Keep rendering separate from MLflow logging.

```python
from mlproject.plotting import HistogramFigure, iter_subsets, save_figure

spec = HistogramFigure(column="score", facet_by=("metric",))
for subset, info in iter_subsets(results, spec.facet_by):
    figure = spec.render(subset, info)
    save_figure(figure, spec, info, "reports/figures")
```

## Documentation

- `docs/methods.md` is the canonical current methodology.
- `docs/method_changes/` records proposals and post-implementation reports.
- `docs/experiments/` holds one note per experiment.
- `docs/templates/` contains the proposal and report templates.
