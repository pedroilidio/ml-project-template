# Methods

> Canonical description of the current methodology. Update this file after every
> approved methodological change. The history of changes lives in
> `docs/method_changes/`.

## 1. Scientific question and estimand

- Question:
- Unit of analysis:
- Target population:
- Primary estimand:
- Primary metric and decision:

## 2. Data and provenance

- Data sources:
- Version or content digest:
- Inclusion and exclusion criteria:
- Missing-data handling:
- Known limitations:

## 3. Splitting and leakage controls

- Split strategy:
- Grouping or temporal structure:
- Preprocessing fit inside training folds:
- Test-set policy:

## 4. Preprocessing

- Transformations:
- Feature selection:
- Resampling or weighting:

## 5. Model and training

- Estimator or pipeline:
- Hyperparameters and defaults:
- Training procedure:
- Random seeds:

## 6. Hyperparameter tuning

- Search space:
- Sampler and pruner:
- Number of trials:
- Nested CV or separate validation set:
- Selection criterion:

## 7. Evaluation and metrics

- Primary metric:
- Secondary metrics:
- Baselines:
- Calibration or subgroup analyses:
- Uncertainty estimates:

### Metric callable contract

The nested-CV runner is not implemented yet. The agreed metric contract is:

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
`src/evaluation/mlproject_evaluation/metrics.py`; multi-output aggregation is
project-specific.

## 8. Statistical analysis

- Hypothesis tests:
- Paired comparisons:
- Multiple-comparison correction:
- Effect sizes and confidence intervals:
- Assumptions and diagnostics:

## 9. Assumptions and limitations

- Assumptions:
- Threats to validity:
- What cannot be concluded:

## 10. Software and reproducibility

- Repository commit:
- Environment and lock file:
- MLflow experiment and run IDs:
- Exact commands:
- Determinism notes:

## References
