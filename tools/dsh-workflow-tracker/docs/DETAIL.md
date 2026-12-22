# Method workflow tracker

Method workflow tracker adds a Work-first **Method workflows** full page and two
conversation surfaces: a **Workflow** right-sidebar tab and a workflow update
card below the latest completed answer in a chat. The full page is the Workflow
tab in DSH's native fullscreen state and reads the same validated workflow view as
the docked tab. The page context and the conversation surfaces can record the
user's explicit first-gate approval and terminal reject/defer decisions; the
full page also records the design-loop and finalization user gates. The remaining
agent-owned lifecycle stages stay agent/CLI work.

The page does not implement methods, run experiments, or record agent-owned
review events. Independent reviews remain agent-owned evidence; the transitions
only record explicit user decisions after checking those records. The documented
agent workflow remains responsible for implementation, reviews, experiments, and
current-view text updates.

## Full-page views

The page has a left rail with four views:

- **Work** is the landing view. It shows a decision callout, counts for Methods,
  In flight, Waiting on you, and Completed, every in-flight change, completed
  changes with an All/Implemented/Finalized filter, rejected or deferred history
  under **Closed**, and every method. Repository `wip_warnings` are shown above
  the lists. An unversioned proposal remains visible with a clear unavailable
  gate label.
- **Decisions** lists every first-gate decision waiting on the user, keeps other
  in-flight changes visible, and shows the later lifecycle gates as read-only
  records. Each waiting change has a decision panel with links to Focus, the
  review, and the method.
- **Focus** shows the selected change: its primary claim or decision, version
  trail, seven-stage lifecycle rail, review detail, gate history, author-response
  pointer, structural notes, and links to the change record and manifest. The
  Rail/Review toggle keeps both views close.
- **Methods** shows a composition tree with Shared components and a method
  detail with Overview, Changes, Experiments, Claims, and Source tabs. The
  current-view description is read from the method's description file; counts
  and records come from the validated workflow view.

The seven-stage rail shows Draft, Pre-approval review, Approve method change,
Method implementation, Design, Execution, and Finalization. Review checkpoints
and user gates are marked. Recorded reviews come from the active version's
manifest. A change can be `proposed`, `approved`, `implemented`, `finalized`,
`rejected`, or `deferred`; closed changes keep their history and never move the
current method view. A proposed change without a formal version stays in the
page but cannot enter the approval transition.

The page does not fabricate missing records. **No current version**, **no
candidate version**, structural notes, missing review summaries, and unavailable
source files are shown as such. Source files, change records, and version
manifests open in DSH's native file viewer; the Methods Source tab keeps the file
list and the page does not embed its own text viewer. Source paths are restricted
to files referenced by the validated records. The first file opens a split file
pane when the sidebar can split; later files open as tabs in that pane. When
splitting is unavailable, DSH's normal active-pane placement is used.

Status, review, and evidence badges are colour-coded but always carry an icon and
text label. The page uses DSH theme tokens and keeps its styles scoped to the
plugin. It replaces the earlier two-column page: methods, changes, experiments,
claims, and source are now reached through Work, Focus, and Methods.

## Page actions and session binding

The page context shows the next first-gate decision for Work and Decisions, and
the selected change for Focus. When that change has a ready formal candidate, the
context uses the same gate card and confirmation dialog as the conversation
surfaces. **Approve and implement** and **Approve only** record the approval
through the owner-only transition route; **Approve and implement** then sends a
separate implementation request to the bound conversation. **Ask agent to revise**
and **Ask agent to implement** remain agent messages. **Reject** and **Defer**
open a confirmation dialog with a required reason and record the terminal change
status/history and, when present, the active version's terminal state; they do
not change the current method view. The full page also exposes **End design
loop** for a designing experiment with a ready design review, and **Finalize
change** for an implemented change. Finalization records the gate and method
pointers and then asks the agent to synchronize the current-view prose. All
other lifecycle stages remain read-only.

The page is the fullscreen state of the Workflow tab, so it starts bound to that
tab's session. The page reads that session's repository and labels the binding
in the context pane. Decision actions are enabled only while the page is bound to
the **current** on-screen conversation. If the on-screen conversation changes,
the page stops claiming the binding and disables gate and close actions; **Use
conversation** in the context pane rebinds to the current on-screen session. With
no bound conversation the page falls back to the configured default repository
and stays read-only for gate actions. There is no manual workspace selector.

