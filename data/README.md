# Data

- `examples/`: small, tracked datasets used by the template examples.
- `raw/`: original immutable datasets; gitignored.
- `processed/`: generated analysis-ready datasets; gitignored.

Raw data is never edited. Derived files are produced by scripts under
`scripts/data/`. Dataset paths in `config/` are resolved from the repository root.
