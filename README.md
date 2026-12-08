# ML Project Template

A research template for reproducible machine learning experiments. It provides a
typed TOML configuration loader, MLflow tracking, Optuna tuning helpers, declarative
plotting artifacts, and a single-package `src` layout.

The template is intentionally infrastructure-first: add project-specific data,
models, and experiment kinds without rebuilding run tracking or plotting plumbing.

## Core idea

A project describes three reusable building blocks in TOML:

- **Dataset** (`[datasets.<name>]`): a CSV file plus the columns that identify rows
  and hold the target.
- **Model** (`[models.<name>]`): an estimator import path, optional preprocessing,
  and the hyperparameters to fix or tune.
- **Metric** (`[metrics.<name>]`): a callable that scores predictions against the
  target.

The blocks are independent: each is defined once and referenced by name. An
**experiment** (`[experiments.<name>]`) brings them together and defines the
evaluation protocol:

```mermaid
graph LR
    D["Datasets"] --> E["Experiment"]
    M["Models"] --> E
    R["Metrics"] --> E
    E --> P["Nested cross-validation: models x datasets x metrics x outer folds"]
```

With no `only` or `exclude` table, every definition in the same configuration root
is selected, so a new dataset or model becomes part of an experiment without editing
`[experiments.*]`. Use `only` or `exclude` to restrict a run.

## Minimal working example

A complete configuration with one dataset, one model, one metric, and one
experiment. The repository contains a ready-to-run variant at
[config/minimal/config.toml](config/minimal/config.toml):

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

[experiments.minimal]
kind = "nested_cross_validation"

[experiments.minimal.tuning]
metric = "accuracy"
n_trials = 3
storage = "sqlite:///runs/optuna/minimal.db"

[experiments.minimal.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 2, shuffle = true, random_state = 0 }

