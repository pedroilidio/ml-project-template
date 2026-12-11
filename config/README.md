# Configuration roots

Shared runs use the KU Leuven GitLab MLflow server. Create `.env` from
`.env.example` and run commands with `uv run --env-file .env`; see the main
README for setup and GitLab CI instructions.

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

Each selected root is one coherent configuration. Do not point the loader at
`config/` itself: that would merge every root below it. Duplicate keys across files
are reported as errors; selecting a parent with disjoint roots is user error.
