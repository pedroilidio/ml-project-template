---
name: experiment-design
description: Use when designing, reviewing, or interpreting a machine-learning experiment, including estimands, baselines, leakage, data splits, model evaluation, uncertainty, statistical inference, and exploratory versus confirmatory analysis.
---

# Experiment design and evaluation

Load this skill before designing, reviewing, or interpreting an experiment.

## Define the question before running code

Before implementing an experiment, make explicit:

- the estimand or hypothesis;
- the unit of analysis and the population it generalizes to;
- the primary metric and the decision it will inform;
- the comparison or baseline;
- the data split and evaluation protocol;
- the statistical test, if any, and its assumptions.

Write these down in `docs/experiments/` or the relevant methods note. Do not
choose the metric, threshold, or test after seeing the test results.

## Prefer standard methods and baselines

- Use established estimators, metrics, splitters, and statistical tests. Do not
  invent a metric or an ad hoc correction when a standard one exists.
- Always include a trivial baseline (majority class, mean prediction, or a simple
  model) and, where meaningful, a strong standard baseline.
- Start simple. Add complexity only when the simpler model has been evaluated and
  the added complexity is justified.
- If a non-standard method is necessary, document the source, the assumptions, and
  why the standard alternative is inadequate.

## Data splitting and leakage

- Split the data **before** fitting any preprocessing step.
- Fit imputation, scaling, feature selection, target encoding, resampling, and
  hyperparameter search on the training data only. Prefer putting these inside an
  `sklearn.pipeline.Pipeline`.
- Never use the test set for exploration, model selection, threshold selection, or
  repeated peeking. Evaluate it once, at the end, with the pre-specified protocol.
- Respect the dependence structure:
  - group splits when observations share a patient, subject, site, or cluster;
  - time-ordered splits for temporal data;
  - spatially blocked splits for spatial data.
- Use nested cross-validation when hyperparameters are tuned and performance is
  also being estimated. Tuning and evaluating on the same folds is biased.
- Keep raw data immutable. Derived datasets must be reproducible from a script.

## Model selection and evaluation

- Tune on a validation split or inner CV folds; report final performance on held-out
  data.
- Prefer repeated CV or multiple seeds and report mean and dispersion, not a single
  number.
- Report all pre-specified metrics, including unfavorable ones. Do not cherry-pick.
- Report confidence intervals or other uncertainty estimates for the primary metric.
- For classification with probabilities, report calibration (e.g. Brier score, log
  loss, reliability curves) when decisions depend on probabilities.
- For imbalanced classification, use precision-recall AUC, balanced accuracy, or
  another justified metric; accuracy alone is usually misleading.
- For regression, report error in the target's units and inspect residual
  diagnostics; R² alone can hide systematic error.
- Evaluate relevant subgroups when the data contain them. Flag performance
  disparities rather than averaging them away.
- Consider privacy, consent, and potential harms when data involve people.

## Uncertainty and statistical inference

- Report effect sizes and confidence intervals, not only p-values.
- Check the assumptions of every statistical test. Use robust or nonparametric
  alternatives when assumptions are violated.
- For comparisons on the same data, use paired procedures (e.g. paired bootstrap,
  McNemar's test for binary correctness, or a corrected resampled t-test for CV
  folds). Do not treat CV folds as independent samples.
- Correct for multiplicity when testing several hypotheses (e.g. Holm-Bonferroni or
  Benjamini-Hochberg). State the family of tests explicitly.
- With many datasets or models, use an omnibus test followed by corrected post-hoc
  comparisons rather than a grid of unadjusted pairwise tests.
- Do not over-interpret small test sets. Discuss sample size and power where
  relevant.
- Avoid causal language unless the design supports causal identification.

## Exploratory versus confirmatory analyses

- Label analyses as exploratory or confirmatory.
- Exploratory findings may motivate a new experiment, but they are not confirmation.
- Do not present a hypothesis generated after seeing the data as if it were
  pre-specified. Record the sequence of decisions.
- Keep an experiment log so that the distinction remains auditable.

The starting methodological references are in `references/references.md`.