The page has no duplicated title bar. DSH's right-sidebar fullscreen and collapse
controls maximize and minimize it; there is no custom minimize button. The left
rail carries the Work, Decisions, Focus, and Methods navigation plus **Refresh**.
The context pane carries the session binding.

The page reads the working tree when the fullscreen view opens, on **Refresh** in
the left rail, when it becomes visible after the displayed data is at least 30
seconds old, and after a user decision recorded from the page. It does not
poll. Method description summaries use the restricted source reader when a
method is selected. A failed refresh keeps the last good view and marks it
stale; a first load failure shows the reader diagnostic and a retry.

The page's default repository and optional Python interpreter are configurable in
DSH's plugin settings. A conversation's workspace takes precedence while it is
bound. The page is the fullscreen Workflow tab and does not switch workspaces
manually.

## Conversation surfaces

- **Workflow guide entry and tab.** The right-sidebar guide offers a Workflow
  entry. The opened tab has three internal modes: Decisions, Work, and Focus.
  Decisions lists the in-flight versioned changes awaiting review or approval;
  Work lists the changes in flight and the current method records; Focus shows
  the active change, its primary claim or decision, version trail, lifecycle
  rail, and review detail. The tab reads the repository of the active DSH
  session, not the configured default repository.
- **Turn-tail card.** A completed answer with closing text shows a workflow
  update card for the same session when a versioned change is in flight. The
  card is shown once for a given workflow state per session; **Not now** hides
  that state and leaves the Workflow tab available. A later state change can
  surface a new card. The card appears below the latest completed answer; an
  answer still in progress, or a turn that ends without closing answer text,
  does not displace the previous answer's card. The card is only rendered for
  the newest completed answered turn.
- **Gate actions.** Approve and implement, Approve only, Ask agent to revise,
  Ask agent to implement, Reject, and Defer. Approve and implement and Approve
  only first record the approval through the owner-only transition route.
  Approve only then stops; Approve and implement additionally sends a separate
  implementation request to the active agent session. Ask agent to revise and
  Ask agent to implement remain agent messages. Reject and Defer open a
  confirmation dialog with a required reason and record the terminal change
  status/history and, when present, the active version's terminal state; they do
  not change the current method view. The full page also exposes **End design
  loop** in Methods → Experiments and **Finalize change** in the Focus context of
  an implemented change; those gates are described below. The plugin records only
  these user decisions: first-gate approval, terminal reject/defer, design-loop
  end, and finalization. It does not implement the method, run experiments,
  record agent-owned review events, or perform other lifecycle stages. The modal
  says that the decision is recorded. The views refresh after the transition; a
  failure of only the separate implementation message
  leaves the approval recorded and is reported. One in-flight request per session
  and change disables further gate and revision actions across both surfaces and
  closes a second approval dialog; a direct approval caches its request until
  the records catch up, and an approve-and-implement request remains marked as
  an implementation request through the approved state. The approved state is
  described as “implementation not yet marked complete” rather than claiming
  implementation has not started. The request guard is cached in the browser
  tab's session storage for repeated page loads; a new tab starts without it,
  and the records remain authoritative.
- **What the review detail shows.** The latest version-scoped pre-approval
  review, its verdict and meta, non-blocking findings (or requested changes),
  version identity, and a link to the change record for the author response.
  The page review detail opens the record and manifest in its readonly source
  dialog; the conversation tab opens them in DSH's file viewer when available.
- **Gate readiness.** The effective pre-approval review is the active version's
  version-scoped review when one exists, and the change record's review summary
  otherwise. For method, design, and analysis versions, the active version must
  have a version-scoped pre-approval review. Approval is enabled only when the
  applicable review is ready and the change record's summary also records a
  ready verdict. A missing required version review, a version-scoped review
  without a ready summary, or a summary that disagrees is shown as an
  incomplete or recorded review and the gate remains paused. This matches the
  transition writer's review preconditions.
- **Empty states.** A session whose repository has no versioned change in flight
  shows an explanatory empty state and a link that opens the Workflow tab in
  fullscreen. A reader failure
  shows the error and a retry action. The conversation card omits itself on
  loading, errors, and empty results. The full page keeps completed changes and
  methods visible when nothing is in flight and shows empty bands for each list.

