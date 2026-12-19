---
id: nested-cv-optuna
type: method_unit
title: Nested cross-validation with per-fold Optuna tuning
created: 2026-12-19T18:40:00+01:00
aliases: [nested-cv-optuna, nested-cross-validation-optuna]
kind: method
implementation:
  - path: src/mlproject/data/splits.py
  - path: src/mlproject/pipeline/builder.py
  - path: src/mlproject/tuning/study.py
  - path: src/mlproject/evaluation/scoring.py
  - path: src/mlproject/experiments/preflight.py
  - path: src/mlproject/experiments/runner.py
---

# Nested cross-validation with per-fold Optuna tuning

The method estimates the performance of a full model-building and
hyperparameter-tuning procedure. Outer folds estimate performance; inner folds
select hyperparameters. Each model and outer fold receives an independent Optuna
study. The selected configuration is refit on the outer training set and evaluated
once on the outer test fold.

## Splitting and leakage controls

- Split strategy:
- Grouping or temporal structure:
- Preprocessing fit inside training folds:
- Test-set policy:

## Preprocessing

- Transformations:
- Feature selection:
- Resampling or weighting:

### Pipeline composition and nested tuning

Models, preprocessors, and wrappers are defined recursively. For each component the
builder constructs the base object, applies its `wrappers` in order, and puts its
`preprocessors` in order before the result. For a model this yields
`preprocessors -> wrappers -> estimator`. Preprocessors remain inside the
scikit-learn `Pipeline`, so they are fitted on training rows only.

All component constructor arguments live in `parameters`. Each entry has an explicit
`default`; adding a `distribution` makes it tunable. Tuned parameter names are
path-qualified, for example `standard_scaler__with_mean` or
`one_vs_rest__standard_scaler__with_mean`. The same component plan maps names for
sampling and construction. Unknown references and reference cycles are rejected when
the configuration is loaded.

## Model and training

- Estimator or pipeline:
- Hyperparameters and defaults:
- Training procedure:
- Random seeds:

## Hyperparameter tuning

- Search space:
- Sampler and pruner:
- Number of trials:
- Nested CV or separate validation set:
- Selection criterion:

## Evaluation and metrics

- Primary metric:
- Secondary metrics:
- Baselines:
- Calibration or subgroup analyses:
- Uncertainty estimates:

### Metric callable contract

The nested-CV runner uses this metric contract:

```text
metric(y_true, prediction, **parameters) -> float
```

`prediction` is exactly the output of the selected estimator method. The metric
callable owns all shape handling: selecting the positive-class column for binary
probabilities, stacking multilabel outputs, or averaging per-output metrics. The
runner does not contain a generic prediction-shape adapter and does not infer the
target type.

`prediction_methods` is an ordered fallback list. The runner uses the first method
that exists on the fitted pipeline and calls the metric directly. The preflight calls
the same metric on training-only data and fails if the callable raises or returns a
non-finite value. A tested `binary_auroc` example lives in
`src/mlproject/evaluation/metrics.py`; multi-output aggregation is
project-specific.

## Statistical analysis

- Hypothesis tests:
- Paired comparisons:
- Multiple-comparison correction:
- Effect sizes and confidence intervals:
- Assumptions and diagnostics:

## Assumptions and limitations

- Assumptions:
- Threats to validity:
- What cannot be concluded:
