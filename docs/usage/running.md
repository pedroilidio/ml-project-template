# Running experiments

[Back to using the template](README.md)

This page covers the experiment runner, bundled examples, and development commands.
Configure experiments first with the [configuration reference](configuration.md);
tracking is described in [Tracking](tracking.md).

`scripts/run_experiment.py` loads one configuration root, prepares one experiment,
runs preflight, then runs nested CV and logs to MLflow:

```bash
uv run python scripts/run_experiment.py --config config/classification --experiment classification
```

Use `--preflight-only` to run the checks without the experiment. `--no-preflight`
limits the same command to static checks and can be combined with
`--preflight-only` for a fast configuration check. Commands use the local MLflow
store by default; to log to a shared server, pass `--env-file .env` (see
[Tracking](tracking.md)). `--tracking-uri` overrides the URI for a one-off run.
Per-fold trials and prediction artifacts are not uploaded unless `--upload-artifacts`
is passed.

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

## TabPFN example

The TabPFN example is optional and requires installing TabPFN in the active environment.

`config/tabpfn/` is a minimal TabPFN classifier configuration on the tracked Iris
example, using a CPU backend. TabPFN is intentionally not a project dependency;
install it in the active environment first:

```bash
uv pip install tabpfn
uv run python scripts/run_experiment.py --config config/tabpfn --preflight-only
uv run python scripts/run_experiment.py --config config/tabpfn
```

The first TabPFN run may download pretrained model weights. Remove this root or leave
it unused if you do not use TabPFN.

## Benchmark and critical-difference example

`config/benchmark/` compares five scikit-learn classifiers over ten small OpenML
datasets with twelve metrics. Download the datasets to `data/raw/benchmark/` and run
the complete example:

```bash
uv run --extra examples python scripts/examples/download_benchmark_data.py
uv run python scripts/examples/run_model_comparison.py
```

The comparison script runs nested CV, creates MLflow runs, computes the Friedman and
Nemenyi tests with `scikit-posthocs`, and writes the critical-difference diagram and
summary tables to `reports/benchmark/`. See the
[benchmark example](../examples/benchmark.md) for the result and interpretation.
For a minimal single-model walkthrough, see the
[quick prototype notebook](../../notebooks/quick_prototype.ipynb).

## Development commands

These commands run the tests, lint, and type checks. Ruff and ty print concise
diagnostics by default; pass `--output-format full` when you need more context.

```bash
uv run ruff check .
uv run ty check src scripts
uv run pytest -q
```

During iteration, run a focused test path (for example
`uv run pytest -q tests/test_config.py`) or rerun failures with `--lf`; use `-x`
to stop at the first failure. Run the full unit suite before committing.

Formatting is recommended but not required:

```bash
uv run ruff format .
```

`uv run pytest -q` runs the fast unit suite. The MLflow integration tests live under
`tests/integration/` and are excluded from the default run; run them with:

```bash
uv run pytest tests/integration -q
```

If you changed documentation records or the method-docs tooling, run:

```bash
uv run python .agents/skills/method-docs/scripts/validate_docs.py docs --repo-root .
uv run python .agents/skills/method-docs/scripts/generate_indexes.py --check
uv run python .agents/skills/method-docs/scripts/generate_reference.py --check
```
