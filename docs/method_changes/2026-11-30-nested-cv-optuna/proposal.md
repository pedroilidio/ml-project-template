# Method-change proposal: nested cross-validation with Optuna tuning

| Field | Value |
| --- | --- |
| Date | 2026-11-30 |
| Author | Pedro Ilídio |
| Status | approved |
| Decision owner | Pedro Ilídio |
| Related experiment or issue | `experiments.classification` (iris smoke example); future project experiments |
| Related proposal(s) | None |
| Implementation target | `src/mlproject/data`, `src/mlproject/models`, `src/mlproject/evaluation`, `src/mlproject/experiments` |

## 1. Summary

The project currently has a typed configuration for a nested-cross-validation experiment, but no code that loads the data, plans the folds, builds the model pipeline, evaluates metrics, or isolates tuning studies. This proposal defines a nested-CV procedure in which the outer folds estimate the performance of the full training-and-tuning procedure and the inner folds select hyperparameters. Each model and outer fold receives an independent Optuna study; the selected configuration is refit on the outer training set and evaluated once on the outer test fold. The first implementation covers single-output classification and multi-output data. Multi-output metric aggregation is owned by user-supplied metric callables; the runner does not contain a hidden per-output adapter. Grouped, temporal, and regression support are follow-up extensions.

## 2. Current approach

- The configuration layer is implemented and validated in `src/mlproject/config/`.
- `src/mlproject/data`, `src/mlproject/models`, and `src/mlproject/evaluation` currently contain package skeletons only.
- `src/mlproject/tuning` contains Optuna helpers for a single study; it does not yet isolate studies by model and outer fold.
- The example experiment in `config/experiments.toml` specifies 5 outer and 5 inner `StratifiedKFold` folds, accuracy and AUROC, TPE with a median pruner, a global budget of 50 trials with model overrides of 100, and a standard-scaler preprocessor for logistic regression.
- There is no leakage-safe evaluation path, so the current configuration cannot yet support a manuscript claim. The current approach is therefore not adequate; it is only a configuration contract.

## 3. Proposed change

### Scope

The first implementation covers classification:

- single-output binary or multiclass targets;
- multilabel-indicator targets;
- multiclass-multioutput targets.

Grouped and temporal splits, regression, repeated outer CV, and survival analysis are out of scope for this change. The schema already carries optional `group_column` and `time_column` fields, and `task_type` already includes regression, so those features can be added without a configuration migration.

### Data and row identity

- Load the CSV named by `datasets.<name>.path_csv`.
- Use `index_columns` as the stable row identity. For the example, `row_id` is a real column in `data/iris.csv`.
- Use `target_columns` as `y`; all other non-index columns are features.
- Log the target column names, target shape, and target dtype.
- Compute a content digest for the loaded data and log it.
- Do not materialize a split file. Log the split-assignment hash so the exact folds remain recoverable.

### Outer cross-validation

- `K_o = 5` outer folds from the experiment's `cross_validation.outer` splitter.
- The splitter is explicit in configuration and is never switched automatically. The preflight calls it on the actual target; if it is incompatible, sklearn's error is reported.
- The example uses `StratifiedKFold(shuffle=True, random_state=...)`. Multi-output experiments must configure a compatible splitter, such as `KFold`; `StratifiedKFold` rejects multilabel and multiclass-multioutput targets.
- No outer repeat in the first implementation.

### Inner cross-validation

- `K_i = 5` inner folds within each outer training set.
- The inner splitter is explicit and should use the same family as the outer splitter.
- Inner folds are created once per outer fold and reused for every trial, so trial comparisons are paired.
- Preprocessing is fitted inside each inner training fold and again inside the outer training set for the final refit.

### Tuning