The tab refreshes its view every six seconds while its tab is visible and
provides a manual refresh control; hiding or collapsing the right sidebar pauses
the poll and returning to the tab refreshes it. The conversation card is read
when the relevant turn renders; it does not add another polling loop. The page
does not poll; it refreshes on visibility or focus after 30 seconds. Both
surfaces use DSH theme tokens and keep their styles scoped to the plugin.

The view and source reader both use the repository's method-docs loader, so
invalid records produce an error instead of a partial workflow. Only the current
working tree is read; no version snapshot is stored in the plugin. The version
manifest names the Git commits that hold formal snapshots.

## User decision transitions

The page context and the conversation surfaces call the host's authenticated
transition route, which runs:

```bash
method-docs transition approve --change <change-id> [--version <version-id>] --json
method-docs transition reject --change <change-id> --note "<reason>" [--version <version-id>] --json
method-docs transition defer --change <change-id> --note "<reason>" [--version <version-id>] --json
method-docs transition approve-design --experiment <experiment-id> [--note "<reason>"] --json
method-docs transition finalize --change <change-id> [--version <version-id>] \
  [--note "<reason>"] [--evidence-waiver "<reason>"] --json
```

The commands are also available for a user to run directly. They are user
decision commands, not agent tools: agents must not invoke them to approve or
close their own change. The DSH route requires an owner peer and accepts only an
authenticated same-origin JSON `POST`; the browser supplies the session id so the
repository comes from the same session/workspace resolution as the reader.

The writer validates that the change is `proposed`, that its active formal
version is a `candidate`, that the change's pre-approval review summary is ready,
that the latest version-scoped pre-approval review is ready when one is recorded,
and that a method/design/analysis version has one. It updates the change status
and appends the status-history event, and sets the active version's state to
`approved` and its `approved_at`, as one validated transaction. The documentation
tree is validated after the write; both files are restored if validation or a
write fails. A repeated request is idempotent. The command does not add a review
event, change the current method view, or record implementation, design, code, or
finalization gates.

Reject and defer close a `proposed`, `approved`, or `implemented` change
terminally. They require a non-empty reason in the status history and close the
active version with the same terminal state when a version manifest exists; an
unversioned proposal closes without a manifest. They never change the current
method view. The active version's prior `approved_at` is retained when the change
had already been approved. A repeated close request is idempotent, and one
terminal state cannot be changed to the other.

The design gate requires a `designing` experiment with a ready design review,
a linked change that is implemented or finalized, and a valid tested version when
the change is versioned. It sets the experiment to `approved` and writes only
that record; it approves the design only and does not start implementation or
execution. A repeated design-gate request is idempotent.

The finalization gate requires an `implemented` change and active version. For
method, design, and analysis versions it requires a ready finalization review in
the change report naming the active version, plus analysed experiment evidence or
an explicit evidence waiver; for implementation and presentation versions it
requires a ready code review. The transaction sets the change and version to
`finalized`, records `finalized_at`, sets `current_change`/`current_version` on
the affected method units, and records any waiver. It then sends the current-view
synchronization request to the agent; the prose update remains a separate agent
step.

The UI's Approve and implement action records the approval first and then sends
the separate implementation request. A failed implementation message does not
roll back the recorded approval. The UI never writes records itself.

## Limits and verification

This version does not show DSH workflow runs, Git history, or infer gate
readiness from an advisory peer check. It shows gate readiness only from the
formal review and manifest records. Source text is read only for files referenced
by the validated workflow view; it is not a general repository editor. The
transition CLI remains a same-user command; the owner-only route is the supported
UI path and the commands are not exposed as agent tools. The finalization gate
does not author the current-view prose; Option A requests the agent to sync it
after the gate is recorded.

The plugin's Node page tests render the full page through the Workflow tab's
fullscreen state with a synthetic fixture that covers waiting, approved,
unversioned, implemented, finalized, and rejected changes, plus the design and
finalization gate controls:

```bash
node --test tools/dsh-workflow-tracker/tests
```

The transition has repository-level tests:

```bash
.venv/bin/python -m pytest -q \
  .agents/skills/method-docs/scripts/tests/test_transitions.py
```
