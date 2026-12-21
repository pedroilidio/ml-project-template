# Change report

File: `docs/changes/<change-id>/report.md`

| Field | Requirement |
| --- | --- |
| `type` | `change_report` |
| `change` | Method-change id |
| `version` | Version id for a versioned change; optional for historical unversioned records |
| `finalization_review` | Optional structured review summary; required for a finalized change |

The change report is a living record of the evidence and decisions for one
change. It has no status of its own; the change carries the lifecycle.

Update it after each experiment is analysed. Link experiment records, source
runs, report manifests, and relevant curated assets rather than copying their
contents. Include negative, failed, and inconclusive results.

Before the change is finalized, add a `Finalization review` section with the
independent review findings and an `Author response`. The change cannot be
finalized while blocking findings are unresolved. One change has at most one
report.

The verdict, reviewer, and date are in the frontmatter summary; the findings and
author response stay in the body.

The matching `## Finalization review` body section and its `### Author response`
are required when the review summary is present.

The loader validates the change reference, requires a report for every
finalized change, and rejects multiple reports for one change.