- One fresh Optuna study per model and outer fold.
- Study name: `<experiment>__<model>__outer-r<repeat:02d>_fold<fold:02d>`.
- Storage: one SQLite file per model/fold when folds run in parallel; a single database with unique study names is acceptable for sequential execution.
- Effective tuning settings: model override > experiment global > defaults.
- Model overrides may change `n_trials`, sampler, pruner, seed, and storage, but not `metric`.
- `n_trials` is the total target for the study. A resumed study runs only the remaining trials; a study with mismatched metadata is rejected.
- Store `config_hash`, `split_hash`, `dataset_digest`, model name, outer repeat, and outer fold in `study.user_attrs`.
- Use seeded TPE and the median pruner. Report intermediate inner-fold scores and prune only between inner folds.
- Do not share sampler state across outer folds.

### Model pipeline

- Instantiate the model from `import_path`.
- Set fixed parameters from `default`; set tuned parameters from the trial configuration.
- Apply wrappers in the configured order, using the wrapper's `estimator_argument` and fixed parameters.
- Prepend preprocessors in a `sklearn.pipeline.Pipeline`; the pipeline is fitted only on training data.
- `LogisticRegression` requires `MultiOutputClassifier` for multi-output targets; `RandomForestClassifier` supports multi-output natively.
- `OneVsRestClassifier` and `MultiOutputClassifier` are optional model wrappers; they are not applied to the iris example.
- Validate parameter names against `pipeline.get_params()` and fail loudly on unknown names.

### Metrics

- A metric is any importable callable with the contract:

  ```text
  def metric(y_true, prediction, **parameters) -> float: ...
  ```

- `prediction` is exactly what the selected estimator method returns. The metric callable owns all shape handling: positive-class selection, multilabel stacking, per-output averaging, or anything else.
- `prediction_methods` is an ordered fallback list. The evaluator uses the first method that exists on the fitted pipeline and calls the metric directly. There is no generic shape adapter.
- The preflight invokes the exact callable with real training-only data and fails if it raises, returns a non-finite value, or cannot be imported.
- The metric list is defined by the experiment; every configured metric is reported.
- The iris example uses `accuracy_score(y_true, predict(X))` and multiclass `roc_auc_score(y_true, predict_proba(X), average="macro", multi_class="ovr")` directly.
- Binary AUROC with `predict_proba` needs a user wrapper (or `decision_function`), because scikit-learn expects a 1D score vector and `predict_proba` is 2D.
- Multi-output metrics are user wrappers. For example, a multilabel wrapper may stack positive-class columns; a multiclass-multioutput wrapper may compute each output's metric and average.
- The tuning metric must be one of the experiment metrics; its direction comes from `higher_is_better`.

A minimal tested example wrapper is `binary_auroc(y_true, prediction, **parameters)`: it selects the positive-class column when `prediction` is a two-column probability matrix, accepts a 1D decision score directly, and rejects predictions with more than two probability columns. Projects provide their own wrappers for multi-output aggregation.

### Preflight

- Run before creating the MLflow parent run or any persistent Optuna study.
- Static checks: config references, target column names and shape, splitter construction, metric import, and a non-empty prediction-method list.
- Dynamic checks: sample one configuration per model; fit on one outer training fold or a stratified slice of it; select the prediction method; call every metric on a training-only slice; log the prediction shape and metric value; fail if the callable raises or returns a non-finite value. Shape and probability checks belong to the metric wrapper.
- Never evaluate the preflight on an outer test fold.
- `--no-preflight` skips only the dynamic smoke checks; static checks always run.
- `--preflight-only` runs the checks and exits with status 0/1.
- Run the preflight once per experiment, not once per outer fold.

### Refit and outer evaluation

- Select the trial with the best mean inner score for the configured tuning metric.
- Refit the full pipeline with the selected configuration on the entire outer training set.
- Evaluate every configured metric on the outer test fold exactly once.
- Do not use the outer test fold for trial selection, pruning, early stopping, or threshold selection.

### Aggregation

