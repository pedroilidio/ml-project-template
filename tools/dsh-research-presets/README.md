# DSH research presets

Four lean DSH agent presets for the method-change workflow. They keep the
workflow's approval rules and skills while removing tools, global skills, and
MCP servers that a research session does not need.

The bundle is optional DSH configuration. It does not change the workflow
records, the method-docs CLI, or the `method-changes` and `method-review`
contracts. Install it in the DSH profile and start a new session to use a preset.

## Presets

| Preset | Role | Tools kept | Skills |
| --- | --- | --- | --- |
| **Research workflow** (`research`) | Coordinator for a method change | Bash, filesystem, search, jobs, web, todo, ask-user, plan mode, compaction, and a `subagent` tool limited to the three child presets | Everything except `method-review` and unrelated global skills |
| **Independent review** (`review`) | Read-only reviewer | Bash for cheap checks, filesystem read (write/edit/apply-patch disabled), search, web, compaction | `method-review`, `method-docs`, `experiment-design`, `literature-review`, `scientific-python`, `testing`, `repo-configuration` |
| **Experiment execution** (`experiment`) | Approved experiment implementation and runs | Bash, filesystem, search, jobs, todo, ask-user, compaction | `experiment-execution`, `method-docs`, `mlflow-tracking`, `optuna-tuning`, `plotting-artifacts`, `repo-configuration`, `scientific-python`, `testing` |
| **Literature review** (`literature`) | Literature, citations, and rationale | Bash, filesystem, search, web, todo, ask-user, compaction, and the Scholar Inbox, Crossref, Semantic Scholar, and DBLP MCPs | `literature-review`, `method-changes`, `method-docs` |

Every preset still receives `AGENTS.md`, the project time context, and the
repository's project skills. The skill catalog is capped at 200 characters per
description.

The Research preset does **not** include `method-review`; its `subagent` tool
allows `agent_preset: review`, so independent review is a fresh Review-preset
child. It can also delegate to `experiment` and `literature`. The child presets
are ordinary presets and can also be selected as sessions.

The review preset removes the file-mutating tools but keeps Bash because the
review contract permits cheap tests. The reviewer is still instructed not to
edit, change status, approve a gate, or repair code.

## MCP servers

The Literature preset owns the scholarly MCP connections:

- **Scholar Inbox** — personalized research digest; remote streamable HTTP, credentials expanded from `SCHOLAR_INBOX_MCP_TOKEN`, tools on demand.
- **Crossref** — DOI metadata, citation counts, and BibTeX; local stdio via `uvx crossref-mcp-server==1.0.1`, no API key. Crossref's polite-pool `mailto` is optional; set `CROSSREF_MAILTO` in the profile if desired.
- **Semantic Scholar** — paper search, citation graph, snippets, and BibTeX; local stdio via `uvx s2-mcp-server==1.7.16`, no API key required. A free `SEMANTIC_SCHOLAR_API_KEY` is optional for a dedicated quota.
- **DBLP** — curated CS/ML venue and author metadata and BibTeX; local stdio via `uvx mcp-dblp==2.1.1`. It uses a local DBLP index: about 1.3 GB download and 4.2 GB unpacked (roughly 5.5 GB free on first start). Automatic monthly updates are off; update manually when desired with `uvx --from mcp-dblp==2.1.1 mcp-dblp-index update`.

All four use `toolLoading: on-demand`. The local servers require `uvx` on the
DSH Host's `PATH`.

The profile-level Scholar Inbox bundle is removed from the new method presets by
moving the connection into the Literature preset. The Literature preset uses
`toolLoading: on-demand`, so the server's tools are not eager tool definitions.

The profile-level `scholar_inbox` row must be disabled for this move to take
effect; otherwise its tools remain available in every preset. The installed
`@local/scholar-inbox-mcp` bundle can stay installed, and the credential
`SCHOLAR_INBOX_MCP_TOKEN` is reused by the Literature preset.

```text
plugin_manager action=set_plugin target=include:scholar_inbox enabled=false
```

Use the Literature preset for the research digest, or let the Research
preset delegate a bounded literature task to a `literature` child.

DBLP's MCP (`mcp-dblp` 2.x) no longer uses the public DBLP API. It downloads a
local index on first start: about 1.3 GB, unpacked to about 4.2 GB, requiring
roughly 5.5 GB free. This is a local, credential-free option. Auto-update is
disabled in the preset; use the manual command above to install a newer monthly
release.

OpenAlex and Zotero are not enabled. OpenAlex's official MCP is remote
OAuth; a local OpenAlex implementation still uses a free account/API key.
Zotero is worth adding only if a Zotero library is in use.

## Install

Install the local bundle through DSH's plugin manager:

```text
plugin_manager action=install_bundle target=/mnt/c/appsecurityexcluded/ml_project_template/tools/dsh-research-presets
```

Then verify that `preset-research`, `preset-review`, `preset-experiment`, and
`preset-literature` are active in `plugin_manager`'s plugin list. Existing
sessions keep the preset they started with; start a new session and choose one
of the new modes.

The bundle is profile-level and works with any repository that has the method
skills under `.agents/skills`. Its preset declarations are in
[cordis.patch.yml](cordis.patch.yml).

## Why these choices

- **Fixed context is the target.** The presets omit DSH development tools,
  plugin management, office/document tools, scheduling, goals, workflow
  orchestration, model selection in subagents, and unrelated global skills.
- **Independent review cannot self-approve.** The Research preset has no
  `method-review` skill; it can only ask a `review` child or a Review session.
- **Specialized work gets a focused context.** Experiment execution and
  literature can be delegated to their child presets; the coordinator does not
  carry their tool/skill catalog.
- **MCP is opt-in by preset.** Only Literature owns the scholarly MCP
  connections, and their tools load on demand.
- **The workflow contract is unchanged.** The researcher remains the final
  approver, and the method-docs records and gates remain authoritative.
