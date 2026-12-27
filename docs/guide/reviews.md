# Reviews and gates

Reviews protect the method and the experiment from work that is still unresolved.
They are advisory and independent: a fresh reviewer checks the package, the
author records the findings and a response, and the user makes the lifecycle
decision.

## Review checkpoints

This table lists the four review checkpoints and the record that stores each review.

| Checkpoint | Before | What is checked | Record |
| --- | --- | --- | --- |
| Pre-approval | The user approves a method change version | Method, code plan, contribution and novelty, literature rationale, and experiment briefs | `MethodChange.pre_approval_review`; `Pre-approval review` section; version `reviews` |
| Design | The user ends the experiment-design loop | Detailed design, method code, baselines, leakage, feasibility, tests, and the confirmatory analysis | `Experiment.design_review`; `Design review` section |
| Pre-run code | Execution | Actual experiment code, confirmatory analysis code, tests, commands, dependencies, reuse, vectorization, and concise documentation | `Experiment.code_review`; `Code review` section |
| Finalization | The user finalizes a change version | Report, claims, evidence, code state, confirmatory-analysis review, and proposed current-view sync | `ChangeReport.finalization_review`; `Finalization review` section; version `reviews` |

The pre-run code review is an execution checkpoint, not a user approval gate. It
audits the existing repository standards in `AGENTS.md` and the relevant project
skills.

Reviewers use the applicable external reporting guideline as a reference when
one applies. The `method-review` skill identifies the default references for
ML-based empirical work and clinical prediction models; the repository criteria
below remain necessary, and the user remains the approver.

## The user gates

The user decides at three lifecycle points:

1. whether to approve the change and begin implementation;
2. whether to end the experiment-design loop;
3. whether to finalize the change.

Reviews do not replace these decisions. A `revise` verdict can still be shown to
the user; the user's lifecycle decision is separate.

Ending the design loop approves the design; it does not authorize implementation
or execution. Implementation and execution each require a user request, with
execution following the pre-run code review. These are execution authorizations,
not additional lifecycle gates.

## What a review records

The review summary is in the reviewed record's frontmatter:

```yaml
reviewer: independent-subagent
verdict: ready
reviewed_at: 2026-01-01T00:00:00+00:00
```

The fields are `pre_approval_review`, `design_review`, `code_review`, and
`finalization_review`, depending on the record. The findings and the author's
response remain in the body. The author adds an `### Author response` that states
what changed, what was declined and why, or when a finding will be revisited.
Blocking findings must be resolved or explicitly declined before the next gate or
before execution.

The loader checks for the summary associated with the lifecycle stage, the
matching review body section, and the author response; it does not require a
`ready` verdict. The workflow skills enforce the content of the findings.

Formal reviews attach to a numbered version. The first review is full; a delta
verification only checks the prior blocking findings and the changes that
resolved them. Non-independent peer checks are cheaper advisory checks and never
fill these fields. The version manifest records the gate, round, reviewer,
verdict, and time; the full findings and author response remain in the record.
See [Change versions](versions.md) for the version lifecycle and the difference
between peer checks and independent reviews.

## Go deeper

These links explain the review checkpoints, versions, records, and project positioning.

- [How a method change moves](workflow.md) shows where each checkpoint sits.
- [Change versions](versions.md) explains candidate snapshots, review rounds,
  and finalization evidence.
- [Records and data model](../reference/records.md) shows the record field
  locations.
- [Positioning and borrowed practices](positioning.md) explains the design
  stance, related work, and what the review design borrows.
- [Skills and ownership](../reference/skills.md) identifies the review and
  supporting skills.
- [Glossary and statuses](../reference/glossary.md) defines the allowed lifecycle
  transitions and user gates.
- The [method-review skill](../../.agents/skills/method-review/SKILL.md) defines
  the criteria and output.
- The [review sections reference](../../.agents/skills/method-docs/references/review-sections.md)
  defines where findings and verdicts are stored.
