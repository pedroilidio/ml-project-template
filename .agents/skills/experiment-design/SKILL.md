---
name: experiment-design
description: Use when designing, reviewing, or interpreting a machine-learning experiment, including estimands, baselines, leakage, data splits, model evaluation, uncertainty, statistical inference, and exploratory versus confirmatory analysis, or when turning a method-change brief into a detailed experiment design and independent design review for user approval.
---

# Experiment design and evaluation

Load this skill before designing, reviewing, or interpreting an experiment.

Use the read-only `method-docs` views before editing: `context` for state,
`outline` and `show --section ... --content` for the needed record sections,
`schema` for fields, and `packet` for review input. Keep section summaries short.

## Record and templates

Use the `method-docs` layout and
`method-docs/assets/templates/experiment.md`. Create the experiment record
at `docs/experiments/<experiment-id>.md` with the brief's id. Its initial
status is `designing`.

The record contains the Design, Design review, Code review, Execution, and Report
sections. Put planned commands and planned curated outputs in the Design section.
The command fields stay unset until the relevant command has actually been used.

The design must make the scientific choices below explicit, connect them to the
brief's claims, and state the planned run and analysis commands, primary outputs,
report manifest, and main risks. Keep the record concise but complete enough for
another researcher to reproduce and defend it.

## Detailed design workflow

Detailed experiment design starts only after the method change version is
approved and implemented.

- Take one experiment brief from the change. Reuse its ID as the experiment ID.
  Record the change version under test as `change_version`.
- Use `method-docs` to create the experiment record. Its initial status is
  `designing`.
- After the change is implemented, scaffold it with
  `method-docs new experiment --from-brief <brief-id> [--version <version-id>]`,
  which copies the brief's id, title, claims, method owners, and version. It does
  not write the detailed design.
- Write the detailed design in the record using the guidance below. Do not
  implement or run it yet.
- Include the planned run and analysis commands in the Design section. Identify
  the **confirmatory** analysis: the primary comparison, metric, uncertainty, or
  test that informs the claims and primary decision. Its implementation must
  exist and pass the pre-run code review before execution. Analyses not in the
  approved design are exploratory. Do not fill the experiment record's command
  fields until those commands have actually been used.
- Identify the planned curated outputs and their report manifest. The execution
  record links the produced assets and manifest.
- Iterate with the user. The experiment becomes `approved` only when the user
  explicitly ends the design loop. That decision approves the design only;
  implementation and execution require separate user requests. The user can
  record this decision through the DSH Workflow page or the user-only
  `method-docs transition approve-design` command; agents must not record it on
  their own.
- Before asking the user to end the design loop, start a fresh reviewer with the
  `method-review` skill. Give it the experiment record, the implemented method
  code, tests, planned commands, and relevant literature. Use the
  `references/code-review.md` checklist for the method code. Use a fresh context,
  not a forked conversation.
- Record the reviewer's structured summary in `design_review`, and its findings
  under `## Design review`; add an `### Author response` subsection, and resolve
  or explicitly decline every blocking finding. Rerun the review after
  substantial changes. Only then ask the user to end the design loop.
- Use the read-only `method-docs context` and `schema` views for state and field
  lookups. Build the design-review input with
  `method-docs packet <experiment-id> --gate design [--version <version-id>]
  --request "..."`; pass the printed packet path and prompt to the reviewer.
- `experiment-execution` owns implementation, running, analysis, and the report in
  the same record.
- Do not create a new change or change the method during the design loop; stop
  and propose a new version if the method must change, or a new change if the
  primary claim/decision changes.
- If a material design change is needed after the design gate, before execution,
  return the experiment to `designing`: revise the design, rerun design review,
  and repeat the user design gate before implementation or execution.

The pre-run code review happens only after experiment implementation. The design
review at the end of this loop covers the design and the already implemented
method code.

## Define the question before running code

Before implementing an experiment, make explicit:

- the estimand or hypothesis;
- the unit of analysis and the population it generalizes to;
- the primary metric and the decision it will inform;
- the comparison or baseline;
- the data split and evaluation protocol;
- the statistical test, if any, and its assumptions.

Write these down in the experiment record. Do not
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

For the human workflow overview, see
[docs/guide/workflow.md](../../../docs/guide/workflow.md).
