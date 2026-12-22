# DSH method workflow tracker

This local DSH bundle adds a Work-first **Method workflows** full page for the
method changes, versions, and experiments in this repository. The full page is
the **Workflow** right-sidebar tab in DSH's native fullscreen state; it has Work,
Decisions, Focus, and Methods in a left rail. The docked tab has Decisions, Work,
and Focus, and there is a workflow update card below the latest completed answer
in a chat. The page context and conversation surfaces can record the user's
first-gate approval and terminal reject/defer decisions; the full page also
records the design-loop and finalization gates. The remaining agent-owned
lifecycle stages stay agent/CLI work. See [the detail document](docs/DETAIL.md)
for the visible behavior and limits, and [the design-loop and finalization
rules](docs/LATER-GATES.md) for the implemented later-gate behavior.

## Data source

The host half runs the repository's existing read-only method-docs view:

```bash
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py workflow --json
```

Opening a source path runs the restricted reader:

```bash
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py source \
  --path <repository-relative-path> --json
```

The host resolves the source reader from the selected session or workspace for
the method description summaries, so those summaries read the same repository as
the status view. The results travel through authenticated same-origin DSH
routes. File links in the page open the referenced file in DSH's native file
viewer; the first file creates a split file pane when the sidebar can split and
later files open as tabs in that pane. The plugin does not embed its own source
viewer. The
method-docs loader remains the only parser and validator. The source command
accepts only files referenced by the validated workflow view and rejects paths
outside the repository, non-text files, and oversized files. Python bytecode
writes are disabled for the reader and transition processes.

The user decisions run the validated transition writer:

```bash
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py \
  transition approve --change <change-id> [--version <version-id>] --json
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py \
  transition reject --change <change-id> --note "<reason>" [--version <version-id>] --json
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py \
  transition defer --change <change-id> --note "<reason>" [--version <version-id>] --json
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py \
  transition approve-design --experiment <experiment-id> [--note "<reason>"] --json
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py \
  transition finalize --change <change-id> [--version <version-id>] \
  [--note "<reason>"] [--evidence-waiver "<reason>"] --json
```

These are the only operations that write workflow records. Approval requires a
`proposed` change, a formal candidate version, ready pre-approval reviews, and
an allowed lifecycle transition. It updates the change status/history and the
active version's state and `approved_at` together. Reject and defer close a
proposed, approved, or implemented change terminally; they require a non-empty
reason and close the active version with it when a manifest exists. The design
gate approves only a `designing` experiment whose design review is ready; the
finalization gate finalizes an `implemented` change after its review and evidence
requirements, then points every affected method at the finalized version. All
five validate the documentation tree and roll the files back if validation
fails. Approval, close, design, and finalization decisions are idempotent when
the record is already in the requested state; an unversioned proposal can be
rejected or deferred without a manifest. None changes the current method view
content, records an independent review, or performs agent-owned implementation
or execution work. The finalization action requests current-view text
synchronization from the agent after recording the gate. The host exposes these
operations only through an owner-authenticated same-origin route; they are not
agent tools. Agents must not invoke these commands on their own.

By default the plugin resolves the repository as the directory two levels above
this package and uses that repository's `.venv` Python. A profile row may set
`repoRoot` to an absolute repository path and `python` to an interpreter path or
command name when those defaults do not fit. No machine-specific path is stored
in this directory.

The installed plugin row also exposes those two fields in the DSH Plugins
configuration UI. They are the defaults for the page; the settings schema uses
the schemastery package bundled with DSH, so the bundle declares no new package
dependency.

