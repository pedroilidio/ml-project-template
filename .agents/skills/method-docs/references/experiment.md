# Experiment

File: `docs/experiments/<experiment-id>.md`

The experiment id is the experiment-brief id from its method change.

| Field | Requirement |
| --- | --- |
| `type` | `experiment` |
| `change` | Method-change id |
| `change_version` | Version id of the change; required for a versioned change |
| `status` | `designing`, `approved`, `implemented`, `executed`, `analysed`, `failed`, or `abandoned` |
| `status_history` | Time-ordered events; the last status matches `status` |
| `run_command` | Optional; exact command actually used |
| `analysis_command` | Optional; exact command actually used |
| `report_manifest` | Optional repository-relative path to the curated-output manifest |
| `config` | Optional configuration reference |
| `methods`, `claims` | Optional references; no duplicates |
| `mlflow_runs` | Optional recorded run ids, no duplicates |
| `design_review` | Optional structured review summary; required once the experiment is approved |
| `code_review` | Optional structured review summary; required once the experiment is executed |

`designing` starts the detailed design. Only an explicit user decision ends the
design loop and moves the record to `approved`. The method change must already
be implemented or finalized.

Ending the design loop approves the design only. Implementation starts on a user
request; execution starts on a separate user request after the pre-run code
review. The normal status path is `designing -> approved -> implemented ->
executed -> analysed`. If the approved design no longer fits before execution,
the record may return to `designing`, then repeat design review and the user
design gate. `failed` and `abandoned` are terminal; such experiments are not
marked executed or analysed.

The commands are not plans. Put planned commands in the Design section; set
`run_command` only after it has actually been used and `analysis_command` only
after analysis has run. `executed` requires the actual run command and at least
one MLflow run; `analysed` also requires the analysis command. A `report_manifest`
must list existing files and its source run ids must be in `mlflow_runs`.

The record contains Design, Design review, Code review, Execution, and Report
sections. The code review is required before moving from `implemented` to
`executed`. The Report section may link the manifest and individual curated
assets. The experiment's claims must be a subset of its brief's claims, and its
methods a subset of the change's methods.

The design must identify the confirmatory analysis and its command or script.
That implementation is included in the pre-run code review. Analysis written or
changed after results are seen is exploratory.

The review verdicts, reviewers, and dates are in the frontmatter summaries; the
finding details stay in the body sections. The matching `## Design review` or
`## Code review` section and its `### Author response` are required when the
summary is present.
