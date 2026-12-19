# Method revision

File: `docs/revisions/<revision-id>/revision.md`

The revision record is the method revision object. Its report is a separate
living attachment at `report.md`.

| Field | Requirement |
| --- | --- |
| `type` | `method_revision` |
| `methods` | Non-empty list of method-unit ids |
| `status` | `proposed`, `approved`, `implemented`, `finalized`, `rejected`, or `deferred` |
| `status_history` | Time-ordered events; the last status matches `status` |
| `experiment_briefs` | Optional list of structured experiment briefs |
| `pre_approval_review` | Optional structured review summary; required once the revision is approved |

The status ladder for accepted work is:

`proposed -> approved -> implemented -> finalized`

A revision may also move to `rejected` or `deferred` from `proposed`, `approved`,
or `implemented`; those states are terminal. A later attempt is a new revision.

Each experiment brief has a stable id, title, non-empty claim list, question, and
expected evidence. Brief ids are the future experiment ids. A brief is planning
content; it has no separate status or record until detailed design starts.

| Experiment brief field | Requirement |
| --- | --- |
| `id` | Stable experiment id; unique within the revision |
| `title` | Human-readable brief title |
| `claims` | Non-empty list of claim ids from the revision's methods |
| `question` | The question the experiment asks |
| `expected_evidence` | What would count as supporting or contradicting evidence |

The body includes:

- `Contribution and novelty`: contribution type, closest prior work, specific
  delta, scientific question, and expected learning;
- `Literature rationale`: the revision-specific comparison with prior work;
- `Pre-approval review` with an `Author response`, once the independent review is
  complete.

The verdict, reviewer, and date are in the frontmatter summary; the findings and
author response stay in the body.

The matching `## Pre-approval review` body section and its `### Author response`
are required when the review summary is present.

Before user approval, the review must be complete and blocking findings resolved
or explicitly declined. After approval, treat the proposal content and
experiment briefs as frozen; only status and status history change. A finalized
revision must have a report. A method's `current_revision` must point to a
finalized revision that includes that method.
