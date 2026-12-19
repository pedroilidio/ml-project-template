---
name: repo-configuration
description: Use when editing repository structure or TOML configuration, including package layout, configuration roots, merge rules, schema validation, path resolution, and experiment selection.
---

# Repository layout and configuration

Load this skill when editing repository structure or TOML configuration.

## Repository layout: single `uv` package

Organize the project as one installable `mlproject` namespace package with internal
subpackages. The subpackages provide readable responsibilities without repeating a
project prefix in every import.

```text
.
├── AGENTS.md
├── README.md
├── pyproject.toml          # project dependencies, tooling, dev deps
├── uv.lock                 # committed
├── .agents/skills/         # project skills loaded on demand
├── config/<root>/          # one recursively merged configuration per root
├── src/
│   └── mlproject/
│       ├── config/         # typed specs and loader
│       │   └── specs/      # grouped configuration specs
│       ├── pipeline/       # component plan and sklearn pipeline construction
│       ├── models/         # project-specific model implementations
│       ├── preprocessors/  # project-specific transformers
│       ├── wrappers/       # project-specific meta-estimators
│       ├── tracking/       # MLflow tracking and run metadata
│       ├── data/           # dataset loading, row identity, split planning
│       ├── evaluation/     # metric evaluation and aggregation
│       ├── plotting/       # FigureSpec/TableSpec base, styles, reusable figures
│       ├── tuning/         # Optuna sampling, study helpers, and plots
│       └── experiments/    # preflight, nested-CV orchestration, runners
├── tests/                  # mirrors src/ layout
├── scripts/                # thin CLI entry points
├── notebooks/              # exploration only
├── docs/
│   ├── project_context.md
│   ├── bibliography.bib
│   ├── methods/            # current method views
│   ├── revisions/          # revision records and reports
│   ├── experiments/        # formal experiment records
│   └── examples/           # illustrative notes, not formal records
├── data/
│   ├── examples/           # tracked example datasets
│   ├── raw/                # gitignored original data
│   └── processed/          # gitignored generated data
├── mlflow.db               # gitignored: MLflow SQLite tracking store
├── mlruns/                 # gitignored: MLflow artifacts
├── runs/                   # gitignored: Optuna databases and scratch outputs
└── reports/                # curated manuscript figures and tables
```

- The root `pyproject.toml` declares the package, its dependencies, development
  dependencies, and tool configuration.
- One `uv.lock` at the root. Commit it.
- Keep the internal dependency direction acyclic: `config` first, then `pipeline`,
  `tracking`, `data`, and the model/preprocessor/wrapper implementations, then
  `evaluation`, then `tuning` and `experiments`.
- Do not import experiment orchestration from reusable subpackages.
- `scripts/` contains thin entry points only. Logic belongs in packages so it can be
  imported and tested.
- `tests/` mirrors the `src/` package structure. If a package becomes large enough to
  justify local tests, ensure the root `pytest` command still collects them.
- `reports/` contains curated outputs for the manuscript. Keep filenames stable and
  record the source MLflow run IDs in a report manifest.

## Configuration

- Keep configuration files under the `config` folder.
- Use the standard-library `tomllib` for parsing (Python 3.11+) and Pydantic
  dataclasses for validation. Do not hand-roll nested type checks.
- Configuration files must be `.toml` files. The loader accepts one configuration
  root, either a single `.toml` file or a directory searched recursively, and
  deep-merges every file below it into one namespace. `config/classification` is the default
  root. Each selected root is one coherent configuration; do not point the loader at
  a parent such as `config/` that contains several complete roots.
- Therefore use TOML headers to specify functionality. Filenames are indifferent and
  exist only for human organization. Never branch on a filename or rely on load
  order.
- Use descriptive tables: `[datasets.<name>]`, `[preprocessors.<name>]`,
  `[wrappers.<name>]`, `[models.<name>]`, `[metrics.<name>]`,
  `[experiments.<name>]`, and `[plotting.defaults]`. Avoid a single
  undifferentiated `[config]` blob.
- Experiment selection defaults to all definitions in the configuration root.
  Optional `[experiments.<name>.only]` or `[experiments.<name>.exclude]` tables
  restrict it; the two are mutually exclusive. An omitted dimension means all for
  `only` and no exclusions for `exclude`.
- Because the merge is order-independent, duplicate keys across files must be an
  error, not a silent override. Report both file paths in the error.
- Reject unknown keys so that typos fail loudly.
- Validate the merged configuration into typed, frozen dataclasses. Validate the
  experiment `kind` discriminator and its fields against a typed spec; do not let
  untyped dictionaries leak into the data model.
- Choose one source of truth for defaults. Prefer explicit values in TOML for
  experiment-critical settings; use dataclass defaults only for genuinely optional
  settings.
- Do not put secrets, credentials, or machine-specific absolute paths in `config/`.
  Use environment variables for secrets and document which ones are required.
- Resolve relative paths against the repository root, not the current working
  directory or the TOML file's directory. Make this rule explicit in the loader.
- Because all files below one root are merged, each selected root describes one
  coherent configuration, not a menu of selectable experiment files. Select an
  experiment by its name in `[experiments.<name>]`; do not invent implicit selection
  by filename.
- Log the fully resolved configuration to MLflow for every run.
- Add tests for the loader: merge behavior, duplicate detection, unknown keys, type
  validation, and round-tripping the resolved configuration.
