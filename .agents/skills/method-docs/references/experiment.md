# Experiment

File: `docs/experiments/<experiment-id>.md`

The experiment id is the experiment-brief id from its method revision.

| Field | Requirement |
| --- | --- |
| `type` | `experiment` |
| `revision` | Method-revision id |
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
design loop and moves the record to `approved`. The method revision must already
be implemented or finalized.

The commands are not plans. Put planned commands in the Design section; set
`run_command` only after it has actually been used and `analysis_command` only
after analysis has run. `executed` requires the actual run command and at least
one MLflow run; `analysed` also requires the analysis command. A `report_manifest`
must list existing files and its source run ids must be in `mlflow_runs`.

The record contains Design, Design review, Code review, Execution, and Report
sections. The code review is required before moving from `implemented` to
`executed`. The Report section may link the manifest and individual curated
assets. The experiment's claims must be a subset of its brief's claims, and its
methods a subset of the revision's methods.

The review verdicts, reviewers, and dates are in the frontmatter summaries; the
finding details stay in the body sections.
