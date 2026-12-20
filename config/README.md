# Configuration roots

Runs log to the local MLflow SQLite store by default. To log to a shared MLflow
server, copy `.env.example` to `.env`, set `MLFLOW_TRACKING_URI` and any required
credentials, and run commands with `uv run --env-file .env`. See
[Tracking and MLflow](../docs/usage/tracking.md) for details.

Select one configuration root at a time:

```bash
uv run python -c 'from mlproject.config import load_config; print(load_config("config/classification"))'
uv run python -c 'from mlproject.config import load_config; print(load_config("config/minimal"))'
```

- `config/classification/` is the full example.
- `config/minimal/` is a single-file smoke configuration.
- `config/benchmark/` is the multi-dataset benchmark example.
- `config/tabpfn/` is a TabPFN example; install `tabpfn` separately before running it.

Files are discovered recursively, so a root can later be organized into
`models/*.toml`, `metrics/*.toml`, or other subdirectories without changing the
loader.

Successful runs write `manifest.json`, `results.csv`, `folds.csv`, and (for at
least three models and two datasets) critical-difference outputs to
`reports/<experiment>/` by default; pass `--output-dir` to change the destination.
The path is stable across runs; the manifest records the source MLflow run ID.

Each selected root is one coherent configuration. Do not point the loader at
`config/` itself: that would merge every root below it. Duplicate keys across files
are reported as errors; selecting a parent with disjoint roots is user error.
