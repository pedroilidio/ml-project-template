# Configuration reference

[Back to using the template](README.md)

The [repository README](../../README.md#minimal-working-example) contains a runnable
minimal example. This page explains the TOML configuration model, the component
options, and how configuration roots are merged.

## Basic configuration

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

The [minimal working example](../../README.md#minimal-working-example) shows these blocks together. The reference below describes each block in more detail.

## Detailed configuration

The configuration reference defines datasets, models, metrics, preprocessors, wrappers, and experiments.

### Defining a dataset

In the [minimal example](../../README.md#minimal-working-example), the dataset is defined as:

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


### Defining a model

In the [minimal example](../../README.md#minimal-working-example), the model was defined as:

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


#### Fixed and tuned parameters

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

### Preprocessing and wrappers

Preprocessors and wrappers compose with models through the same import-path and parameter interface.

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

#### Tuning preprocessor and wrapper parameters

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

### Defining a metric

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
### Defining an experiment

The [minimal example](../../README.md#minimal-working-example) already wires the blocks together: it defines a tuning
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

#### Full options

The list enumerates the current configuration options and their defaults.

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

## Configuration roots

Configuration roots are separately merged TOML trees selected by the runner.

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

## Adding project-specific code

These instructions explain where to place project-specific models, preprocessors, and wrappers.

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

For runner flags, outputs, and examples, see [Running experiments](running.md).
