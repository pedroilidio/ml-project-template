# Glossary and lifecycle

This page defines the recurring terms and the allowed lifecycle transitions.
The exact field values are generated in [status-values.md](status-values.md).

## Terms

- **Method unit** — a method or component that has its own record and current
  view. A component can be composed into a parent method.
- **Current method view** — the accepted `description.md`,
  `literature_positioning.md`, and `results.md` of a method. It changes only at
  revision finalization.
- **Method motivation** — `motivation.md`, the method's live register of claims,
  statuses, and evidence. It updates when an experiment is analysed.
- **Claim** — a gap, limitation, research question, or objective that the method
  addresses. A claim has a status, an evidence outcome, and a status history.
- **Method revision** — the proposal record for one change to one or more method
  units. Its experiment briefs are planning content; its report is a living
  attachment.
- **Experiment brief** — a stable-id summary inside a revision. Its id becomes the
  experiment id when detailed design starts.
- **Experiment** — the detailed design, reviews, execution record, and report for
  one brief.
- **Revision report** — the living report attached to a revision, updated after
  each analysed experiment.
- **Current revision** — the finalized revision a method unit points at through
  `current_revision`. A provisional method has no current revision.
- **Independent review** — a check by a fresh reviewer context. It is advisory;
  the user remains the approver.
- **Review summary** — the structured `reviewer`, `verdict`, and `reviewed_at`
  frontmatter on a reviewed record. Findings and the author response live in the
  body.
- **User gate** — an explicit user decision: approve a revision, end the design
  loop, or finalize a revision.
- **Execution authorization** — a user request to implement or run an
  experiment. It is separate from ending the design loop.

## Revision lifecycle

The allowed revision transitions are:

| From | Allowed next |
| --- | --- |
| `proposed` | `approved`, `rejected`, `deferred` |
| `approved` | `implemented`, `rejected`, `deferred` |
| `implemented` | `finalized`, `rejected`, `deferred` |
| `finalized` | none |
| `rejected` | none |
| `deferred` | none |

A rejected or deferred revision stays in history. A later attempt is a new
revision. The current method view changes only on `finalized`.

## Experiment lifecycle

The allowed experiment transitions are:

| From | Allowed next |
| --- | --- |
| `designing` | `approved`, `failed`, `abandoned` |
| `approved` | `implemented`, `designing`, `failed`, `abandoned` |
| `implemented` | `executed`, `designing`, `failed`, `abandoned` |
| `executed` | `analysed` |
| `analysed` | none |
| `failed` | none |
| `abandoned` | none |

The return to `designing` is the design-reentry path: the approved design no
longer fits, so the experiment returns to design, repeats design review, and
repeats the user design gate. A failed or abandoned experiment stays in history;
it is not marked executed or analysed.

## Claim lifecycle

Claim status values are in [status-values.md](status-values.md). A revision may
add claims, or retire claims that are no longer pursued, in `motivation.md` with
a status-history event. A tested claim requires a non-`none` evidence outcome.
The loader enforces the last claim status/evidence and time order; the workflow
and reviews enforce the scientific meaning.

## Where the rules live

- Workflow and user gates: [How a method change moves](../guide/workflow.md).
- Review criteria: [Reviews and gates](../guide/reviews.md).
- Status values: [status-values.md](status-values.md).
- Procedural contract: [method-docs references](../../.agents/skills/method-docs/references/layout.md).
