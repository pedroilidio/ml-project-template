# Method change

File: `docs/changes/<change-id>/change.md`

The change record is the method change object. Its report is a separate
living attachment at `report.md`.

| Field | Requirement |
| --- | --- |
| `type` | `method_change` |
| `methods` | Non-empty list of method-unit ids |
| `primary_claim` | Claim id that gives the change its identity; exactly one of this or `primary_decision` |
| `primary_decision` | The decision the change is intended to settle; exactly one of this or `primary_claim` |
| `secondary_claims` | Optional other claim ids affected by the same change |
| `status` | `proposed`, `approved`, `implemented`, `finalized`, `rejected`, or `deferred` |
| `status_history` | Time-ordered events; the last status matches `status` |
| `experiment_briefs` | Optional list of structured experiment briefs |
| `pre_approval_review` | Optional structured review summary; required once the change is approved |

The status ladder for accepted work is:

`proposed -> approved -> implemented -> finalized`

A change may also move to `rejected` or `deferred` from `proposed`, `approved`,
or `implemented`; those states are terminal. A later attempt is a new change.

Each experiment brief has a stable id, title, non-empty claim list, question, and
expected evidence. Brief ids are the future experiment ids. A brief is planning
content; it has no separate status or record until detailed design starts.

The change has one primary claim or primary decision. Secondary claims are
linked explicitly. Experiment briefs may name several claims; the primary claim
must still be a claim from one of the change's methods when present. Versions
are recorded in the sibling `versions.yaml` manifest; see `versions.md`.

| Experiment brief field | Requirement |
| --- | --- |
| `id` | Stable experiment id; unique within the change |
| `title` | Human-readable brief title |
| `claims` | Non-empty list of claim ids from the change's methods |
| `question` | The question the experiment asks |
| `expected_evidence` | What would count as supporting or contradicting evidence |

The body includes:

- `Contribution and novelty`: contribution type, closest prior work, specific
  delta, scientific question, and expected learning;
- `Literature rationale`: the change-specific comparison with prior work;
- `Pre-approval review` with an `Author response`, once the independent review is
  complete.

The verdict, reviewer, and date are in the frontmatter summary; the findings and
author response stay in the body.

The matching `## Pre-approval review` body section and its `### Author response`
are required when the review summary is present.

Before user approval, the review must be complete and blocking findings resolved
or explicitly declined. After approval, treat the proposal content and
experiment briefs as frozen; only status and status history change. A finalized
change must have a report. A method's `current_change` must point to a
finalized change that includes that method.
