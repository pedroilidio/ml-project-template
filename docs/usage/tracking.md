# Tracking and MLflow

[Back to using the template](README.md)

MLflow is the source of truth for runs. This page covers logging, the default local
tracking store, shared tracking configuration, CI, and a compatibility note for
GitLab-hosted endpoints.

## Logging runs

Log the resolved config, metrics, figures, tables, and dataset provenance explicitly:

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

## Local store

By default, runs use the local MLflow SQLite store at `mlflow.db` when
`MLFLOW_TRACKING_URI` is unset. No additional tracking setup is required. Inspect
local runs with:

```bash
uv run mlflow ui --backend-store-uri sqlite:///mlflow.db
```

## Shared MLflow server

Shared tracking is configured through the MLflow URI and credentials expected by the server.

To log to a shared MLflow server, set `MLFLOW_TRACKING_URI` and the credentials the
server expects. MLflow reads credentials such as `MLFLOW_TRACKING_USERNAME` and
`MLFLOW_TRACKING_PASSWORD`, or a token variable such as `MLFLOW_TRACKING_TOKEN`,
depending on the server. The `--tracking-uri` option overrides the URI for a one-off
run.

Keep the values in a local `.env` file and load it explicitly:

```bash
cp .env.example .env
chmod 600 .env
uv run --env-file .env python scripts/run_experiment.py --config config/classification --experiment classification
```

`uv run` does not read `.env` automatically. Use `--env-file .env` (or set
`UV_ENV_FILE=.env` for the shell session where you run this project) rather than
exporting the variables each time. `.env` is gitignored; never put credentials in
TOML because the resolved configuration is logged to MLflow.

In CI, inject `MLFLOW_TRACKING_URI` and any credentials as secret environment
variables, then run the same command:

```bash
uv sync --frozen
uv run python scripts/run_experiment.py --config config/classification --experiment classification
```

## GitLab-hosted MLflow (optional)

Some hosted services expose an MLflow-compatible API. If you use GitLab's, set
`MLFLOW_TRACKING_URI` to the project endpoint and provide a token with the `api`
scope and at least the Developer role:

```bash
export MLFLOW_TRACKING_URI="https://gitlab.example.com/api/v4/projects/<project_id>/ml/mlflow"
export MLFLOW_TRACKING_TOKEN="<access_token>"
```

The runner detects endpoints whose path contains `/ml/mlflow` and adjusts uploads for
that API. GitLab's endpoint does not support `mlflow.log_input`; the runner records
dataset digest and split tags plus a `datasets.json` artifact instead. Per-fold trials
and prediction uploads are opt-in with `--upload-artifacts`; when enabled, predictions
are packaged as a single `predictions.zip` per fold because nested artifact directories
and `log_table` are not fully supported.

See [GitLab's MLflow client compatibility documentation](https://docs.gitlab.com/user/project/ml/experiment_tracking/mlflow_client/).