- Report every outer-fold value, not only the mean.
- Report the mean and standard deviation across outer folds.
- Treat fold-level intervals as descriptive; do not treat folds as independent observations.
- Model comparisons will use paired outer-fold differences in a later change; the first implementation only reports the per-model nested-CV results.

### Logging

- MLflow is the run record. Use the GitLab-hosted tracking server from `MLFLOW_TRACKING_URI`.
- Log the resolved configuration, data digest, split hash, git state, environment, and seeds.
- Log per-fold best parameters, inner scores, outer metrics, prediction artifacts, and the trials table.
- Log an aggregate results table with one row per model, dataset, and metric.
- Never overwrite a completed run.

### Mathematical definition

For outer repeat \(r\), outer fold \(k\), model \(m\), and trial configuration \(\lambda\):

$$
J_{r,k,m}(\lambda)
=
\frac{1}{K_i}\sum_{j=1}^{K_i}
m\!\left(\hat f_{\lambda,j}^{(r,k)},\ D_{j}^{\mathrm{val},(r,k)}\right)
$$

where \(\hat f_{\lambda,j}^{(r,k)}\) is fitted on inner training fold \(j\) of outer training set \((r,k)\). Select

$$
\lambda^*_{r,k,m}
=
\arg\max_{\lambda \in \Lambda_m} J_{r,k,m}(\lambda)
$$

for metrics with `higher_is_better = true` (and symmetrically for minimization), refit on the full outer training set, and compute

$$
s_{r,k,m}
=
m\!\left(\hat f_{\lambda^*_{r,k,m}}^{(r,k)},\ D^{\mathrm{test},(r,k)}\right).
$$

Report \(\bar s_{m} = \frac{1}{K_o}\sum_k s_{r,k,m}\) and its standard deviation across folds.

### Edge cases and failure behavior

- Empty prediction-method list: configuration error.
- No configured method exists on the fitted pipeline: preflight error.
- A configured method exists but raises: preflight error; do not silently fall back.
- A metric is undefined for a fold (for example, a missing class): fail loudly; do not return NaN silently.
- The splitter does not support the target shape: preflight reports sklearn's error with the target shape and splitter name.
- A study exists with mismatched metadata: refuse to resume.
- A model has neither native multi-output support nor a required wrapper: fail before tuning.

## 4. Scope

- **In scope:** single-output classification; multi-output data with user-supplied metric wrappers; nested CV; Optuna tuning; preprocessing pipelines; preflight; MLflow logging; aggregate results.
- **Out of scope:** built-in multi-output metric aggregation, grouped splits, temporal splits, repeated outer CV, regression, survival analysis, formal model-comparison tests, and a separate final holdout.
- **Explicitly unchanged:** the configuration schema for datasets, models, metrics, tuning, and experiments; the iris dataset remains a smoke example, not a scientific result.

## 5. Rationale

Tuning and evaluating on the same folds biases the performance estimate. Nested CV separates the two roles: the inner folds select hyperparameters, and the outer folds estimate the performance of that selection-and-refit procedure. Independent studies per outer fold are required because sharing a sampler across folds would let information from one fold's test rows influence another fold's tuning.

## 6. Assumptions and failure modes

| Assumption | Why it is needed | How to check it | Consequence if violated |
| --- | --- | --- | --- |
| Observations are exchangeable within the outer folds | Standard iid CV | Document the data structure; group/time support is out of scope | Optimistic and unstable estimates |
| Outer test data never enters tuning or preprocessing | Prevents leakage | Leakage spy in tests; preflight uses training-only data | Biased outer estimate |
| Inner folds are fixed for all trials | Paired comparison across trials | Reuse one inner fold plan per outer fold | Noisy, unfair trial comparison |
| Preprocessing is fitted inside training folds | Prevents scaling/imputation leakage | Pipeline-only fitting; leakage test | Optimistic performance |
| The metric callable accepts the selected prediction output | Metric must be meaningful | Preflight calls the exact callable on training-only data | Invalid or misleading metrics |
| One study per model/outer fold | Prevents sampler leakage | Study-name and metadata tests | Optimistic outer estimate |
| The outer test fold is evaluated once | Avoids repeated peeking | Runner structure and event log | Selection bias |
| Compute budget is sufficient | 5x5 nested CV plus trials is expensive | Pilot on one fold | Incomplete or rushed runs |

