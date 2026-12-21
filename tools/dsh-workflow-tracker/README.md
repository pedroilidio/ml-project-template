# DSH method workflow tracker

This local DSH bundle adds a read-only **Method workflows** page for the method
changes, versions, and experiments in this repository. See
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

The page can also switch to another DSH workspace without changing those
settings. The **Workspace** selector lists registered DSH workspaces other than
the configured repository and reads the selected workspace through its own
method-docs tooling. A workspace whose method-docs CLI or Python interpreter is
missing is marked unavailable and disabled. The host resolves the selected
workspace id through the DSH workspace registry; the browser never supplies an
arbitrary repository path. The selection applies to the current page session and
resets to the configured repository on reload. The selector appears only when
another registered DSH workspace exists.

## Install

Install this directory as a local DSH bundle with the DSH plugin manager and
enable it. The page appears in the sidebar as **Method workflows**. The DSH
profile owns the installation and its row configuration; the repository does not
write the profile.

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

## Remove

Disable or remove the local bundle through the DSH plugin manager. The workflow
records and the method-docs view are unchanged.
