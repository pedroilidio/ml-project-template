# Method workflow tracker

Method workflow tracker adds a **Method workflows** page to the DSH sidebar and
two conversation surfaces: a **Workflow** right-sidebar tab and a workflow
update card below the latest completed answer in a chat. The page is a
two-column explorer: a method composition tree on the left and a focused
overview or method view on the right.

The conversation surfaces cover the first user gate of the versioned workflow:
approving a method change and starting method implementation. They show a
change only when it has a formal candidate version and is still in flight
(`proposed` or `approved`). Implemented and finalized changes, and the later
design-loop and finalization gates, remain in the full Method workflows page.

The page and the conversation surfaces are inspectors, not editors:

- Methods are nested by their recorded composition. A component used by several
  methods is marked Shared and can be opened from each parent.
- The overview summarises repository totals and status counts, then lists every
  change once with its experiment briefs and records.
- A method view shows its current change and version, composition relationships,
  source files, changes, versions, experiments, and claims.
- Changes and experiments unfold in place. Briefs without an experiment record
  remain visible as planned work.
- Each change shows its active version and the formal version entries (state,
  change class, summary) from its version manifest. Version commits are shown;
  full version content is accessed through the source viewer or Git. Version
  review events (gate, round, reviewer, verdict, date, and note) are included
  in the workflow view; the conversation review detail renders the latest
  pre-approval review and links to the complete change record for its findings
  and author response.
- Status, review, and evidence badges are colour-coded but always carry an icon
  and text label.
- Source paths open an in-page viewer with the exact file text and line numbers.
  The viewer is restricted to files referenced by the validated records.

The page does not approve gates, change statuses, or run the scaffolding
commands. Those remain in the documented agent workflow.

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
  and Ask agent to implement send explicit user messages to the active agent
  session after the documented confirmation where required. The plugin never
  writes `versions.yaml`, method records, or change statuses itself. The
  agent's workflow skills record the gate and perform the work; the views
  refresh when the records change. The modal says that the agent records the
  gate. One in-flight request per session and change disables further gate and
  revision actions across both surfaces and closes a second approval dialog;
  the request is marked as an implementation request through the approved
  state, and the approved state is described as “implementation not yet marked
  complete” rather than claiming implementation has not started. The request
  guard is cached in the browser tab's session storage for repeated page loads;
  a new tab starts without it, and the records remain authoritative.
- **What the review detail shows.** The latest version-scoped pre-approval
  review, its verdict and meta, non-blocking findings (or requested changes),
  version identity, and a link to the change record for the author response.
  The version manifest and change record open in DSH's file viewer when that
  viewer is available.
- **Gate readiness.** The effective pre-approval review is the active version's
  version-scoped review when one exists, and the change record's review summary
  otherwise. Approval is enabled only when that effective review is ready and
  the change record's summary also records a ready verdict. A version-scoped
  review without a ready summary, or a summary that disagrees, is shown as an
  incomplete or recorded review and the gate remains paused.
- **Empty states.** A session whose repository has no versioned change in
  flight shows an explanatory empty state and a link to the full page. A reader
  failure shows the error and a retry action. The conversation card omits
  itself on loading, errors, and empty results.

The tab refreshes its view every six seconds while its tab is visible and
provides a manual refresh control; hiding or collapsing the right sidebar
pauses the poll and returning to the tab refreshes it. The conversation card is
read when the relevant turn renders; it does not add another polling loop. Both
surfaces use DSH theme tokens and keep their styles scoped to the plugin.

The view and source reader both use the repository's method-docs loader, so
invalid records produce an error instead of a partial workflow. Only the current
working tree is read; no version snapshot is stored in the plugin. The version
manifest names the Git commits that hold formal snapshots.

The page reads one repository at a time. Its default repository and optional
Python interpreter are configurable in DSH's plugin settings. The **Workspace**
selector in the page header can switch the current page session to another
registered DSH workspace; unavailable workspaces are disabled. The conversation
surfaces read the repository of the active session. **All methods** and the
full-page control pass the conversation's workspace to the page so the page
opens the same repository; the page's selector then reflects that choice. This
handoff covers the configured repository and registered DSH workspaces. A
Session whose directory is not registered cannot be represented by the page's
workspace selector; the tab keeps working and the full-page control explains
why it cannot open it. When the right sidebar is fullscreen, the full-page
control closes it so the page is visible; a docked sidebar stays in place. The
page selection is not saved across page reloads.

This version does not show DSH workflow runs, Git history, or infer gate
readiness from an advisory peer check. It shows gate readiness only from the
formal review and manifest records. Implemented/finalized changes are not
rendered in the conversation tab; use the full Method workflows page for later
gates, experiment records, and source history.