What could get worse: runtime, implementation complexity, and the number of artifacts. The change should be reverted if the leakage tests fail, if independent studies cannot be guaranteed, or if the nested-CV estimate cannot be reproduced from the logged split hash.

## 7. Evidence

### Literature

| Citation | What it supports | Verified? |
| --- | --- | --- |
| Cawley & Talbot (2010), *JMLR* 11:2079–2107, “On Over-fitting in Model Selection and Subsequent Selection Bias in Performance Evaluation” | Nested CV and selection bias | yes |
| Varma & Simon (2006), *BMC Bioinformatics* 7:91, “Bias in error estimation when using cross-validation for model selection” | Bias from tuning and evaluating on the same folds | yes |
| Nadeau & Bengio (2003), *Machine Learning* 52:239–281, “Inference for the Generalization Error” | Corrected resampled inference for CV folds; future model comparisons | yes |
| Dietterich (1998), *Neural Computation* 10(7):1895–1923, “Approximate Statistical Tests for Comparing Supervised Classification Learning Algorithms” | Paired comparisons on the same folds; future model comparisons | yes |
| Roberts et al. (2017), *Ecography* 40:913–929, “Cross-validation strategies for data with temporal, spatial, hierarchical, or phylogenetic structure” | Why grouped/temporal support is a separate extension | yes |
| Akiba et al. (2019), *KDD*, “Optuna: A Next-generation Hyperparameter Optimization Framework”, DOI 10.1145/3292500.3330701 | Optuna study/trial model | yes |
| Bergstra et al. (2011), *NeurIPS* 24, “Algorithms for Hyper-Parameter Optimization” | TPE sampler | yes |
| Kaufman et al. (2012), *ACM TKDD* 6(4):1–21, “Leakage in Data Mining: Formulation, Detection, and Avoidance” | Leakage controls | yes |

### Pilot, simulation, or preliminary evidence

No nested-CV pilot has been run. The iris example is a smoke test for the pipeline, not evidence of performance.

## 8. Alternatives considered

| Alternative | Advantages | Disadvantages | Why not chosen |
| --- | --- | --- | --- |
| Single holdout plus inner CV | Simple and cheap | Wastes data; estimate depends on one split | Nested CV is more efficient for limited research data |
| Tune once, then run outer CV | Fewer fits | Hyperparameters are selected using all data, including outer test rows | Biased outer estimate |
| Share one Optuna study across outer folds | Cheaper and simpler storage | Sampler history leaks information across folds | Invalid for a clean outer estimate |
| Fixed hyperparameters, no tuning | Cheapest; no selection bias | Does not answer the tuning question | Not the experiment of interest |
| Repeated nested CV now | More stable estimate | Multiplies compute | Defer until the first implementation is validated |
| No preflight | Less code | Late failures and partial runs | Preflight is cheap relative to nested CV |

## 9. Expected impact

| Dimension | Expected effect |
| --- | --- |
| Primary and secondary metrics | Unbiased estimate of the tuning-and-refit procedure, subject to fold variability |
| Uncertainty and statistical inference | Per-fold spread reported; formal paired tests deferred |
| Interpretability | Clear separation of inner selection and outer evaluation |
| Compute and runtime | Approximately `2 models × 5 outer × (5 inner × n_trials + 1 refit)` fits plus metric evaluation |
| Data requirements | Requires enough samples per class/output per fold |
| Manuscript narrative | Standard nested-CV methods paragraph |
| Timeline | Data/splits first; model and metrics next; runner last |

