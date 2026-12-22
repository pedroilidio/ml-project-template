---
name: method-changes
description: Use when creating, revising, approving, implementing, finalizing, or reporting a method change; writing structured experiment briefs; running pre-approval and finalization reviews; or synchronizing the current method description, literature positioning, and results.
---

# Method changes

Load this skill before creating or changing a method, approving or implementing a
change, updating a change report, or finalizing a change.

## Request triage

If a request is vague but appears to propose a method or method change, stop before
creating a record and ask:

- is this a **new method piece** (a new method or component) or a change of an
  existing method?
- if it is a new piece, should it stand alone or be composed into an existing
  method? Which parent?

A new piece is a new method unit with `kind: component` or `kind: method`. If it is
composed into an existing method, the change can target both the new piece and
the parent whose composition changes. The first change of a new piece starts the
provisional method. Do not silently create a new method unit when the user meant
to revise an existing one.

## Core model

- A method change is one intended contribution to one or more methods. It has
  one primary claim or primary decision; secondary claims are linked explicitly.
  Changing the primary claim, estimand, or primary comparison starts a new
  change.
- A change has versions. A version is a formal snapshot of method, design, code,
  and evidence at a Git commit. Draft iterations are unnumbered.
- One active change is allowed per affected method. Distinct methods may proceed
  in parallel; claims do not create locks.
- The change record carries the proposal, its status and status history, its
  literature rationale, and a structured list of experiment briefs.
- The current method view is separate: `description.md`,
  `literature_positioning.md`, and `results.md`. It changes only when a change
  is finalized.
- The first change creates a provisional method. `current_change` is unset
  until that change is finalized.
- An experiment brief is a short, stable-ID summary inside the change. It is not
  an experiment record; detailed design creates the experiment record.
- The change report is a living attachment, updated after each experiment is
  analysed.
- Formal versions live in `docs/changes/<change-id>/versions.yaml`; the active
  record describes the active candidate. The report may name its version.
- A change may add new claims or retire existing ones in the method's
  `motivation.md`. Record the change with a status-history event; the
  pre-approval review checks it and the user approves the change with that
  claim change.

## Files and templates

Use the layout and record references in `method-docs`. Changes are global
records: the change lives at `docs/changes/<change-id>/change.md`, with
`report.md` beside it. The method's history is the set of changes whose
`methods` list contains that method.

Start from
`method-docs/assets/templates/method-change.md` and
`method-docs/assets/templates/change-report.md`. The method directory uses the
method-unit, motivation, literature-positioning, and results templates.

## Experiment briefs

- Give every brief a stable id, a title, at least one claim, a question, and
  expected evidence.
- The id becomes the experiment id when detailed design starts. The experiment
  record reuses it and links back to this change.
- A brief is planning content inside the change, not a separate record and not
  a status-bearing object. Do not create an experiment file during proposal
  drafting.
- Keep the briefs focused on what would test the change's claims. The reviewer
  checks that they are sufficient and feasible.

## Versions, reviews, and gates

- Drafts use automated checks, the author's self-audit, and one non-independent
  peer check. The peer check is advisory, never a gate or official review.
- Record a numbered version only when it is a candidate for an independent
  review or user gate. Use `method-docs version record` after the user commits
  the candidate content. The version entry names the commit and records
  `change_class`; its `state` follows the candidate lifecycle.
- A version changing the approved method, design, or confirmatory analysis must
  be re-reviewed and re-approved. Results remain tied to the version that
  produced them. A new version does not inherit old results automatically.
- Each required gate gets one fresh independent review of the frozen candidate.
  A blocker-only fix may get one delta verification. A change to primary
  claim/estimand/comparison or evaluation scope requires a full review; a
  primary identity change requires a new change.
- Method, design, and confirmatory-analysis changes need user gates.
  Implementation-equivalent fixes, tests, and presentation edits need tests or
  code review only. A method-only finalization needs an explicit user waiver
  when no experiment evidence exists.
- One active change per affected method. Do not open a new change while a prior
  change for that method has an unrun primary experiment unless the user
  explicitly defers it.

## Current view and finalization

- The first change creates its method units as provisional; leave
  `current_change` unset until the first change is finalized.
- A method unit's `current_change` and `current_version` must name a finalized
  version that includes that method. A new candidate does not move the view.
- At finalization, synchronize `description.md`, `literature_positioning.md`,
  `results.md`, `current_change`, and `current_version` together. Do not update the
  current description or positioning during the active change. When the user
  finalizes through the DSH Workflow gate, the transition sets the pointers and
  the agent is asked to synchronize the prose immediately afterward; the sync is
  still required before reporting finalization complete.
- Claim status and evidence update when experiments are analysed; they are not
  frozen with the current view.
- `current_change` does not create a new claim register; the method motivation
  remains the live claim record across changes.
- Add the finalization review to the change report before asking the user to
  finalize. Resolve or explicitly decline every blocking finding first.

## Implementation

- Implement only after user approval. Follow the project's scientific Python and
  testing standards; ask before adding a dependency or replacing an existing
  tool.
- The approved change and its experiment briefs are frozen. If implementation
  reveals that the method must change, stop and propose a new candidate version;
  if the primary claim/decision changes, propose a new change.
- The design review uses the code-review checklist for the implemented method
  code. If the change has no experiments, the finalization review covers the
  final code state.
