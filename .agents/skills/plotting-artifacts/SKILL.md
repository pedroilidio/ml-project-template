---
name: plotting-artifacts
description: Use when creating or reviewing figures, tables, and report artifacts, including FigureSpec and TableSpec conventions, stable filenames, and report manifests.
---

# Plotting artifacts

- Use the `FigureSpec` and `TableSpec` contract in `src/mlproject/plotting/`. A spec is a frozen
  dataclass describing what to draw; base helpers handle facet iteration, stable
  filenames, and saving.
- Pass data into `render(data, info)`. Do not store datasets in specs.
- Prefer composition, such as a `ModelPairSpec` field, over multiple-inheritance
  mixins.
- Load shared style from the typed `[plotting.defaults]` configuration. Per-spec
  overrides are explicit dataclass fields.
- Use scikit-learn Display objects where they exist (`CalibrationDisplay`,
  `RocCurveDisplay`, `PrecisionRecallDisplay`, `ConfusionMatrixDisplay`,
  `LearningCurveDisplay`, `ValidationCurveDisplay`).
- Keep rendering free of MLflow calls. The experiment runner saves figures/tables and
  logs them to MLflow.
- Use stable filenames under `reports/`; do not put timestamps in manuscript figures.
  Faceted tables must concatenate groups or emit one file per group, never overwrite
  the same path.
- Use pandas and seaborn for long-form result tables. Keep estimation and statistical
  computation in NumPy, SciPy, scikit-learn, or statsmodels.
