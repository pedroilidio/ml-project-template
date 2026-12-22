# Later-gate rules: design loop and finalization

Status: **implemented**. Option A was selected for finalization. The design-loop
and finalization user gates are wired into the page and the transition
writer.

The rules follow the lifecycle rules in
`.agents/skills/method-changes/SKILL.md`, the review gates in
`.agents/skills/method-review/SKILL.md`, the experiment gates in
`.agents/skills/experiment-design/SKILL.md`, and the record contract in
`.agents/skills/method-docs/`.

## Scope

The page exposes only the two later **user decisions**:

1. **End the design loop** for one experiment.
2. **Finalize** an implemented change.

The following remain agent/executor-owned and are not gate buttons in this
proposal: method implementation, experiment implementation, experiment
execution and analysis, code review, design/code/finalization review recording,
and report updates. Their status markers can become meaningful only through the
documented agent workflow.

## Design-loop gate

**Purpose.** Record that the user ends an experiment's design loop and approves
its design. This approves the design only; implementation and execution still
require separate explicit user requests.

**Target.** One experiment record whose status is `designing`.

**Command and host action.** Proposed user command:

```bash
method-docs transition approve-design --experiment <experiment-id> \
  [--note "<reason>"] --json
```

The host route would accept `action: "approve-design"` plus `experiment` instead
of `change`. It remains owner-only and same-origin, and resolves the repository
from the bound session as it does today.

**Preconditions checked before writing.**

- The experiment exists and its status is `designing`.
- Its `design_review` summary exists and has verdict `ready`. The loader already
  requires the `## Design review` body section and its `### Author response`.
- The linked change is `implemented` or `finalized`, and the experiment's
  `change_version` names a valid `approved`, `implemented`, or `finalized`
  version when the change has a manifest. The loader already enforces these; the
  transition re-checks them for a useful failure message.
- No code-review requirement is added here. The pre-run code review belongs to
  the later execution checkpoint.

**Writes.** Append an `approved` event to the experiment's `status_history` and
set the experiment to `approved`. The event carries the optional note or a
default design-gate note. No change record, version manifest, report, claim, or
current method view is changed.

**Idempotency and errors.** A repeated request while the experiment is
`approved`, with a ready design review, is a no-op. An experiment later in the
execution path (for example `implemented`, `executed`, or `analysed`) returns an
error rather than creating a second design approval. `failed` and `abandoned`
experiments cannot be approved by this gate.

**UI placement.** Full page, **Methods → Experiments**, on each eligible
experiment row. The action is **End design loop** and opens a confirmation
dialog showing the design-review readiness. It records the design approval
only; it does not add an “and implement” variant. The Workflow tab stays
change-scoped and does not gain experiment controls.

## Finalization gate

**Purpose.** Record that the user finalizes an implemented change. This is the
user decision that allows the current method view to move to the change's active
version.

**Target.** One change with status `implemented`, its active version
`implemented`, and a version manifest.

**Command and host action.** Proposed user command:

```bash
method-docs transition finalize --change <change-id> \
  [--version <version-id>] [--note "<reason>"] \
  [--evidence-waiver "<reason>"] --json
```

The host route would accept `action: "finalize"` with the change/version fields
and an optional evidence waiver. It remains owner-only and same-origin.

**Preconditions checked before writing.**

- The change is `implemented` and its active version is `implemented`.
- The active version is named by `--version` when that argument is supplied.
- The change has a report. For `method`, `design`, and `analysis` versions, the
  report's `finalization_review` summary must be recorded with verdict `ready`
  and must name the active version. If the manifest also records version-scoped
  `finalization` reviews, the latest one must be `ready`.
- For `implementation` and `presentation` versions, a `code` review is required
  (matching current document validation), and no finalization-review summary is
  required.
- For `method`, `design`, and `analysis` versions, the active version must have
  at least one `evidence` experiment or an explicit `evidence_waiver`. Evidence
  experiments must belong to the change and active version and be `analysed`.
  The waiver is user-supplied prose and is stored in the version's existing
  `evidence_waiver` field. It is required when evidence is empty and is not used
  when evidence is present.
- The loader's existing author-response and review-section checks remain in
  force. The transition does not judge the quality of a review; it enforces the
  structured readiness and review-record preconditions.

**Writes.** In one validated transaction, append a `finalized` event to the
change's `status_history`, set the change to `finalized`, set the active
version's state to `finalized`, record `finalized_at`, and set
`current_change`/`current_version` on every method unit listed by the change,
plus record `evidence_waiver` when one is supplied. The UI then sends the
current-view synchronization request described under Option A below.

**Idempotency and errors.** A repeated request on a finalized change is a no-op.
A change not in `implemented` cannot be finalized. Rolling back must restore the
change, manifest, and every touched method-unit or current-view file if
validation fails.

**UI placement.** Full page, **Focus** context for the selected implemented
change. The action is **Finalize change** and opens a dialog showing the
finalization-review readiness and either evidence or the required waiver field.
The Workflow tab stays change-scoped and does not gain finalization controls.

## Current-view content synchronization

The gate records the user's decision and moves the current method pointers. The
actual prose in `description.md`, `literature_positioning.md`, and `results.md`
is authored content and cannot be inferred safely by the transition.

- **Option A (selected and implemented).** The finalization transition records the gate,
  status, version, and method pointers atomically. It then sends a separate
  “synchronize the current method view” request to the bound conversation,
  mirroring the existing approval-then-implementation pattern. The UI reports
  that the sync was requested; the agent updates and validates the three
  current-view files. This matches the workflow guide's separate **Sync** step
  and keeps the plugin out of prose authorship. The risk is a brief interval
  where pointers name the finalized version while the prose is still being
  updated.
- **Option B (strict atomicity).** The agent stages the proposed current-view
  files before the user finalizes, and the finalization transition replaces them
  together with status, version, and pointers. This matches the “synchronize
  together” wording in the method-changes skill, but requires a new staging
  convention, review of the staged content, and rollback rules for the staged
  files.

Option A is implemented: the UI records the finalization gate and immediately
sends the separate current-view synchronization request to the bound
conversation. Option B remains an alternative if strict atomic content sync is
needed later.

## Decisions recorded

- Finalization uses **Option A**.
- The finalization preconditions are the report summary matching the active
  version for method/design/analysis, any version-scoped finalization reviews,
  and a code review for implementation/presentation.
- The evidence waiver is required only when evidence is empty.
- The UI exposes **End design loop** under Methods → Experiments and
  **Finalize change** in the full page Focus context; the Workflow tab remains
  change-scoped.
