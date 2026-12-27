# Glossary and lifecycle

This page defines the recurring terms and the allowed lifecycle transitions.
The exact field values are generated in [status-values.md](status-values.md).

## Terms

These definitions cover the method, change, version, review, and claim vocabulary.

- **Method unit** — a method or component that has its own record and current
  view. A component can be composed into a parent method.
- **Current method view** — the accepted `description.md`,
  `literature_positioning.md`, and `results.md` of a method. It changes only at
  change finalization.
- **Method motivation** — `motivation.md`, the method's live register of claims,
  statuses, and evidence. It updates when an experiment is analysed.
- **Claim** — a gap, limitation, research question, or objective that the method
  addresses. A claim has a status, an evidence outcome, and a status history.
- **Method change** — the stable record for one intended contribution to one or
  more method units. It has one primary claim or primary decision, optional
  secondary claims, and one or more versions. Its experiment briefs are planning
  content; its report is a living attachment.
- **Version** — a formal snapshot of a change at a Git commit. Draft iterations
  are unnumbered. A version is numbered only when it becomes a candidate for an
  independent review or user gate.
- **Peer check** — a non-independent advisory check. It is never a gate or
  official review.
- **Experiment brief** — a stable-id summary inside a change. Its id becomes the
  experiment id when detailed design starts.
- **Experiment** — the detailed design, reviews, execution record, and report for
  one brief.
- **Change report** — the living report attached to a change, updated after
  each analysed experiment.
- **Current change / version** — the finalized version a method unit points at
  through `current_change` and `current_version`. A provisional method has no
  current change.
- **Primary claim or decision** — the identity of a change. Changing it starts a
  new change; changing method, design, or analysis details creates a new version.
- **Independent review** — a check by a fresh reviewer context. It is advisory;
  the user remains the approver.
- **Review summary** — the structured `reviewer`, `verdict`, and `reviewed_at`
  frontmatter on a reviewed record. Findings and the author response live in the
  body.
- **User gate** — an explicit user decision: approve a change, end the design
  loop, or finalize a change.
- **Execution authorization** — a user request to implement or run an
  experiment. It is separate from ending the design loop.

## Change lifecycle

The allowed change transitions are:

| From | Allowed next |
| --- | --- |
| `proposed` | `approved`, `rejected`, `deferred` |
| `approved` | `implemented`, `rejected`, `deferred` |
| `implemented` | `finalized`, `rejected`, `deferred` |
| `finalized` | none |
| `rejected` | none |
| `deferred` | none |

A rejected or deferred change stays in history. A later attempt is a new version
when the primary claim/decision is unchanged; a change of primary claim, estimand,
or primary comparison starts a new change. The current method view changes only
when a version is `finalized`.

## Version lifecycle

A version's `state` is one of (see [Change versions](../guide/versions.md)):

| From | Allowed next |
| --- | --- |
| `candidate` | `approved`, `rejected`, `deferred` |
| `approved` | `implemented`, `rejected`, `deferred` |
| `implemented` | `finalized`, `rejected`, `deferred` |
| `finalized` | `superseded` |
| `rejected` | none |
| `deferred` | none |
| `superseded` | none |

Versions are formal snapshots at Git commits. Draft iterations do not have
version numbers. The change's `active_version` follows the candidate lifecycle;
the current method view follows a finalized version.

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

Claim statuses and evidence update through status-history events as experiments are analysed.

Claim status values are in [status-values.md](status-values.md). A change may
add claims, or retire claims that are no longer pursued, in `motivation.md` with
a status-history event. A tested claim requires a non-`none` evidence outcome.
The loader enforces the last claim status/evidence and time order; the workflow
and reviews enforce the scientific meaning.

## Where the rules live

These links point to the workflow, review, status, and procedural contracts.

- Workflow and user gates: [How a method change moves](../guide/workflow.md).
- Review criteria: [Reviews and gates](../guide/reviews.md).
- Status values: [status-values.md](status-values.md).
- Procedural contract: [method-docs references](../../.agents/skills/method-docs/references/layout.md).
