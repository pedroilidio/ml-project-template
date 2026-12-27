# OpenCode method workflow tracker

This local [OpenCode](https://opencode.ai/) plugin shows the repository's
validated method workflow in a session side panel. It is the OpenCode counterpart
of `tools/dsh-workflow-tracker`.

The current plugin has a read-only viewer and guarded user gate actions. It has:

- a server part with `workflow` and `transition` RPC methods that run the
  existing method-docs CLI;
- a GUI part with **Work**, **Decisions**, **Focus**, and **Methods** views;
- the same first-gate classification as the DSH tracker:
  a proposed change with a ready, version-scoped pre-approval review is waiting
  on the user;
- closed-change history, experiment links, and linked files that open through
  OpenCode's Workspace service;
- user actions to approve, reject, defer, end the design loop, and finalize.

The method-docs CLI remains the only parser, validator, and writer. The
transition RPC is not registered as an agent tool. Recording a gate does not
start implementation, run experiments, or synchronize the current-view prose;
ask the agent to do that work after the gate.

## Target

The GUI part targets OpenCode Web and Desktop, using the experimental GUI plugin
API (contract `1.22`). Web support for GUI plugins requires a current OpenCode
release; the v2.6.6 changelog is the first entry that announces it. The official
OpenCode Mobile app is a remote for sessions and does not load GUI plugin panels;
use OpenCode Web in a mobile browser.

The server half, plugin discovery, and Web rendering were verified against
OpenCode v2.6.6 on Linux: `opencode serve` loaded the plugin with `server`,
`rpc`, and `gui` features, the `workflow` RPC returned the repository view over
HTTP, and the panel rendered in OpenCode Web at desktop and phone widths. The
phone-width view opens as a session switcher tab named **Workflows** and loads
the repository automatically when shown. The Work, Decisions, Focus, and Methods
views and the native file opener were checked against a synthetic fixture
repository. The transition RPC was exercised by approving a fixture change
through the panel, including the confirmation dialog and the refreshed state.

The panel uses OpenCode's semantic color tokens, gradients, icons, and a
seven-stage lifecycle rail. It follows the host's light and dark themes.

## Data source

The server part resolves the panel's repository and runs:

```bash
.venv/bin/python .agents/skills/method-docs/scripts/method_docs_cli.py workflow --json
```

It reads that repository's `.venv` Python when present, then
`OPENCODE_WORKFLOW_PYTHON`, then `python3` on Unix or `python` on Windows. The
request is read-only. The workflow schema version is checked at the RPC boundary.

The panel receives its repository from OpenCode as `props.directory` and sends it
with the RPC request. The server therefore follows the session's repository
rather than a machine-specific default.

Linked files are opened with `Workspace.OpenFile(sessionId, path)`. The plugin
does not embed its own source viewer; the file opens as a tab in the session's
side region, leaving the workflow panel available beside it.

## Gate actions

The Focus view shows the actions available for the selected change:

- **Approve** when a versioned change is waiting on the first gate.
- **Reject** or **Defer** for proposed changes; reject and defer require a
  reason.
- **Finalize** for implemented changes. The prompt asks for an evidence waiver
  when the change class requires analysed evidence and none is recorded.

The Methods view offers **End design loop** for a designing experiment whose
design review is ready.

Every action asks for confirmation or a reason first. The method-docs transition
CLI validates the request and rolls back on failure. After a successful action
the panel reloads the repository; errors are shown in a host toast with the
CLI's message.

The plugin does not send a prompt to the agent. After approving a change, ask
the agent to begin implementation. After finalizing one, ask the agent to
synchronize the current method view.

## Load locally

This repository already has an `opencode.jsonc` that loads the plugin:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./tools/opencode-workflow-tracker"],
}
```

Add the same entry to a global `opencode.json(c)` if the plugin should be
available outside this repository.

The package exports a server part, an RPC contract, and a GUI part. OpenCode
loads all of them from this one entry. The GUI asks for the `server-rpc`
capability.

The panel is titled **Method workflows** and is available in a session's side
region. It opens on mobile as a session switcher tab named **Workflows**.

## Screenshots

Rendered in OpenCode Web v2.6.6 with a synthetic fixture repository.

![Work view](docs/screenshots/work-view.png)

![Decisions view](docs/screenshots/decisions-view.png)

![Focus view](docs/screenshots/focus-view.png)

![Focus view in dark theme](docs/screenshots/focus-dark.png)

![Methods view](docs/screenshots/methods-view.png)

![Approval confirmation](docs/screenshots/approve-dialog.png)

![Rejection prompt](docs/screenshots/reject-dialog.png)

![Approved change](docs/screenshots/approved-change.png)

![Linked file opened in the native viewer](docs/screenshots/open-file.png)

![Phone-width Workflows tab](docs/screenshots/workflows-phone.png)

## Tests

Run the Node tests from this directory:

```bash
node --test tests/*.test.mjs
```

They cover the first-gate classification, transition input validation and
command construction, the rendered views, the action dialogs, and the Workspace
file-opening path. A manual smoke check of the reader from the repository root:

```bash
node --input-type=module -e '
  import { readWorkflow } from "./tools/opencode-workflow-tracker/src/method-docs.js"
  const result = await readWorkflow(process.cwd())
  console.log(result.workflow.schema_version, result.workflow.methods.length)
'
```