- Ending an experiment's design loop approves the design only. Implementation and
  execution of that experiment require explicit user requests under
  `experiment-execution`.

## Contribution and novelty

Every change record includes a `Contribution and novelty` section. State the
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
  view and set `current_change`; the DSH Workflow finalization gate or the
  user-only `method-docs transition finalize` command records the decision,
  version state, and pointers.
- A change may move to `rejected` or `deferred` from `proposed`, `approved`, or
  `implemented`; those states are terminal. A later attempt is a new version if
  the change identity is unchanged, or a new change if the primary claim/decision
  changes. The user can record either terminal decision through the DSH Workflow
  gate or the user-only `method-docs transition reject|defer` command with a
  required reason. The active version is closed with the change; the current
  method view is never changed.
- Rejected or deferred changes remain in the history and never update the
  current method view.
- After approval, treat the change proposal and experiment briefs as frozen.
  A substantive change is a new candidate version.

## Review gates

- Before asking the user to approve a change, start a fresh reviewer with the
  `method-review` skill. Use a fresh context, not a forked conversation, and do
  not share the author's reasoning.
- Give the reviewer the change record, contribution statement, experiment
  briefs, current method view, code references, and verified literature. Require
  it to check methodological and code correctness, simplicity, novelty, and
  naming.
- Record the reviewer's structured summary in `pre_approval_review`, and its
  findings in the change record under `## Pre-approval review`, then add an
  `### Author response` subsection. Resolve or explicitly decline every blocking
  finding. The review also checks new or retired claims. Rerun the review if the
  changes are substantial.
- Only after the review and responses are complete, ask the user to approve.
- A first-gate approval can be recorded through the DSH Workflow approval
  action or the user-only `method-docs transition approve` command. Do not run
  that approval transition yourself; the independent review and the user's
  explicit decision remain separate. The transition validates the review
  prerequisites and writes only the approval status/history and active version
  state.
- A terminal rejection or deferral is also a user decision. Do not run the
  `transition reject|defer` commands on your own; the user's explicit decision
  and required reason belong in the record. The transition writes the status
  history and, when present, the active version's terminal state; it never
  changes the current method view.
- The design-loop and finalization gates can also be recorded through the DSH
  Workflow page or the user-only `transition approve-design` and
  `transition finalize` commands. Do not invoke those commands yourself. The
  design gate requires a ready design review and approves the experiment design
  only. The finalization gate requires the review/evidence preconditions and
  sets the change, version, and current-view pointers; the current-view prose
  follows as a separate agent sync step.
- Before asking the user to finalize a change, run a fresh review and record
  its summary in the change report's `finalization_review`, with findings under
  `## Finalization review`. Check the report, claims, evidence, current method
  view, and contribution statement. Use the `references/code-review.md` checklist
  for the final code state. Confirm that the confirmatory analysis approved in
  each executed experiment was covered by its pre-run code review. Record the
  response and resolve blockers before the finalization gate.

## Boundaries

- Use `literature-review` for search, verification, BibTeX, and literature
  rationale.
- Use `method-review` as the independent reviewer; the reviewer does not edit the
  record or approve the change.
- Use `experiment-design` for detailed experiment design and the experiment
  approval gate.
- Use `experiment-execution` for implementation, running, analysis, and the
  experiment report.
- Use `method-docs` for the record contract, templates, references, and validation.
- Use the read-only `method-docs` views before editing: `context` for current
  state, `schema` for one record's exact fields, and `packet` before a review.
- Use `method-docs outline` and `method-docs show --section` for lazy reads, and
  `method-docs recent` for recent changes. Keep section summaries short; the
  reader caps them at 200 characters.
- Create a new change shell with `method-docs new change --id ... --method
  ... --title "..." --primary-claim ...` or `--primary-decision ...`; it creates
  `change.md` and its `report.md` at status `proposed` only. Add secondary claims
  with `--secondary-claim`.
- Record a committed candidate with `method-docs version record`; inspect with
  `method-docs version list/show` and diff versions with `method-docs version
  diff`.
- Do not create experiment records or run experiments from this skill.
- Do not update the current method view before finalization.

## Workflow

1. Triage the request. Ask whether it is a new method piece or a change when the
   scope is unclear.
2. Create or revise the method change record, its primary claim/decision, its
   contribution statement, and its experiment briefs. Each candidate version has
   one primary claim/decision; primary identity changes start a new change.
3. Run the independent pre-approval review, record the findings and author
   response, and resolve or decline every blocking finding.
4. Ask the user to approve the change. Stop until approved.
5. Implement the approved method change.
6. Design and execute experiments through `experiment-design` and
   `experiment-execution`. Ending the design loop approves the design only;
   implementation and execution require separate user requests.
7. Keep the living change report current after each experiment analysis, using
   the report produced by `experiment-execution`. The experiment skill updates
   claim evidence; this skill updates the change report. Link experiment
   records, report manifests, and relevant curated assets with Markdown instead
   of copying their contents.
8. Run the independent finalization review, record the findings and response, and
   resolve or decline every blocking finding.
9. On explicit user instruction, finalize the change: set the status,
   synchronize the current method view, and set `current_change`.

Detailed schema and templates are owned by `method-docs`.

For the human workflow overview, see
[docs/guide/workflow.md](../../../docs/guide/workflow.md).
