# Method workflow tracker

Method workflow tracker adds a **Method workflows** page to the DSH sidebar. The
page is a two-column explorer: a method composition tree on the left and a
focused overview or method view on the right.

It is an inspector, not an editor:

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
  full version content is accessed through the source viewer or Git.
- Status, review, and evidence badges are colour-coded but always carry an icon
  and text label.
- Source paths open an in-page viewer with the exact file text and line numbers.
  The viewer is restricted to files referenced by the validated records.

The page does not approve gates, change statuses, or run the scaffolding
commands. Those remain in the documented agent workflow.

The view and source reader both use the repository's method-docs loader, so
invalid records produce an error instead of a partial workflow. Only the current
working tree is read; no version snapshot is stored in the plugin. The version
manifest names the Git commits that hold formal snapshots.

The page reads one repository at a time. Its default repository and optional
Python interpreter are configurable in DSH's plugin settings. The **Workspace**
selector in the page header can switch the current page session to another
registered DSH workspace; unavailable workspaces are disabled. The selection is
not saved across page reloads and the page does not follow the workspace of the
active DSH session. It does not show DSH workflow runs, Git history, or infer
gate readiness from a review. Source files stay in the page; opening them in
DSH's file sidebar or an external application is not part of this version.