The conversation surfaces use the repository of the active DSH session. The
host resolves that session through the workspace registry (falling back to the
session's recorded working directory) and runs the same read-only reader. A
session not attached to a readable repository gets an explicit error in the
Workflow tab and no update card. The approval transition uses the same resolved
session repository.

The full page is the Workflow tab in fullscreen, so it starts bound to that
tab's session. The page reads that session's repository and enables user
decision actions only while it is bound to the current on-screen conversation.
The
context pane labels the binding and offers **Use conversation** after switching
away. With no bound conversation, the page falls back to the configured default
repository and stays read-only for gate actions. There is no manual workspace
selector.

The full page has no duplicated title bar. DSH's right-sidebar fullscreen and
collapse controls maximize and minimize it; the page adds no custom minimize
button. The left rail carries the **Work**, **Decisions**, **Focus**, and
**Methods** navigation plus **Refresh**. The context pane carries the session
binding.

## Install

Install this directory as a local DSH bundle with the DSH plugin manager and
enable it. In a conversation, the right-sidebar guide offers a **Workflow**
entry; the workflow update card also opens that tab at the review for the change
it reports. DSH's fullscreen control on the Workflow tab shows the full Method
workflows page; the Work view's **All methods** control and empty-state actions
also open fullscreen. There is no separate **Method workflows** sidebar entry.
The DSH profile owns the installation and its row configuration; the repository
does not write the profile.

## Refresh and failures

The full page reads the working tree when the fullscreen view opens, on
**Refresh** in the left rail, when it becomes visible again after the displayed
data is at least 30 seconds old, and after a user decision recorded from the
page. It does not poll. Method description summaries use the restricted source
reader when the method is selected. File links open the referenced file in DSH's
native viewer. If a refresh fails, the last good view remains visible and is
marked stale. If records do not validate, the page shows the reader's diagnostic
instead of a partial workflow.

The full page is a Work-first inspector with four left-rail views:

- **Work** is the landing view. It shows a decision callout, Methods/In
  flight/Waiting on you/Completed counts, every in-flight change (including an
  unversioned proposal with a clear unavailable-gate label), completed changes
  with an All/Implemented/Finalized filter, rejected or deferred history under
  **Closed**, and every method. Repository `wip_warnings` are shown above the
  lists.
- **Decisions** lists first-gate decisions waiting on the user, keeps other
  in-flight changes visible, and shows the full lifecycle's later gates as
  read-only records.
- **Focus** shows the selected change with its primary claim or decision, version
  trail, seven-stage lifecycle rail, review detail, gate history, author-response
  pointer, structural notes, and links to the change record and manifest. The
  rail/review toggle keeps both views close.
- **Methods** has a composition tree with Shared components and a method detail
  with Overview, Changes, Experiments, Claims, and Source tabs. The current-view
  description is read from the method's description file; counts and records come
  from the validated workflow view.

The page never fabricates missing records. **No current version**, **no
candidate version**, structural notes, missing review summaries, and unavailable
source files are shown as such. Source files, change records, and version
manifests open in DSH's native file viewer; the page keeps only the file list
and links, not an embedded text viewer.

Short status, review, and evidence badges always include an icon and text label.

The reader and transition do not need a new Python dependency: they use the
repository's existing environment, which must provide the method-docs
requirements (`pydantic` and `pyyaml`).

## Page and conversation approval boundary

The Workflow tab covers the first-gate and terminal close decisions of the
versioned workflow; the full page adds the same controls plus the design-loop and
finalization gates, the method/experiment explorer, and the full lifecycle. The
tab shows Decisions, Work, Focus, and a review detail built from the version
manifest's pre-approval reviews. A change with no formal version remains visible
in the full page but its approval gate is unavailable. Review notes are shown as
non-blocking findings when the review verdict is `ready` and as requested
changes when it is `revise`; the complete findings and author response stay in
the change record, which the tab can open in DSH's file viewer.

The effective review is the active version's version-scoped pre-approval review
when one is recorded, and the change record's review summary otherwise. A method,
design, or analysis version must have a version-scoped review. Approval is
enabled only when the applicable review is ready and the change record's
pre-approval review summary also records a ready verdict. A missing required
version review, a version-scoped review without a ready change summary, or a
summary that disagrees is shown as an incomplete or recorded review and the gate
remains paused until the records agree. This matches the transition writer's
preconditions.

The page context and the conversation surfaces use the same gate controls:
**Approve and implement**, **Approve only**, **Ask agent to revise**, **Ask
agent to implement**, **Reject**, and **Defer**. The two approval actions first
record the user's explicit approval through the owner-only transition route.
The full page disables those actions and explains why when it is not bound to
the active conversation. **Approve only** then stops. **Approve and implement**
additionally sends a separate implementation request to the active agent
session. **Ask agent to revise** and **Ask agent to implement** remain agent
messages. **Reject** and **Defer** open a confirmation dialog with a required
reason and record the terminal change status/history and, when present, the
active version's terminal state; they do not change the current method view.
This plugin records only these user decisions: first-gate approval, terminal
reject/defer, design-loop end, and finalization. It does not implement the method,
run experiments, record review events, or perform agent-owned lifecycle stages.
The finalization action requests current-view text synchronization from the agent
after recording the gate. The independent reviews remain the agent-owned evidence
that the transitions check.

The full page adds two later-gate controls. **End design loop** appears in
Methods → Experiments for a designing experiment with a ready design review; it
approves the design only. **Finalize change** appears in the Focus context of an
implemented change; its dialog shows the finalization review, analysed evidence,
or the required evidence waiver. The Workflow tab remains change-scoped.

The confirmation dialogs state that the decision is recorded. The views refresh
after the transition. If the approval is recorded but only the separate
implementation message fails, the approval stays recorded and the UI says so;
**Ask agent to implement** remains available. The surfaces retain the in-flight
request guard: a direct approval caches its request so duplicate gate actions
stay disabled until the records catch up, and an approve-and-implement request
remains marked as an implementation request through the approved state. The
approved state itself is described as "implementation not yet marked complete"
rather than claiming implementation has not started. The guard is cached in the
browser tab's session storage; the records remain authoritative, and a new tab
starts without the cached guard.

The tab refreshes every six seconds while its tab is visible and has a manual
refresh control; hiding or collapsing the right sidebar pauses the poll. The
conversation card is shown once per workflow state per session below the latest
completed answer; **Not now** hides that state while the tab remains available.
Implemented and finalized changes, later gates, experiment records, and source
history remain in the full Method workflows page.

The Node page tests render the full page through the Workflow tab's fullscreen
state from a synthetic fixture covering waiting, approved, unversioned,
implemented, finalized, and rejected changes, and check the mapped HTML for every
view, warnings, structural notes, design/finalization gate controls, and source
content:

```bash
node --test tools/dsh-workflow-tracker/tests
```

The user-decision transitions have repository-level tests:

```bash
.venv/bin/python -m pytest -q \
  .agents/skills/method-docs/scripts/tests/test_transitions.py
```

## Remove

Disable or remove the local bundle through the DSH plugin manager. The workflow
records and the method-docs view are unchanged.
