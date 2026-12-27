# Machine Learning Project Template

A research template for reproducible machine learning experiments, with focus on tabular data.

For the method workflow and record model, start with the
[documentation map](docs/README.md). This README is the quick start; the
[usage guides](docs/usage/README.md) cover detailed configuration and operation.
DSH users can also install the optional **Method workflows** page; see
[tools/dsh-workflow-tracker/README.md](tools/dsh-workflow-tracker/README.md) for
installation and configuration.
OpenCode users can load the corresponding plugin for OpenCode Web and Desktop;
see
[tools/opencode-workflow-tracker/README.md](tools/opencode-workflow-tracker/README.md).

## Motivation

The project aims to make models, datasets, and metrics pluggable without changing the experiment runner.

The main goal is to provide a simple way of adding models, datasets, and metrics to a project without requiring modifications of the experiment runner. You just define the objects you will use without needing to worry about the plumbing to make them work together.

The template is centered around these three reusable building blocks (datasets, models, and metrics), that are collected together in an experiment:

```mermaid
graph TD
    D["Datasets"] --> E["Experiment"]
    M["Models"] --> E
    R["Metrics"] --> E
```
> [!NOTE]
> Read the [Getting started](#getting-started) section first. The
> [usage guides](docs/usage/README.md) and [documentation map](docs/README.md)
> cover the details.

## Getting started

The basic workflow adds data files, registers components, and runs the experiment.

The basic workflow becomes:

1. Add the CSV files containing your datasets, and the python code for your models, and metrics.
2. Register the datasets, models, and metrics in a TOML configuration file.
3. Run the experiment runner. Plots, tables and scores are saved in results folders.

If models and metrics are taken from existing libraries, it becomes even simpler and no additional Python code is needed. You can just reference the import paths in the configuration file.

The runner will load your defined objects and execute a nested cross-validation protocol. It will tune hyperparameters within each outer fold using Optuna, optimizing for the best average scores across the inner folds. The best hyperparameters are then used to retrain the model on the outer training partition. Outer fold scores are averaged for the final analyses, so that the final reported scores always consider a single data point per model-dataset pair.

### Setup

Setup covers cloning, Python environment creation, and optional tracking configuration.

#### Cloning and branching

Clone this repository:

```bash
git clone <repository-url>
cd <repository-directory>
```

Create a branch to work on your changes:

```bash
git switch -c <your name or r/u number>
```

> [!NOTE]
> **Git conventions:** The main branch is protected. Work in your own branch,
> optionally creating further branches for specific changes.

#### Set up the Python environment

The recommended setup uses `uv` to install the versions locked in `uv.lock`.

The recommended setup uses `uv`, which installs the exact versions recorded in
`uv.lock`. Refer to the [uv documentation](https://docs.astral.sh/uv/getting-started/installation/)
for installation instructions. After installing `uv`, create the environment and
install the dependencies with:

```bash
uv sync
```

#### Tracking (optional)

Runs use a local MLflow SQLite store by default; the shared server setup is optional.

Runs log to a local MLflow SQLite store (`mlflow.db`) by default, so no tracking
setup is required. To use a shared MLflow server, copy `.env.example` to `.env`, set
`MLFLOW_TRACKING_URI` and any credentials your server requires, then run commands
with `uv run --env-file .env`. See [Tracking and MLflow](docs/usage/tracking.md) for
local and remote setups, CI, and hosted-server compatibility notes.

### Minimal working example

This minimal configuration defines one dataset, model, metric, and experiment.

A complete configuration with one dataset, one model, one metric, and one
experiment. The [configuration reference](docs/usage/configuration.md) explains
the configuration tables and every component option.

```toml
# Dataset: a CSV plus row identifiers and target columns.
[datasets.iris]
display_name = "Iris"                 # Optional human-readable label.
path_csv = "data/examples/iris.csv"   # Resolved from the repository root.
target_columns = ["species"]          # Predicted columns; never model inputs.
index_columns = ["row_id"]            # Unique row IDs; never model inputs.

# Model: estimator import path, plus optional parameters/preprocessors/wrappers.
[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"

# Metric: callable that scores predictions against the target.
[metrics.accuracy]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true               # Optimization direction for tuning.
prediction_methods = ["predict"]      # First available method supplies predictions.

# Experiment: selects models, datasets, and metrics and defines the protocol.
[experiments.minimal]
kind = "nested_cross_validation"      # Currently the only experiment kind.
task_type = "classification"          # Descriptive metadata.

# Optuna options for hyperparameter tuning.
[experiments.minimal.tuning]
metric = "accuracy"
n_trials = 3
sampler = "random"
pruner = "none"
seed = 0
storage = "sqlite:///runs/optuna/minimal.db"

# Outer split estimates performance of the tuning procedure.
[experiments.minimal.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 2, shuffle = true, random_state = 0 }

# Inner split tunes hyperparameters within each outer training partition.
[experiments.minimal.cross_validation.inner]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 2, shuffle = true, random_state = 0 }
```

### Running the minimal example

The minimal configuration and example data ship with the repository; the command runs the experiment.

This minimal configuration and example data are shipped with this repository at [config/minimal/config.toml](config/minimal/config.toml) and [data/examples/iris.csv](data/examples/iris.csv), respectively.

You can then use the command below to run the experiment:

```bash
uv sync
uv run python scripts/run_experiment.py --config config/minimal
```

### Quick prototyping

The quick prototype notebook runs a single-model nested-CV prototype for fast exploration.

[notebooks/quick_prototype.ipynb](notebooks/quick_prototype.ipynb) runs a single-model,
nested-CV prototype using the classification configuration. Use it to try a model or
parameter space quickly without running the full multi-model benchmark.

## Repository layout

The repository separates skills, configuration, source packages, scripts, notebooks, tests, docs, and tools.

- `.agents/skills/` — project skills loaded on demand.
- `config/` — one recursively merged configuration per root.
- `src/mlproject/` — the Python package.
- `scripts/` — thin CLI entry points.
- `notebooks/` — exploration only.
- `tests/` — unit and integration tests.
- `docs/` — method workflow, reference material, and usage guides.
- `tools/` — optional local tooling, including the DSH and OpenCode method
  workflow viewers.

See [Using the template](docs/usage/README.md#full-repository-layout) for the full
repository tree.

## Where to go next

These entry points lead to the usage guides and the method-workflow documentation.

- [Using the template](docs/usage/README.md) — detailed configuration, running
  experiments, tracking, tuning, and plotting.
- [Documentation map](docs/README.md) — the method workflow, record model, workflow
  guides, and exact references.
