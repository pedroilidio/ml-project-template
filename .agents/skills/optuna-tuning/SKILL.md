---
name: optuna-tuning
description: Use when configuring or reviewing Optuna hyperparameter tuning, samplers, pruners, experiment-level study budgets, and model search spaces.
---

# Tuning with Optuna

- Use Optuna `Study` and `Trial` objects. Do not write custom grid, random, or
  Bayesian search loops.
- Put reusable sampling and study logic in `src/mlproject/tuning/`; put experiment-specific objective
  functions with the experiment kind.
- Configure the number of trials, sampler, pruner, seed, and storage in
  `[experiments.<name>.tuning]`; these settings are shared by every model. Models
  define search spaces only. Derive the optimization direction from the metric
  specification's `higher_is_better` field.
- Use seeded `TPESampler` or `RandomSampler` and `MedianPruner` or `HyperbandPruner`.
- Persist studies with SQLite under `runs/optuna/` or a dedicated `studies/`
  directory. `runs/` is gitignored.
- Log the study summary, best trial, and `study.trials_dataframe()` to MLflow. Use
  nested runs or Optuna's MLflow callback for per-trial records.
- Use Optuna's built-in matplotlib plots for optimization history and parameter
  importance rather than reimplementing them.
- Tuning does not remove selection bias. Tune on training data only, use nested CV
  when the same data are used to estimate performance, and evaluate the test set once.
  Never report the best CV score as final test performance.
