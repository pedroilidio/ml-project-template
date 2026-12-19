# Machine Learning Project Template

A research template for reproducible machine learning experiments, with focus on tabular data.

For the method workflow and record model, start with the
[documentation map](docs/README.md). This README covers installation,
configuration, and the experiment runner.
DSH users can also install the optional read-only **Method workflows** page; see
[tools/dsh-workflow-tracker/README.md](tools/dsh-workflow-tracker/README.md) for
installation and configuration.

## Motivation

The main goal is to provide a simple way of adding models, datasets, and metrics to a project without requiring modifications of the experiment runner. You just define the objects you will use without needing to worry about the plumbing to make them work together.

The template is centered around these three reusable building blocks (datasets, models, and metrics), that are collected together in an experiment:

```mermaid
graph TD
    D["Datasets"] --> E["Experiment"]
    M["Models"] --> E
    R["Metrics"] --> E
```
> [!NOTE]
> Please make sure to read at least the [Getting started](#getting-started) section until
> [Detailed instructions](#detailed-instructions). The detailed instructions are
> optional reference material, if you'd like more information.

## Getting started
The basic workflow becomes:

1. Add the CSV files containing your datasets, and the python code for your models, and metrics.
2. Register the datasets, models, and metrics in a TOML configuration file.
3. Run the experiment runner. Plots, tables and scores are saved in results folders.

If models and metrics are taken from existing libraries, it becomes even simpler and no additional Python code is needed. You can just reference the import paths in the configuration file.

The runner will load your defined objects and execute a nested cross-validation protocol. It will tune hyperparameters within each outer fold using Optuna, optimizing for the best average scores across the inner folds. The best hyperparameters are then used to retrain the model on the outer training partition. Outer fold scores are averaged for the final analyses, so that the final reported scores always consider a single data point per model-dataset pair.

### Setup

#### Cloning and branching

Clone this repository:

```bash
git clone git@gitlab.kuleuven.be:kor-itec/ml/tfm-master-thesis.git
cd tfm-master-thesis
```

Create a branch to work on your changes:

```bash
git switch -c <your name or r/u number>
```

> [!NOTE]
> **Git conventions:** The main branch is protected and requires merge requests.
> Pleae work in your own branch, optionally creating further branches for specific changes.


#### Configuring MLflow server on GitLab

We recommend using the GitLab-hosted MLflow server for tracking experiments. This way all results are stored in a central location, avoiding the trouble of merging multiple databases (e.g. if running some jobs on the server and others in your local machine). It also makes results already available to all team members.

To set up the tracking server, you need to:

1. Create an access token with the `api` scope (in your [User Settings](https://gitlab.kuleuven.be/-/user_settings/personal_access_tokens)).
2. Copy the environment template and restrict its permissions:
   ```bash
   cp .env.example .env
   chmod 600 .env
   ```

3. Set the token in `.env` (the project ID is `39363` for this repository):
   ```text
   MLFLOW_TRACKING_URI=https://gitlab.kuleuven.be/api/v4/projects/39363/ml/mlflow
   MLFLOW_TRACKING_TOKEN=<access_token>
   ```

4. Later, make sure to include the environment file in your `uv` commands:
   ```bash
   uv run --env-file .env python scripts/run_experiment.py --config config/classification
   ```

#### Set up the Python environment

The recommended setup uses `uv`, which installs the exact versions recorded in
`uv.lock`. Refer to the [uv documentation](https://docs.astral.sh/uv/getting-started/installation/)
for installation instructions. After installing `uv`, create the environment and
install the dependencies with:

```bash
uv sync
```

### Basic configuration

We use [TOML](https://toml.io) for configuration files.

> [!NOTE]
> **Why TOML?** TOML is a simple, human-readable format that avoids many of the [pitfalls of YAML](https://ruuda.nl/2023/the-yaml-document-from-hell). Python has been progressively adopting TOML for configuration, e.g., it is now the default format for `pyproject.toml` and `uv.lock`.

In TOML, key-value pairs are separated by an equals sign (`=`) and nested dictionaries can be defined with dotted names. For example, the following TOML snippet is parsed into a Python dictionary as shown:

```toml
[main_dict]
"key_of_main_dict" = "example_value"
"second_key" = 3.14

[main_dict.first_dict]
example_key = "example_value"
another_key = 42
[main_dict.second_dict]
example_key = "example_value"
another_key = 1972
```

```python
{
    "main_dict": {
        "key_of_main_dict": "example_value",
        "second_key": 3.14,
        "first_dict": {
            "example_key": "example_value",
            "another_key": 42,
        },
        "second_dict": {
            "example_key": "example_value",
            "another_key": 1972,
        },
    }
}
```

Check the [TOML documentation](https://toml.io) for more information.

In this project, we register the reusable blocks under three main tables: `datasets`, `models`, and `metrics`. So registering a new dataset, model, or metric consists of adding a new table under the corresponding section:

- **Dataset** (`[datasets.<name>]`): points to a CSV file plus the columns that identify
rows and hold the target.
- **Model** (`[models.<name>]`): holds an estimator import path, optional preprocessing,
and the hyperparameters to fix or tune.
- **Metric** (`[metrics.<name>]`): points to a Python function that scores predictions
against the target values.

Each block is defined once and referenced by name. An
**experiment** (`[experiments.<name>]`) brings them together and defines further options for the protocol.

We now describe each block in more detail, starting with a minimal working example.

### Minimal working example

A complete configuration with one dataset, one model, one metric, and one
experiment.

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

This minimal configuration and example data are shipped with this repository at [config/minimal/config.toml](config/minimal/config.toml) and [data/examples/iris.csv](data/examples/iris.csv), respectively.

You can then use the command below to run the experiment:

```bash
uv sync
uv run --env-file .env python scripts/run_experiment.py --config config/minimal
```

### Quick prototyping

[notebooks/quick_prototype.ipynb](notebooks/quick_prototype.ipynb) runs a single-model,
nested-CV prototype using the classification configuration. Use it to try a model or
parameter space quickly without running the full multi-model benchmark.

## Detailed instructions

### Full repository layout

```text
.agents/skills/          # project skills loaded on demand
config/<root>/           # one recursively merged configuration per root
src/mlproject/           # single namespace package
  config/                # typed configuration specs and loader
    specs/               # grouped configuration specs
  pipeline/              # component plan and sklearn pipeline builder
  models/                # project-specific model implementations
  preprocessors/         # project-specific transformers
  wrappers/              # project-specific meta-estimators
  tracking/              # MLflow tracking and run metadata
  data/                  # dataset loading, row identity, split planning
  evaluation/            # metric evaluation and aggregation
  plotting/              # FigureSpec/TableSpec base, styles, figures
  tuning/                # Optuna sampling, study helpers, and plots
  experiments/           # nested-CV preflight, runner, and orchestration
tests/                   # fast unit tests
  integration/           # MLflow integration tests, excluded by default
scripts/                 # thin CLI entry points
notebooks/               # exploration only
docs/                    # guide, reference, method views, revisions, experiments
data/
  examples/              # small tracked datasets used by the examples
  raw/                   # gitignored original data
  processed/             # gitignored generated data
mlflow.db                # gitignored MLflow SQLite tracking store
mlruns/                  # gitignored MLflow artifacts
runs/                    # gitignored Optuna databases and scratch
reports/                 # curated manuscript figures and tables
```

### Detailed configuration

#### Defining a dataset

In the minimal example above, the dataset is defined as:

```toml
[datasets.iris]
path_csv = "data/examples/iris.csv"
target_columns = ["species"]
index_columns = ["row_id"]
```

The following fields are required:

- `path_csv`: path for a CSV file, resolved from the repository root (the CLI's `--root`,
  default `.`). The first row of the CSV must contain the column names. At least one of the columns must consist of row identifiers used as index.
- `target_columns`: list of column names. Indicates values that the models will try to predict (the objectives of supervised learning). They will therefore *not* be used as input features to the models.
- `index_columns`: list of column names. These columns are used to identify rows, therefore also *not* input features. They must be unique across the dataset (i.e., no two rows can have the same values in all index columns).

Additionally, the following fields can be optionally specified:

- `display_name`: A human-readable name for the dataset, to be used in plots and tables. If not set, the dataset name is used.
- `description`: A human-readable description of the dataset.


#### Defining a model

In the minimal example, the model was defined as:

```toml
[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"
```

Only one field is strictly required: `import_path`. It is a dotted path to an importable estimator class. The estimator must implement the scikit-learn estimator interface, i.e., it must have a `fit(X, y)` method and a `predict(X)` method.

The following fields can be optionally specified:

- `display_name`: A human-readable name to be used in plots and tables.
- `description`: A human-readable description.
- `style = { color = "C0", marker = "o", linestyle = "-" }`: optional options to style the model in plots.
- `preprocessors` and `wrappers`: lists of names of preprocessors and wrappers to apply to the estimator. Refer to section [Preprocessing and wrappers](#preprocessing-and-wrappers) for details.
- `parameters`: optional dictionary of parameters to set in the estimator's constructor or to tune with Optuna. Refer to section [Fixed and tuned parameters](#fixed-and-tuned-parameters) for details.


##### Fixed and tuned parameters

Consider the following additional options in the configuration snippet:
```toml
[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"

[models.logreg.parameters.max_iter]
default = 1000

[models.logreg.parameters.alpha]
default = 1.0
distribution = "float"
low = 1e-4
high = 1e2
log = true
```
For clarity, notice that the model's entry in the TOML configuration will be parsed into the following Python dictionary:

```python
"logreg": {
    "import_path": "sklearn.linear_model.LogisticRegression",
    "parameters": {
        "max_iter": {"default": 1000},
        "C": {
            "default": 1.0,
            "distribution": "float",
            "low": 1e-4,
            "high": 1e2,
            "log": True,
        },
    },
}
```
For parameter `max_iter`, a single fixed value is specified to override the default in the estimator's constructor. Tuning is disabled for parameters with only a `default` value like `max_iter`.

For the `alpha` parameter, besides the required `default` value, we also specify instructions for Optuna to tune it.  In this case, `alpha` is sampled from the range [1e-4, 1e2] on a log scale. The `default` value is still used if tuning is disabled. The available options are summarized in the table below:

| `distribution` | Required fields | Optional fields |
| --- | --- | --- |
| `"float"` | `low`, `high` | `step` (positive), `log` (requires `low > 0`) |
| `"int"` | `low`, `high` (integral) | `step` (default 1, integral), `log` (requires `low >= 1`) |
| `"categorical"` | `choices` (non-empty) | - |

#### Preprocessing and wrappers

In addition to the class specified in a model definition, we provide a shortcut for composing `scikit-learn` transformers (here called "preprocessors") and meta-estimators (here called "wrappers") into pipelines.

Preprocessors and wrappers use the same `import_path` and `parameters` structure as models, but they live in their own sections of the configuration file: `[preprocessors]` and `[wrappers]`. Each model can then specify a list of preprocessor names and/or a list of wrapper names to apply to the estimator it loaded. Unlike models, preprocessors and wrappers do not have model-only fields such as `style`.

Preprocessors must implement the scikit-learn transformer interface, i.e., they must have a `fit(X, y)` method and a `transform(X)` method. They are appended as steps in a `sklearn.pipeline.Pipeline` object, in the specified order, with the last step being the main model. For example, the following configuration snippet is equivalent to the following Python code:

```toml
[preprocessors.mean_imputer]
import_path = "sklearn.impute.SimpleImputer"

[preprocessors.mean_imputer.parameters.strategy]
default = "mean"

[preprocessors.standard_scaler]
import_path = "sklearn.preprocessing.StandardScaler"

[preprocessors.standard_scaler.parameters.with_mean]
default = true

[preprocessors.standard_scaler.parameters.with_std]
default = true

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"
preprocessors = ["mean_imputer", "standard_scaler"]
```

```python
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression

model = Pipeline(
    steps=[
        ("mean_imputer", SimpleImputer(strategy="mean")),
        ("standard_scaler", StandardScaler(with_mean=True, with_std=True)),
        ("logreg", LogisticRegression()),
    ]
)
```
Wrappers receive the wrapped object through the constructor argument named by `estimator_argument` (default `"estimator"`), and must implement the same interface as the wrapped object (i.e., they must have a `fit(X, y)` method and a `predict(X)` or `transform(X)` method).

For example, see how the following configuration is parsed:

```toml
[wrappers.one_vs_rest]
import_path = "sklearn.multiclass.OneVsRestClassifier"
estimator_argument = "estimator"

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"
wrappers = ["one_vs_rest"]
```

```python
from sklearn.multiclass import OneVsRestClassifier
from sklearn.linear_model import LogisticRegression

model = OneVsRestClassifier(estimator=LogisticRegression())
```

The main advantage of this approach is that it allows you to define reusable preprocessors and wrappers, and compose them with different models without having to write additional Python code for each combination.

Preprocessors and wrappers are themselves composable: both accept `preprocessors`
and `wrappers` lists, so a definition can pull in other definitions. The builder
applies one rule to every definition:

1. construct the base object from `import_path` and its parameters;
2. apply its `wrappers` in order around that object;
3. put its `preprocessors` in order before the result.

For a model, this is `preprocessors -> wrappers -> estimator`. For a wrapper,
preprocessors listed on that wrapper therefore run before the wrapper; they are not
inserted inside the wrapped estimator. Definitions are resolved recursively, and
unknown references and cycles are rejected when the configuration is loaded.

For example:

```toml
[preprocessors.mean_imputer]
import_path = "sklearn.impute.SimpleImputer"

[preprocessors.mean_imputer.parameters.strategy]
default = "mean"

[preprocessors.standard_scaler]
import_path = "sklearn.preprocessing.StandardScaler"
preprocessors = ["mean_imputer"]

[preprocessors.standard_scaler.parameters.with_mean]
default = true

[preprocessors.standard_scaler.parameters.with_std]
default = true

[wrappers.one_vs_rest]
import_path = "sklearn.multiclass.OneVsRestClassifier"
estimator_argument = "estimator"
preprocessors = ["standard_scaler"]

[models.logreg]
import_path = "sklearn.linear_model.LogisticRegression"
wrappers = ["one_vs_rest"]
```

The model above is equivalent to:

```python
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

model = Pipeline(
    steps=[
        ("mean_imputer", SimpleImputer(strategy="mean")),
        ("standard_scaler", StandardScaler(with_mean=True, with_std=True)),
        ("one_vs_rest", OneVsRestClassifier(estimator=LogisticRegression())),
    ]
)
```

##### Tuning preprocessor and wrapper parameters

Every parameter in a `parameters` table is a specification with a required
`default`. Add `distribution` (and its fields) to tune it with Optuna:

```toml
[preprocessors.standard_scaler.parameters.with_mean]
default = true
distribution = "categorical"
choices = [true, false]

[wrappers.one_vs_rest.parameters.n_jobs]
default = 1
distribution = "int"
low = 1
high = 4
step = 1
```

The same rule applies to models, preprocessors, and wrappers: `parameters` maps
constructor argument names to parameter specifications, each with a required
`default` and an optional `distribution`. Raw values are not accepted.

The final Optuna name is the component path joined with `__`: for a model
preprocessor, `standard_scaler__with_mean`; for a preprocessor nested inside a
wrapper, `one_vs_rest__standard_scaler__with_mean`. The pipeline plan uses the same
mapping for sampling and construction, so the names always agree.

Tuning is configured once per experiment: the metric, trial budget, sampler,
pruner, seed, and storage are shared by every selected model. Models define their
own parameter search spaces, but there are no model-level tuning overrides.

#### Defining a metric

Minimal:

```toml
[metrics.accuracy]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = ["predict"]
```

A metric is any callable with this contract:

```text
metric(y_true, y_pred, **parameters) -> float
```

In the configuration, the following fields are required:

- `import_path` is the dotted path to import the callable from the environment.
- `prediction_methods` is an ordered fallback list. The runner calls the first
  method that exists on the fitted model (`predict`, `predict_proba`,
  `decision_function`, ...) and passes its output (unchanged) to the metric function.
- `higher_is_better` sets the optimization direction for tuning and processing of the results.

Further options are:

- `display_name`: A human-readable name to be used in plots and tables.
- `description`: A human-readable description.
- `parameters` are fixed keyword arguments passed to the callable besides `y_true` and `y_pred`.

Below is an example of AUROC with additional parameters to handle multiclass classification. The `average` and `multi_class` arguments are passed to the metric function, while the runner will call `predict_proba` or `decision_function` on the fitted model to get the predictions.

```toml
[metrics.auroc]
import_path = "sklearn.metrics.roc_auc_score"
display_name = "AUROC"
higher_is_better = true
prediction_methods = ["predict_proba", "decision_function"]

[metrics.auroc.parameters]
average = "macro"
multi_class = "ovr"
```
#### Defining an experiment

The minimal example above already wires the blocks together: it defines a tuning
metric and budget, plus the outer and inner splitters.

With no selection table, the experiment uses every model, dataset, and metric in the
configuration root and runs every combination. To restrict it, add exactly one of
`only` or `exclude`; for example, in the fuller `config/classification` root:

```toml
[experiments.classification.only]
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

##### Full options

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

### Configuration roots

Configurations in this repository live under `config/`. `config/classification/`, `config/minimal/`, `config/benchmark/`, and
`config/tabpfn/` are separate configuration roots. A root may be a directory, which is searched recursively, or a
single `.toml` file. Every file below the selected root is deep-merged into one
namespace. Filenames are irrelevant; table headers define the schema. Duplicate keys
across files are errors, and unknown keys are rejected.

Select one coherent root at a time. Pointing the loader at `config/` itself would
merge every root below it; duplicate keys will normally reject that, but it is not a
supported configuration.

Load a root in Python:

```python
from mlproject.config import load_config

config = load_config("config/classification")
dataset = config.datasets["iris"]
experiment = config.experiments["classification"]
```

The merged configuration is validated into frozen dataclasses. Cross-references are
checked: model preprocessors and wrappers must exist, experiment selections must name
known models, datasets, and metrics, and the tuning metric must be selected.

### Adding project-specific code

- Put model classes in `src/mlproject/models/`, transform them with
  `import_path = "mlproject.models.my_model.MyModel"`.
- Put preprocessors in `src/mlproject/preprocessors/` and wrappers in
  `src/mlproject/wrappers/`; use their dotted paths in `[preprocessors.*]` and
  `[wrappers.*]`.
- Third-party estimators need no local module; reference the library path directly.
- Put custom metrics beside `src/mlproject/evaluation/metrics.py`.
- Keep small reproducible CSVs in `data/examples/`, source data in `data/raw/`, and
  generated data in `data/processed/`. Configuration paths are resolved from the
  repository root.
- Do not put implementations in `config/`, `scripts/`, or `notebooks/`. Tests belong
  under `tests/`, mirroring the package that owns the code.

### Running experiments

`scripts/run_experiment.py` loads one configuration root, prepares one experiment,
runs preflight, then runs nested CV and logs to MLflow:

```bash
uv run --env-file .env python scripts/run_experiment.py --config config/classification --experiment classification
```

Use `--preflight-only` to run the checks without the experiment. `--no-preflight`
limits the same command to static checks and can be combined with
`--preflight-only` for a fast configuration check. `--env-file .env` points the
runner at the GitLab server; `--tracking-uri` overrides the URI for a one-off run.
Per-fold trials and prediction artifacts are not uploaded unless
`--upload-artifacts` is passed.

After a successful run, the runner writes result files to
`reports/<experiment>/` by default:

- `manifest.json` — MLflow run ID, config hash, UTC timestamp, and written files;
- `results.csv` — mean and standard deviation per model/dataset/metric;
- `folds.csv` — per-fold scores, selected parameters, and inner-fold values;
- `critical_difference.{pdf,png,...}` — Friedman/Nemenyi diagram for the tuning
  metric;
- `average_ranks.csv`, `nemenyi_pvalues.csv`, and `friedman_test.txt` when a
  comparison is produced.

The output directory is stable across runs; use the manifest to identify the
source run. The critical-difference output requires at least three models and two
datasets. Use `--output-dir PATH` to override the destination.

Interrupted runs resume automatically from per-fold checkpoints under
`runs/checkpoints/`. A second process for the same experiment/config waits for the
run lock; `--no-wait` makes it fail instead. Use `--no-resume` to ignore an existing
checkpoint and start a fresh run; a checkpoint from an already-finished run also
requires `--no-resume` to run again. `--checkpoint-dir` overrides the checkpoint
location. Use `--jobs N` to run independent folds in worker processes; the default is
one. The parent MLflow run records the command and the full inner-CV trial and
selected-parameter tables.

Development commands:

```bash
uv run pytest
uv run ruff check .
```

Formatting is recommended but not required:

```bash
uv run ruff format .
```

`uv run pytest` runs the fast unit suite. The MLflow integration tests live under
`tests/integration/` and are excluded from the default run; run them with:

```bash
uv run pytest tests/integration
```

#### TabPFN example

`config/tabpfn/` is a minimal TabPFN classifier configuration on the tracked Iris
example, using a CPU backend. TabPFN is intentionally not a project dependency;
install it in the active environment first:

```bash
uv pip install tabpfn
uv run --env-file .env python scripts/run_experiment.py --config config/tabpfn --preflight-only
uv run --env-file .env python scripts/run_experiment.py --config config/tabpfn
```

The first TabPFN run may download pretrained model weights. Remove this root or leave
it unused if you do not use TabPFN.

#### Benchmark and critical-difference example

`config/benchmark/` compares five scikit-learn classifiers over ten small OpenML
datasets with twelve metrics. Download the datasets to `data/raw/benchmark/` and run
the complete example:

```bash
uv run --extra examples python scripts/examples/download_benchmark_data.py
uv run --env-file .env python scripts/examples/run_model_comparison.py
```

The comparison script runs nested CV, creates MLflow runs, computes the Friedman and
Nemenyi tests with `scikit-posthocs`, and writes the critical-difference diagram and
summary tables to `reports/benchmark/`. See
[docs/examples/benchmark.md](docs/examples/benchmark.md) for the result and
interpretation. For a minimal single-model walkthrough, see
[notebooks/quick_prototype.ipynb](notebooks/quick_prototype.ipynb).

### Tracking

MLflow is the source of truth for runs. Log the resolved config, metrics, figures,
tables, and dataset provenance explicitly:

```python
from mlproject.config import load_config
from mlproject.tracking import log_config, log_environment, start_run

config = load_config("config/classification")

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

#### GitLab-hosted MLflow

GitLab projects expose an MLflow-compatible tracking endpoint. Set the numeric
project ID and an access token with the `api` scope and at least the Developer role:

```bash
export MLFLOW_TRACKING_URI="https://gitlab.kuleuven.be/api/v4/projects/<project_id>/ml/mlflow"
export MLFLOW_TRACKING_TOKEN="<access_token>"

uv run python scripts/run_experiment.py --config config/classification --experiment classification
```

For KU Leuven GitLab, use `https://gitlab.kuleuven.be`; for GitLab.com, use
`https://gitlab.com`; for another self-managed instance, use its URL.
`mlproject.tracking.start_run()` and the experiment runner both honor
`MLFLOW_TRACKING_URI`; do not hard-code a different tracking URI.

To keep the values in a local file, copy [.env.example](.env.example) and fill it in:

```bash
cp .env.example .env
chmod 600 .env
```

Then load it explicitly when running commands:

```bash
uv run --env-file .env python scripts/run_experiment.py --config config/classification --experiment classification
```

`uv run` does not read `.env` automatically. Use `--env-file .env` (or set
`UV_ENV_FILE=.env` for the shell session where you run this project) rather than
exporting the variables each time. `.env` is gitignored; never put the token in TOML
because the resolved configuration is logged to MLflow.

In GitLab CI, store `MLFLOW_TRACKING_TOKEN` as a masked CI/CD variable and set the
tracking URI in the job:

```yaml
experiment:
  image: python:3.15
  variables:
    MLFLOW_TRACKING_URI: "https://gitlab.kuleuven.be/api/v4/projects/<project_id>/ml/mlflow"
  script:
    - pip install uv
    - uv sync --frozen
    - uv run python scripts/run_experiment.py --config config/classification --experiment classification
```

See [GitLab's MLflow client compatibility documentation](https://docs.gitlab.com/user/project/ml/experiment_tracking/mlflow_client/).

GitLab's endpoint does not support `mlflow.log_input`; the runner records dataset
digest and split tags plus a `datasets.json` artifact instead. Per-fold trials and
prediction uploads are opt-in with `--upload-artifacts`; when enabled on GitLab,
predictions are packaged as a single `predictions.zip` per fold because nested
artifact directories and `log_table` are not fully supported.

### Tuning

The nested-CV runner already tunes every model on the inner folds. For custom
objectives, use Optuna `Study` objects through `mlproject.tuning`; do not write custom
search loops. Tune inside training data, use nested CV when estimating performance,
and evaluate the test set once. The helpers accept the study name and direction
explicitly.

```python
import optuna
from mlproject.config import load_config
from mlproject.tuning import run_study

config = load_config("config/classification")
spec = config.experiments["classification"].tuning


def objective(trial: optuna.Trial) -> float:
    c = trial.suggest_float("C", 1e-4, 1e2, log=True)
    return train_and_validate(c)


result = run_study(spec, objective, study_name="example", direction="maximize")
```

### Plotting

Figures and tables are declarative frozen dataclasses. The base helpers handle facet
iteration, stable filenames, and saving. Keep rendering separate from MLflow logging.

```python
from mlproject.plotting import HistogramFigure, iter_subsets, save_figure

spec = HistogramFigure(column="score", facet_by=("metric",))
for subset, info in iter_subsets(results, spec.facet_by):
    figure = spec.render(subset, info)
    save_figure(figure, spec, info, "reports/figures")
```

### Documentation

Start with the [documentation map](docs/README.md). It separates the understanding
path from the evidence:

- [How a method change moves](docs/guide/workflow.md) and
  [Reviews and gates](docs/guide/reviews.md) explain the workflow; the
  [worked example](docs/guide/worked-example.md) shows it on one change.
- [Records and data model](docs/reference/records.md) and
  [Skills and ownership](docs/reference/skills.md) describe the artifacts.
- [Record field reference](docs/reference/record-fields.md) is generated from the
  Pydantic models; [record-schema.json](docs/reference/record-schema.json) is the
  machine-readable form.
- [Glossary and statuses](docs/reference/glossary.md) define the terms and
  lifecycle rules; [status-values.md](docs/reference/status-values.md) lists the
  exact constants.
- [Project context](docs/project_context.md), the
  [method index](docs/methods/README.md), [revision index](docs/revisions/README.md),
  and [experiment index](docs/experiments/README.md) are the evidence.
- The workflow skills in `.agents/skills/` define the procedures, and the
  `method-docs` skill owns the exact contract and templates.
