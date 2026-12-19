---
name: method-revisions
description: Use when creating, revising, approving, implementing, finalizing, or reporting a method revision; writing structured experiment briefs; running pre-approval and finalization reviews; or synchronizing the current method description, literature positioning, and results.
---

# Method revisions

Load this skill before creating or changing a method, approving or implementing a
revision, updating a revision report, or finalizing a revision.

## Request triage

If a request is vague but appears to propose a method or method change, stop before
creating a record and ask:

- is this a **new method piece** (a new method or component) or a revision of an
  existing method?
- if it is a new piece, should it stand alone or be composed into an existing
  method? Which parent?

A new piece is a new method unit with `kind: component` or `kind: method`. If it is
composed into an existing method, the revision can target both the new piece and
the parent whose composition changes. The first revision of a new piece starts the
provisional method. Do not silently create a new method unit when the user meant
to revise an existing one.

## Core model

- A method revision is the record of one proposed change to a method.
- The revision record carries the proposal, its status and status history, its
  literature rationale, and a structured list of experiment briefs.
- The current method view is separate: `description.md`,
  `literature_positioning.md`, and `results.md`. It changes only when a revision
  is finalized.
- The first revision creates a provisional method. `current_revision` is unset
  until that revision is finalized.
- An experiment brief is a short, stable-ID summary inside the revision. It is not
  an experiment record; detailed design creates the experiment record.
- The revision report is a living attachment, updated after each experiment is
  analysed.
- A revision may add new claims or retire existing ones in the method's
  `motivation.md`. Record the change with a status-history event; the
  pre-approval review checks it and the user approves the revision with that
  claim change.

## Files and templates

Use the layout and record references in `method-docs`. Revisions are global
records: the revision lives at `docs/revisions/<revision-id>/revision.md`, with
`report.md` beside it. The method's history is the set of revisions whose
`methods` list contains that method.

Start from
`method-docs/assets/templates/method-revision.md` and
`method-docs/assets/templates/revision-report.md`. The method directory uses the
method-unit, motivation, literature-positioning, and results templates.

## Experiment briefs

- Give every brief a stable id, a title, at least one claim, a question, and
  expected evidence.
- The id becomes the experiment id when detailed design starts. The experiment
  record reuses it and links back to this revision.
- A brief is planning content inside the revision, not a separate record and not
  a status-bearing object. Do not create an experiment file during proposal
  drafting.
- Keep the briefs focused on what would test the revision's claims. The reviewer
  checks that they are sufficient and feasible.

## Current view and finalization

- The first revision creates its method units as provisional; leave
  `current_revision` unset until the first revision is finalized.
- A method unit's `current_revision` must name a finalized revision that includes
  that method.
- At finalization, synchronize `description.md`, `literature_positioning.md`,
  `results.md`, and `current_revision` together. Do not update the current
  description or positioning during the active revision.
- Claim status and evidence update when experiments are analysed; they are not
  frozen with the current view.
- `current_revision` does not create a new claim register; the method motivation
  remains the live claim record across revisions.
- Add the finalization review to the revision report before asking the user to
  finalize. Resolve or explicitly decline every blocking finding first.

## Implementation

- Implement only after user approval. Follow the project's scientific Python and
  testing standards; ask before adding a dependency or replacing an existing
  tool.
- The approved revision and its experiment briefs are frozen. If implementation
  reveals that the method must change, stop and propose a new revision.
- The design review uses the code-review checklist for the implemented method
  code. If the revision has no experiments, the finalization review covers the
  final code state.
- Ending an experiment's design loop approves the design only. Implementation and
  execution of that experiment require explicit user requests under
  `experiment-execution`.

## Contribution and novelty

Every revision record includes a `Contribution and novelty` section. State the
contribution type, closest prior work, specific delta, scientific question, and
what would be learned even if the method does not win. The independent review
checks whether this is an honest methodological, theoretical, empirical,
benchmark/data, or application contribution.

## Status ladder and gates

`proposed -> approved -> implemented -> finalized`

- Approval is an explicit user decision. Do not implement the method change before
  the user approves it.
- The method change must be implemented before detailed experiment design begins.
- Finalization is an explicit user decision. Only then update the current method
  view and set `current_revision`.
- A revision may move to `rejected` or `deferred` from `proposed`, `approved`, or
  `implemented`; those states are terminal. A later attempt is a new revision.
- Rejected or deferred revisions remain in the history and never update the
  current method view.
- After approval, treat the revision proposal and experiment briefs as frozen.
  Only status and status history may change; any substantive change is a new
  revision.

## Review gates

- Before asking the user to approve a revision, start a fresh reviewer with the
  `method-review` skill. Use a fresh context, not a forked conversation, and do
  not share the author's reasoning.
- Give the reviewer the revision record, contribution statement, experiment
  briefs, current method view, code references, and verified literature. Require
  it to check methodological and code correctness, simplicity, novelty, and
  naming.
- Record the reviewer's structured summary in `pre_approval_review`, and its
  findings in the revision record under `## Pre-approval review`, then add an
  `### Author response` subsection. Resolve or explicitly decline every blocking
  finding. The review also checks new or retired claims. Rerun the review if the
  changes are substantial.
- Only after the review and responses are complete, ask the user to approve.
- Before asking the user to finalize a revision, run a fresh review and record
  its summary in the revision report's `finalization_review`, with findings under
  `## Finalization review`. Check the report, claims, evidence, current method
  view, and contribution statement. Use the `references/code-review.md` checklist
  for the final code state. Confirm that the confirmatory analysis approved in
  each executed experiment was covered by its pre-run code review. Record the
  response and resolve blockers before the finalization gate.

## Boundaries

- Use `literature-review` for search, verification, BibTeX, and literature
  rationale.
- Use `method-review` as the independent reviewer; the reviewer does not edit the
  record or approve the revision.
- Use `experiment-design` for detailed experiment design and the experiment
  approval gate.
- Use `experiment-execution` for implementation, running, analysis, and the
  experiment report.
- Use `method-docs` for the record contract, templates, references, and validation.
- Use the read-only `method-docs` views before editing: `context` for current
  state, `schema` for one record's exact fields, and `packet` before a review.
- Create a new revision shell with `method-docs new revision --id ... --method
  ... --title "..."`; it creates `revision.md` and its `report.md` at status
  `proposed` only.
- Do not create experiment records or run experiments from this skill.
- Do not update the current method view before finalization.

## Workflow

1. Triage the request. Ask whether it is a new method piece or a revision when the
   scope is unclear.
2. Create or revise the method revision record, its contribution statement, and
   its experiment briefs.
3. Run the independent pre-approval review, record the findings and author
   response, and resolve or decline every blocking finding.
4. Ask the user to approve the revision. Stop until approved.
5. Implement the approved method change.
6. Design and execute experiments through `experiment-design` and
   `experiment-execution`. Ending the design loop approves the design only;
   implementation and execution require separate user requests.
7. Keep the living revision report current after each experiment analysis, using
   the report produced by `experiment-execution`. The experiment skill updates
   claim evidence; this skill updates the revision report. Link experiment
   records, report manifests, and relevant curated assets with Markdown instead
   of copying their contents.
8. Run the independent finalization review, record the findings and response, and
   resolve or decline every blocking finding.
9. On explicit user instruction, finalize the revision: set the status,
   synchronize the current method view, and set `current_revision`.

Detailed schema and templates are owned by `method-docs`.

For the human workflow overview, see
[docs/guide/workflow.md](../../../docs/guide/workflow.md).