[experiments.minimal.cross_validation.inner]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 2, shuffle = true, random_state = 0 }
```

Generate the example data and run the nested CV:

```bash
uv sync
uv run python scripts/data/make_example_data.py
uv run python scripts/run_experiment.py --config config/minimal
```

The runner preflights the configuration and data, tunes the single hyperparameter
`C` on the inner folds, evaluates accuracy on the outer folds, and records the run in
MLflow. To stop after the checks:

```bash
uv run python scripts/run_experiment.py --config config/minimal --preflight-only
```

The rest of the README explains each block. Minimal snippets come first; the
**Full options** paragraphs are only needed when they apply. Names such as `iris`,
`logreg`, and `minimal` are arbitrary; the repository's full example uses `main`, and
the benchmark root uses `benchmark`.

## Defining a dataset

Minimal:

```toml
[datasets.iris]
path_csv = "data/iris.csv"
target_columns = ["species"]
index_columns = ["row_id"]
```

- `path_csv` is a CSV path resolved from the repository root (the CLI's `--root`,
  default `.`). The loader does not modify the file.
- `target_columns` names one or more target columns. They must exist and contain no
  missing values. A single target is passed to the model as a Series.
- `index_columns` names at least one column that identifies a row. The columns must
  exist, be non-null, and be unique. They are never used as features and are saved
  with test predictions for traceability.
- Every column not listed in either field is a feature. Missing feature values are
  allowed; the model pipeline is responsible for handling them (for example with
  `SimpleImputer`).

### Full options

- `display_name` and `description` are optional human-readable labels stored in the
  resolved configuration.
- `group_column` and `time_column` are accepted and validated, but the current
  nested-CV planner does not pass them to the splitter. They are reserved for
  group- or time-aware splitting; setting them does not yet change the folds.
- Several target columns are supported by the data model. Whether a particular model
  and metric accept a two-dimensional target depends on their implementation; check
  this with `--preflight-only` before a long run.

## Defining a model

Minimal:

```toml
[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"
```

`import_path` must be a dotted path to an importable estimator class. With no
parameters, the estimator's own defaults are used.

### Fixed and tuned parameters

Add constructor arguments under `parameters`. A parameter without `distribution` is
fixed; a parameter with a `distribution` is tuned by Optuna:

```toml
[models.logreg.parameters.max_iter]   # fixed
default = 1000

[models.logreg.parameters.C]          # tuned
default = 1.0
distribution = "float"
low = 1e-4
high = 1e2
log = true
```

`default` is required and is the value used when no trial overrides it. A tuned
parameter must have a default inside its range or choices.

| `distribution` | Required fields | Optional fields |
| --- | --- | --- |
| `"float"` | `low`, `high` | `step` (positive), `log` (requires `low > 0`) |
| `"int"` | `low`, `high` (integral) | `step` (default 1, integral), `log` (requires `low >= 1`) |
| `"categorical"` | `choices` (non-empty), default in `choices` | - |

`log = true` samples on a log scale and cannot be combined with `step`. Only
declared parameters are passed to the estimator. A name that the estimator's
constructor does not accept makes pipeline construction fail.

### Full options

- `display_name` and `description` are optional human-readable labels stored in the
  resolved configuration.
- `style = { color = "C0", marker = "o", linestyle = "-" }` is optional presentation
  metadata stored with the model definition.
- `preprocessors` and `wrappers` reference the tables described below.

### Preprocessing and wrappers

Preprocessors are scikit-learn transformers fitted **inside each training fold** and
applied in the listed order before the estimator. Define them once and reference them
by name:

```toml
[preprocessors.standard_scaler]
import_path = "sklearn.preprocessing.StandardScaler"
parameters = { with_mean = true, with_std = true }

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"
preprocessors = ["standard_scaler"]
```

Wrappers are fixed meta-estimators such as `OneVsRestClassifier`. They are applied
in list order around the base estimator:

```toml
[wrappers.one_vs_rest]
import_path = "sklearn.multiclass.OneVsRestClassifier"
estimator_argument = "estimator"

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"
wrappers = ["one_vs_rest"]
```

Wrapper parameters are fixed and must not set `estimator_argument`; tuned parameters
always belong to the base estimator.

### Per-model tuning overrides

An experiment sets the global tuning budget. A model can override its budget,
sampler, pruner, seed, or storage, but not the tuning metric:

```toml
[models.logreg.tuning]
n_trials = 100
sampler = "tpe"       # "tpe" | "random"
pruner = "median"     # "median" | "hyperband" | "none"
seed = 0
storage = "sqlite:///runs/optuna/logreg.db"
```

## Defining a metric

Minimal:

```toml
[metrics.accuracy]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = ["predict"]
```

The metric is any callable with this contract:

```text
metric(y_true, prediction, **parameters) -> float
```

`import_path` names the callable by dotted path and must be importable in the
environment.

- `prediction_methods` is an ordered fallback list. The runner calls the first
  method that exists on the fitted pipeline (`predict`, `predict_proba`,
  `decision_function`, ...) and passes its output unchanged. The metric owns all
  shape handling: select the positive-class column for binary probabilities, or
  aggregate multi-output predictions. The runner does not adapt prediction shapes.
- `higher_is_better` sets the optimization direction when this metric is the
  experiment's tuning metric. It should also be correct for every metric used in
  model comparisons.
- `parameters` are fixed keyword arguments passed to the callable.

Metrics that need probabilities or scores usually configure a fallback:

```toml
[metrics.auroc]
import_path = "sklearn.metrics.roc_auc_score"
higher_is_better = true
prediction_methods = ["predict_proba", "decision_function"]

[metrics.auroc.parameters]
average = "macro"
multi_class = "ovr"
```

### Full options

- `display_name` and `description` are optional human-readable labels stored in the
  resolved configuration.
- The callable must return a finite scalar. The dynamic preflight calls every metric
  on inner-fold data (never outer test rows) and fails on an import error, a missing
  prediction method, a non-scalar result, or a non-finite value.
- If a standard scikit-learn metric does not match the estimator output, write a
  small wrapper and reference it by dotted path. `mlproject.evaluation.binary_auroc`
  and `mlproject.evaluation.auroc` are tested examples.

## Bringing them together in an experiment

The minimal example above already wires the blocks together: it defines a tuning
metric and budget, plus the outer and inner splitters.

With no selection table, the experiment uses every model, dataset, and metric in the
configuration root and runs every combination. To restrict it, add exactly one of
`only` or `exclude`; for example, in the fuller `config/main` root:

```toml
[experiments.main.only]
models = ["logreg"]
datasets = ["iris"]
metrics = ["accuracy", "auroc"]
```

An omitted dimension in `only` means all definitions; an omitted dimension in
`exclude` means exclude nothing. `only` and `exclude` cannot be combined. The tuning
metric must be among the effective metrics.

`kind = "nested_cross_validation"` runs, for each dataset, model, and outer fold:

1. tune the model on the inner folds using `tuning.metric`;
2. fit the selected configuration on the outer training rows;
3. evaluate every selected metric on the outer test rows.

Each outer fold gets its own tuning study. The result contains every fold; the CLI
prints the mean and sample standard deviation across outer folds, and MLflow records
the per-fold metrics and predictions. Preprocessing is fitted inside the training
folds only, and outer test rows are never used for tuning. Configuration loading
checks names and cross-references; the preflight additionally checks imports, split
geometry, pipelines, metrics, and a training-only smoke fit.

### Full options

- `kind` is currently `"nested_cross_validation"` (the default and only supported
  kind).
- `tuning.metric` and `tuning.storage` are required; `n_trials`, `sampler`,
  `pruner`, and `seed` default to 100, `"tpe"`, `"median"`, and 0.
- `cross_validation.outer` and `cross_validation.inner` accept any
  scikit-learn-compatible splitter import path and its constructor parameters. The
  planner validates that outer folds cover every row exactly once, that inner folds
  stay inside each outer training set, and that no fold overlaps its test rows.
  Splitters are called without a `groups` argument, so group-aware splitters are not
  supported yet.
- `display_name` and `description` are optional human-readable labels stored in the
  resolved configuration.
- `task_type` (`"classification"` or `"regression"`) is currently descriptive
  metadata; it does not change the runner. Choose the splitter explicitly.
- `environment_variables` is accepted and recorded with the resolved configuration,
  but the runner does not apply it yet. Set thread limits in the shell or CI.

## Configuration

Configurations in this repository live under `config/`. `config/main/`,
`config/minimal/`, and `config/benchmark/` are separate configuration roots. A root
may be a directory, which is searched recursively, or a single `.toml` file. Every
file below the selected root is deep-merged into one namespace. Filenames are
irrelevant; table headers define the schema. Duplicate keys across files are errors,
and unknown keys are rejected.

Select one coherent root at a time. Pointing the loader at `config/` itself would
merge every root below it; duplicate keys will normally reject that, but it is not a
supported configuration.

Load a root in Python:

```python
from mlproject.config import load_config

config = load_config("config/main")
dataset = config.datasets["iris"]
experiment = config.experiments["main"]
```

The merged configuration is validated into frozen dataclasses. Cross-references are
checked: model preprocessors and wrappers must exist, experiment selections must name
known models, datasets, and metrics, and the tuning metric must be selected.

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

## Running experiments

`scripts/run_experiment.py` loads one configuration root, prepares one experiment,
runs preflight, then runs nested CV and logs to MLflow:

```bash
uv run python scripts/run_experiment.py --config config/main --experiment main
```

Use `--preflight-only` to run the checks without the experiment. `--no-preflight`
limits the same command to static checks and can be combined with
`--preflight-only` for a fast configuration check. Set `MLFLOW_TRACKING_URI` or pass
`--tracking-uri` to choose the tracking store.

Development commands:

```bash
uv run pytest
uv run ruff format .
uv run ruff check .
```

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
[notebooks/minimal_example.ipynb](notebooks/minimal_example.ipynb). A plain
scikit-learn/Optuna version is in
[notebooks/minimal_sklearn_optuna.ipynb](notebooks/minimal_sklearn_optuna.ipynb).

## Tracking

MLflow is the source of truth for runs. Log the resolved config, metrics, figures,
tables, and dataset provenance explicitly:

```python
from mlproject.config import load_config
from mlproject.tracking import log_config, log_environment, start_run

config = load_config("config/main")

with start_run("my_experiment", run_name="baseline", tags={"kind": "model_comparison"}):
    log_environment()
    log_config(config)
```

The nested-CV runner creates one parent run and one nested run per model/dataset/outer
fold. It logs the resolved config, environment, dataset provenance, aggregate results
table, per-fold metrics, Optuna trials, and prediction arrays.

Inspect runs with the local MLflow UI:

```bash
uv run mlflow ui --backend-store-uri sqlite:///mlflow.db
```

## Tuning

The nested-CV runner already tunes every model on the inner folds. For custom
objectives, use Optuna `Study` objects through `mlproject.tuning`; do not write custom
search loops. Tune inside training data, use nested CV when estimating performance,
and evaluate the test set once. The helpers accept the study name and direction
explicitly.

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
