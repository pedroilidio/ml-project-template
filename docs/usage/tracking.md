# Tracking and MLflow

[Back to using the template](README.md)

This page covers MLflow logging, the local UI, and the GitLab-hosted tracking
server. For the one-time token and `.env` setup, see
[Configuring MLflow server on GitLab](../../README.md#configuring-mlflow-server-on-gitlab).

## Logging runs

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

## GitLab-hosted MLflow

GitLab projects expose an MLflow-compatible tracking endpoint. The token needs the
`api` scope and at least the Developer role.

To use a one-off shell environment instead of the repository `.env` file, set:

```bash
export MLFLOW_TRACKING_URI="https://gitlab.kuleuven.be/api/v4/projects/<project_id>/ml/mlflow"
export MLFLOW_TRACKING_TOKEN="<access_token>"

uv run python scripts/run_experiment.py --config config/classification --experiment classification
```

For KU Leuven GitLab, use `https://gitlab.kuleuven.be`; for GitLab.com, use
`https://gitlab.com`; for another self-managed instance, use its URL.
`mlproject.tracking.start_run()` and the experiment runner both honor
`MLFLOW_TRACKING_URI`; do not hard-code a different tracking URI.

The recommended persistent setup is the repository `.env` file described in the
[GitLab setup](../../README.md#configuring-mlflow-server-on-gitlab).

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
