# DSH method workflow tracker

This local DSH bundle adds a read-only **Method workflows** page for the method
changes, versions, and experiments in this repository. It also adds a
session-scoped **Workflow** right-sidebar tab (Decisions, Work, and Focus) and a
workflow update card below the latest completed answer in a chat. See
[the detail document](docs/DETAIL.md) for the visible behavior and limits.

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

Both results travel through authenticated same-origin DSH routes. The
method-docs loader remains the only parser and validator. The source command
accepts only files referenced by the validated workflow view and rejects paths
outside the repository, non-text files, and oversized files. Python bytecode
writes are disabled for the reader process.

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
Workflow tab and no update card.

The page can also switch to another DSH workspace without changing those
settings. The **Workspace** selector lists registered DSH workspaces other than
the configured repository and reads the selected workspace through its own
method-docs tooling. A workspace whose method-docs CLI or Python interpreter is
missing is marked unavailable and disabled. The host resolves the selected
workspace id through the DSH workspace registry; the browser never supplies an
arbitrary repository path. The selection applies to the current page session and
resets to the configured repository on reload. The selector appears only when
another registered DSH workspace exists.

Opening the full page from a conversation's Workflow tab or **All methods**
control hands the session's workspace to the page, so the page opens the same
repository instead of the configured default. This works for the configured
repository and for a registered DSH workspace. A Session whose directory is not
registered cannot be represented by the page's workspace selector; the tab
keeps working and the full-page control explains why it cannot open it.
When the right sidebar is fullscreen, opening the full page closes it so the
page is visible; a docked sidebar stays in place.

## Install

Install this directory as a local DSH bundle with the DSH plugin manager and
enable it. The page appears in the sidebar as **Method workflows**. In a
conversation, the right-sidebar guide offers a **Workflow** entry; the workflow
update card also opens that tab at the review for the change it reports. The
DSH profile owns the installation and its row configuration; the repository
does not write the profile.

## Refresh and failures

The page reads the working tree when first opened, on **Refresh**, and when it
becomes visible again after the displayed data is at least 30 seconds old. It
does not poll. If a refresh fails, the last good view remains visible and is
marked stale. If records do not validate, the page shows the reader's diagnostic
instead of a partial workflow. An open source view is reloaded with the workflow
view and closes if its file is no longer referenced. If a source reload fails,
the previously loaded text remains visible with a stale notice and a retry
action.

The page uses two columns: a method composition tree and a detail pane. Selecting
a method shows its current change and version, files, changes, versions,
experiments, and claims. Change and experiment summaries unfold in place.
Each change shows its active version and the formal versions in its manifest;
the version rows include their state, change class, and summary. Colour-coded status badges
always include an icon and text label. The in-page source viewer shows exact text
with line numbers; it does not render Markdown or open files in another
application.

The reader does not need a new Python dependency: it uses the repository's
existing environment, which must provide the method-docs requirements
(`pydantic` and `pyyaml`).

## Conversation surfaces and the read-only boundary

The Workflow tab covers the first user gate of the versioned workflow: a change
with a formal candidate version that is still `proposed` or `approved`. It shows
Decisions, Work, Focus, and a review detail built from the version manifest's
pre-approval reviews. Review notes are shown as non-blocking findings when the
review verdict is `ready` and as requested changes when it is `revise`; the
complete findings and author response stay in the change record, which the tab
can open in DSH's file viewer.

Approval is enabled only when the effective pre-approval review is ready and the
change record's pre-approval review summary also records a ready verdict. The
effective review is the active version's version-scoped pre-approval review when
one is recorded, and the change record's review summary otherwise. A
version-scoped review without a ready change summary, or a summary that
disagrees, is shown as an incomplete or recorded review and the gate remains
paused until the records agree.

The gate controls send explicit user messages to the active agent session:
**Approve and implement**, **Approve only**, **Ask agent to revise**, and **Ask
agent to implement**. This plugin does not write records, `versions.yaml`,
method current views, or change statuses. The agent's method-change workflow
skills remain the writers. The confirmation dialog states that the agent
records the gate. Until the agent writes the resulting records, the views keep
showing the previous state and a request-sent message. The surfaces share one
in-flight request per session and change, disable further gate and revision
actions for that change while it is pending, and close a second approval
dialog. A request to approve and implement, or to implement, remains marked as
an implementation request through the approved state until the records move on.
The approved state itself is described as "implementation not yet marked
complete" rather than claiming implementation has not started. The in-flight
request guard is cached in the browser tab's session storage; the records
remain authoritative, and a new tab starts without the cached guard.

The tab refreshes every six seconds while its tab is visible and has a manual
refresh control; hiding or collapsing the right sidebar pauses the poll. The
conversation card is shown once per workflow state per session below the latest
completed answer; **Not now** hides that state while the tab remains available.
Implemented and finalized changes, later gates, experiment records, and source
history remain in the full Method workflows page.

The plugin's Node page smoke test renders the full page with a loaded method
view and source links:

```bash
node --test tools/dsh-workflow-tracker/tests/page-render.test.mjs
```

## Remove

Disable or remove the local bundle through the DSH plugin manager. The workflow
records and the method-docs view are unchanged.
