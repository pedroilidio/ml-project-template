# Review sections

Reviews are body sections within existing records, not separate documents or
lifecycle statuses. The independent `method-review` skill defines the review
criteria and output.

| Record | Section | Gate |
| --- | --- | --- |
| change record | `Pre-approval review` | before change approval |
| experiment record | `Design review` | before ending the design loop |
| experiment record | `Code review` | before execution |
| change report | `Finalization review` | before change finalization |

Each review section records the reviewer's findings. The author adds a separate
`### Author response` stating what was changed, what was declined and why, or
when a finding will be revisited.

The verdict is not a body line. It is a structured frontmatter summary on the
reviewed record:

```yaml
reviewer: independent-subagent
verdict: ready
reviewed_at: 2026-01-01T00:00:00+00:00
```

Use the field names in the record reference: `pre_approval_review`,
`design_review`, `code_review`, or `finalization_review`. The findings and author
response remain in the body. A `revise` verdict can still be shown to the user;
the user's lifecycle decision is separate.

The reviewer is a fresh independent context. It does not edit the record or
approve a gate. The user remains the approver. Blocking findings must be resolved
or explicitly declined before the next gate or before execution.

Formal reviews attach to a numbered candidate version. The record's
`pre_approval_review`, `design_review`, `code_review`, and `finalization_review`
summaries remain the visible result; the version's `versions.yaml` entry also
records the gate, round, reviewer, verdict, and time. The content commit is the
immutable input. The first review is full; a blocker-only fix may receive one
delta verification. Non-independent peer checks are advisory and are recorded
under `advisory_checks`, never in the review fields.

The loader requires the matching body section and its `### Author response` when
the structured summary is present. The workflow skills enforce the quality and
resolution of the findings.