With the current example budgets of 100 trials per model, the rough cost is \(2 \times 5 \times (5 \times 100 + 1) = 5010\) model fits, plus preprocessing and metric calls. This is a pilot-scale number for iris and may be expensive on real data.

## 10. Validation plan

- **Unit tests:** data loading, row identity, split coverage, disjointness, nesting, metric callable invocation, the binary AUROC wrapper, parameter mapping, study isolation, preflight failures.
- **Statistical or simulation checks:** synthetic data with a known signal; check that the pipeline runs and that n_trials and fold counts are correct; no performance claim.
- **Sanity and leakage checks:** spy estimator that records every index it sees; assert outer test indices never appear in inner training or validation; assert preprocessors are fitted on training only.
- **Reference implementation comparison:** compare metric values with direct scikit-learn calls on known arrays.
- **Acceptance criteria:** `load_config("config")` succeeds; preflight-only passes on iris; the smoke run produces one study per model/fold; all outer test folds are evaluated once; the run record contains config, data digest, split hash, metrics, and artifacts.
- **Rollback criteria:** leakage test failure, shared study state, missing outer test evaluation, or irreproducible split hash.

## 11. Implementation plan

1. `src/mlproject/data`: load the CSV, validate row identity and targets, log target shape/dtype, build outer/inner fold plans, log the split hash.
2. `src/mlproject/models`: build preprocessor/wrapper/estimator pipelines and sample the search space.
3. `src/mlproject/evaluation`: resolve the prediction method, call the metric callable directly, and provide a tested binary-AUROC example wrapper. Multi-output wrappers are project-specific.
4. `src/mlproject/tuning`: merge global and model overrides, create per-fold studies, enforce resume metadata.
5. `src/mlproject/experiments`: implement preflight and CLI flags.
6. `src/mlproject/experiments`: implement the nested-CV loop and aggregate results.
7. `src/mlproject/experiments`: add MLflow orchestration and the thin runner script.
8. Add the iris smoke test and documentation.

- **Files and packages affected:** `src/mlproject/data`, `src/mlproject/models`, `src/mlproject/evaluation`, `src/mlproject/tuning`, `src/mlproject/experiments`, `tests/`, `docs/`.
- **New dependencies:** none. Grouped/temporal splitters remain on the standard sklearn stack; a multilabel-stratified splitter would require a separate dependency proposal.
- **Data or configuration changes:** none required; `group_column`/`time_column` are already optional fields, and `task_type` already includes regression.
- **Migration and backward compatibility:** no existing nested-CV results exist to migrate.
- **Documentation:** `docs/methods.md`, this proposal's report, and an experiment note.
- **Estimated effort:** several focused increments; no calendar estimate is claimed.

## 12. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Leakage from tuning or preprocessing | medium | high | Pipeline-only fitting; leakage spy; preflight |
| Shared study across folds | medium | high | Study names include model and fold; metadata guard; tests |
| Multi-output metric/shape errors | medium | medium | User-supplied metric wrappers; preflight call; wrapper tests |
| SQLite contention | medium | medium | One database per fold for parallel runs |
| Runtime explosion | high | medium | Pilot one fold; reduce trials or folds before full run |
| MLflow server unavailable | low | medium | Fail before the run; URI from environment |
| Group/time data used with iid splits | medium | high | Out of scope; document and validate later |

## 13. Decision

- [x] Approved
- [ ] Approved with conditions
- [ ] Rejected
- [ ] Deferred

- **Decision owner:** Pedro Ilídio
- **Date:** 2026-11-30
- **Conditions or notes:** Approved. Multi-output metric aggregation is user-supplied; no generic shape adapter or `type_of_target` inference.

If approved, implement the change and then add `report.md` to this folder using `docs/templates/method-change-report.md`.

## Appendix

No pilot outputs yet. The current `data/iris.csv` and `experiments.classification` configuration are a smoke-test fixture, not a scientific result.
