# Revision report

File: `docs/revisions/<revision-id>/report.md`

| Field | Requirement |
| --- | --- |
| `type` | `revision_report` |
| `revision` | Method-revision id |
| `finalization_review` | Optional structured review summary; required for a finalized revision |

The revision report is a living record of the evidence and decisions for one
revision. It has no status of its own; the revision carries the lifecycle.

Update it after each experiment is analysed. Link experiment records, source
runs, report manifests, and relevant curated assets rather than copying their
contents. Include negative, failed, and inconclusive results.

Before the revision is finalized, add a `Finalization review` section with the
independent review findings and an `Author response`. The revision cannot be
finalized while blocking findings are unresolved. One revision has at most one
report.

The verdict, reviewer, and date are in the frontmatter summary; the findings and
author response stay in the body.

The matching `## Finalization review` body section and its `### Author response`
are required when the review summary is present.

The loader validates the revision reference, requires a report for every
finalized revision, and rejects multiple reports for one revision.
