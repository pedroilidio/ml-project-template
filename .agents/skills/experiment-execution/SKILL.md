---
name: experiment-execution
description: Use when implementing, running, analysing, or reporting an approved experiment, recording its results, or updating claim evidence after an experiment.
---

# Experiment execution

Load this skill only for an experiment whose design the user has approved. Do not
implement, run, or analyse an experiment before its design loop ends.

## Preconditions and gates

- The experiment record must have status `approved`.
- The linked method revision must be approved and implemented.
- The experiment record has a completed `## Design review` with all blocking
  findings resolved or explicitly declined by the author.
- An approved experiment is not automatically run. Wait for the user to ask you to
  implement or run it.
- Never fabricate runs, metrics, artifacts, or analysis.
- Record the resolved configuration, data version, code revision, seeds, hardware,
  and output locations needed for reproducibility.
- Record `run_command` only after that command has actually been used, and
  `analysis_command` only after the analysis command has been run. Planned
  commands belong in the Design section.
- Record the MLflow runs in `mlflow_runs`. Reference curated output assets through
  the report manifest; do not duplicate the manifest's file list in the experiment
  record.
- The Report section may use Markdown links to the manifest and individual curated
  assets.
- Use the experiment's approved design; do not change the design or method
  silently. If the design is inadequate, stop and propose a design revision.
- The report stays in the same experiment record, in its Report section.

## Record and commands

Use the `method-docs` layout and
`method-docs/assets/templates/experiment.md`. The experiment record contains the
approved design, the required reviews, the execution record, and the report.

- Keep planned commands in the Design section.
- Record `run_command` only after the run command has actually been used.
- Record `analysis_command` only after the analysis command has actually run.
- Record `mlflow_runs` and the `report_manifest` from the actual run and analysis.
- Keep the experiment's claims and methods within its brief and revision.

## Status transitions

`approved -> implemented -> executed -> analysed`

- Move to `implemented` only when the experiment code and run setup are ready.
- Before moving to `executed`, run the pre-run code review below and resolve or
  explicitly decline every blocking finding.
- Move to `executed` only after the run has actually completed and outputs are
  recorded; this requires the actual `run_command` and the MLflow run IDs.
- Move to `analysed` only after the report and evidence are complete; this requires
  the actual `analysis_command` and the report manifest when curated outputs
  exist.
- On failure or abandonment, record what happened; do not mark the experiment
  executed or analysed.

## Pre-run code review

After implementation and before execution, start a fresh reviewer with the
`method-review` skill and the `references/code-review.md` checklist.

- Give the reviewer the actual code diff, tests, commands, configuration, design,
  and relevant method code. Use a fresh context, not a forked conversation.
- Record the reviewer's structured summary in `code_review`, and its findings
  under `## Code review`; add an `### Author response`, and resolve or explicitly
  decline every blocking finding. Rerun the review after substantial changes.
- Only then execute the experiment. If the review shows that the approved design
  is wrong, stop and propose a design revision instead of changing it silently.

## After analysis

- Update the claim evidence and relevant status history.
- Hand the experiment result to `method-revisions`; that skill updates the revision
  report after each analysed experiment.
- Do not finalize the method revision from this skill. The finalization review is
  run by `method-revisions`.

## Workflow

1. Confirm the design is approved, the method revision is implemented, and the
   design review has no unresolved blockers.
2. Implement the experiment code and record setup, then set status `implemented`.
3. Run the pre-run code review. Resolve or explicitly decline all blocking
   findings, or stop if the design must change.
4. On the user's instruction to run, execute the approved commands. Record the
   resolved configuration, data and code versions, seeds, hardware, commands,
   outputs, and MLflow run ids. Set status `executed` only after the run and its
   outputs exist.
5. Analyse the recorded outputs, write the Report section, link the manifest and
   curated assets, and set status `analysed` only after the analysis is complete.
6. Update claim evidence and status histories, then hand the result to
   `method-revisions` for the revision report update.

## Related skills

- `method-docs` for the record contract and validation.
- `mlflow-tracking`, `plotting-artifacts`, `testing`, and `scientific-python` for
  their areas.

For a visual overview of the six-skill workflow, record model, and ownership,
see [docs/method-system.md](../../../docs/method-system.md).
