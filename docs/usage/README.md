# Using the template

This directory contains the operating guides for the template. For the shortest
runnable path, start with the repository [README](../../README.md). For the method
workflow and research records, see the [documentation map](../README.md).

## Reading order

The numbered list gives a suggested reading order for the usage guides.

1. [Configuration](configuration.md) — TOML configuration model, component options,
   roots, and adding project-specific code.
2. [Running experiments](running.md) — runner flags, outputs, examples, and
   development commands.
3. [Tracking](tracking.md) — MLflow logging, local and shared tracking, CI, and
   hosted-server compatibility notes.
4. [Tuning and plotting](tuning-and-plotting.md) — custom tuning objectives and
   declarative figures and tables.
5. [Method-docs tooling](method-docs.md) — read, scaffold, version, edit, and
   validate the workflow records.

## Full repository layout

This tree shows the repository's main directories and their roles.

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
docs/                    # guides, reference, usage, method views, changes, experiments
  changes/<id>/versions.yaml  # formal change version snapshots (Git commit pins)
data/
  examples/              # small tracked datasets used by the examples
  raw/                   # gitignored original data
  processed/             # gitignored generated data
mlflow.db                # gitignored MLflow SQLite tracking store
mlruns/                  # gitignored MLflow artifacts
runs/                    # gitignored Optuna databases and scratch
reports/                 # curated manuscript figures and tables
tools/                   # optional local tooling, including the DSH viewer
```

## Related documentation

These links connect the usage guides to the repository and method workflow docs.

- [Repository quick start](../../README.md)
- [Documentation map](../README.md)
- [Method workflow guide](../guide/workflow.md)
- [DSH method workflow viewer](../../tools/dsh-workflow-tracker/README.md)
