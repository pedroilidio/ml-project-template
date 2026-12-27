---
name: method-docs
description: "Use when creating, reading, validating, or updating method documentation records: method units, current method views, method changes, experiment records, claims, and their shared contract."
---

# Method documentation

Load this skill before creating or editing a method record or running the
documentation validator.

## What this skill owns

- The shared contract, templates, reference files, and validation tooling.
- The current method view: `description.md`, `literature_positioning.md`, and
  `results.md`.
- The document types for method changes and experiments.
- Claim records and their evidence links.
- Citation links to the global bibliography.

## Rules

- The contract is authoritative for fields, IDs, aliases, links, and status
  values. Do not invent fields.
- Read the relevant reference before writing a record.
- Read a record with `outline` first and load only the needed sections with
  `show --section ... --content`; do not open whole long records by default.
  Keep the first paragraph after each heading to one or two sentences so the
  lazy reader can use it as the section summary.
- Validate after edits.
- Keep the current method view and change history separate. Do not move working
  rationale into the current view.
- Experiment records reference MLflow run IDs and the report manifest. Do not
  duplicate per-run artifacts or the manifest's curated file list.
- Use the workflow skills for decisions and approval gates; this skill describes
  and validates records, not methodology.
- Update the current method view only at change finalization, under
  `method-changes`.

## Current state and history

- Current method view: description, literature positioning, and results.
- History: method changes, change reports, experiment records, and experiment
  reports.
- A change record is the change object; its report is a separate living
  attachment.
- A change has one primary claim or primary decision and optional secondary
  claims. A version switches on method/design/analysis or implementation
  changes within the same change identity; a new primary claim/decision starts a
  new change. Formal versions live in `versions.yaml`; see `references/versions.md`.
- Experiment records reference the change and reuse the experiment-brief ID.
- Pre-approval, design, code, and finalization reviews have a structured
  frontmatter summary and a section inside the reviewed record; they are not
  separate document types.
- Claims in `motivation.md` are a live register, not part of the finalization-only
  current view. A change may add or retire claims with a status-history event.

## Scripts and status

The typed model, frontmatter parser, loader, and validator live in
`scripts/method_docs/`. From the repository root, install their dependencies with
`python -m pip install -r .agents/skills/method-docs/scripts/requirements.txt`
and run their tests with
`python -m pytest .agents/skills/method-docs/scripts/tests`.

The field catalogue and JSON Schema under `docs/reference/` are generated from
the typed models:

```bash
python .agents/skills/method-docs/scripts/generate_reference.py
python .agents/skills/method-docs/scripts/generate_reference.py --check
```

The method, change, and experiment indexes are generated from the records:

```bash
python .agents/skills/method-docs/scripts/generate_indexes.py
python .agents/skills/method-docs/scripts/generate_indexes.py --check
```

Validate a documentation tree with:

```bash
python .agents/skills/method-docs/scripts/validate_docs.py docs --repo-root .
```

## Agent views

Read-only views reduce the need to load many records and reference pages:

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py context --method <method-id>
python .agents/skills/method-docs/scripts/method_docs_cli.py context --change <change-id> --json
python .agents/skills/method-docs/scripts/method_docs_cli.py packet <record-id> \
  --gate pre-approval|design|code|finalization [--version vN] \
  --request "<user request>"
python .agents/skills/method-docs/scripts/method_docs_cli.py version list
python .agents/skills/method-docs/scripts/method_docs_cli.py version show <change-id>
python .agents/skills/method-docs/scripts/method_docs_cli.py bib --check
python .agents/skills/method-docs/scripts/method_docs_cli.py schema method_change
python .agents/skills/method-docs/scripts/method_docs_cli.py workflow --json
python .agents/skills/method-docs/scripts/method_docs_cli.py source \
  --path docs/methods/<method-id>/description.md --json
```

- `context` prints current state, structural notes, claims, and allowed next
  statuses without dumping record bodies.
- `packet` writes an ephemeral review packet and prompt for a fresh reviewer. It
  is not a record and must not be committed.
- `version list/show` reads the formal version manifest; `version record` records
  a committed candidate (the change must be `proposed`), and `version diff`
  compares two version commits.
- `bib` checks duplicate/unknown citation keys and basic BibTeX fields; it does
  not verify bibliographic truth.
- `schema` prints one type's exact fields from the Pydantic models.
- `workflow` prints the read-only facts used by the DSH workflow tracker:
  titles, status histories, review summaries, experiment briefs, record
  relationships, paths, allowed transitions, and structural notes.
- `source` reads one text file referenced by the validated workflow view, for
  example a record, current-view file, implementation file, report, or report
  manifest. It rejects paths outside that set, paths that leave the repository,
  non-UTF-8 files, and files over the inspection limit.

Lazy views reduce context further:

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py outline <path>
python .agents/skills/method-docs/scripts/method_docs_cli.py show <path> \
  --section 1.3.2 --content
python .agents/skills/method-docs/scripts/method_docs_cli.py recent --limit 10
python .agents/skills/method-docs/scripts/method_docs_cli.py edit append <path> \
  --section 1.3.2 --text "<paragraph>" --if-match <fingerprint>
```

- `outline` lists immediate children with index, stable slug, optional short
  prefix, summary, child count, and a fingerprint. Summaries are capped at 200
  characters and marked when truncated.
- `show --section` follows the same tree; use `--content` for leaf text. The
  first paragraph of each section is its summary. Lists are leaves.
- Numeric paths are ephemeral to the fingerprint or version; use a pinned
  `--version` or a stable slug for reuse. A changed tree is an error, not a silent
  redirect.
- `edit append` targets the section's own body before its first child heading. It
  requires the fingerprint, is atomic, validates the tree, and rolls back on
  failure. It never changes statuses, reviews, gates, or frozen commits.
- `recent` is Git-derived; there is no manual `last_changed` field.

These read-only views do not set statuses or approve gates. The explicit write
commands are `version record`, `edit append`, `new`, and the user-only
`transition` commands described below; none replaces the workflow skills or the
approval gates.

## User decision transitions

The user's first-gate approval, design-loop end, finalization, and terminal
reject/defer decisions can be recorded through the validated transition writer:

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py transition approve \
  --change <change-id> [--version <version-id>] --json
python .agents/skills/method-docs/scripts/method_docs_cli.py transition reject \
  --change <change-id> --note "<reason>" [--version <version-id>] --json
python .agents/skills/method-docs/scripts/method_docs_cli.py transition defer \
  --change <change-id> --note "<reason>" [--version <version-id>] --json
python .agents/skills/method-docs/scripts/method_docs_cli.py transition approve-design \
  --experiment <experiment-id> [--note "<reason>"] --json
python .agents/skills/method-docs/scripts/method_docs_cli.py transition finalize \
  --change <change-id> [--version <version-id>] [--note "<reason>"] \
  [--evidence-waiver "<reason>"] --json
```

- The change must be `proposed`, the active version must be a formal
  `candidate`, the change's pre-approval review summary must be ready, and the
  latest version-scoped pre-approval review must be ready when recorded. A
  method, design, or analysis version must have one.
- It appends the approval to `status_history`, sets the change to `approved`,
  sets the active version to `approved`, and records `approved_at` together. It
  validates the documentation tree and rolls back both files on failure. A
  repeat is an idempotent no-op; `--dry-run` plans without writing.
- It does not record an independent review, change the current method view, or
  write implementation, design, code, or finalization gates.
- `reject` and `defer` close a `proposed`, `approved`, or `implemented` change
  terminally. They require a non-empty reason in the status history. When a
  version manifest exists, the active version takes the same terminal state; an
  unversioned proposal closes without a manifest. They never change the current
  method view, and a later attempt requires a new version or change.
- `approve-design` ends a `designing` experiment's design loop and sets it to
  `approved`. The experiment's `design_review` summary must be ready, and the
  linked change must be `implemented` or `finalized`; a versioned change's
  tested version must be valid. It writes only the experiment record and approves
  the design only; implementation and execution require separate user requests.
- `finalize` moves an `implemented` change and its active version to
  `finalized`, records `finalized_at`, sets `current_change`/`current_version` on
  every affected method unit, and records an evidence waiver when supplied. For
  method, design, and analysis versions, the change report's
  `finalization_review` must be ready and name the active version, and the
  version must have analysed evidence or a waiver. Implementation and
  presentation versions require a ready code review. The current-view prose
  synchronization is a follow-up agent step; the gate transition does not infer
  or rewrite that prose.
- These are user decisions. The DSH Workflow surfaces call the transitions
  through an owner-authenticated host route; agents and skills must not invoke
  them to approve, close, or finalize their own change. The user can run them
  manually when that is the explicit decision.

## Scaffolding

Create empty shells without approving anything:

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py new change \
  --id <change-id> --method <method-id> [--method <method-id> ...] \
  --title "<title>" --primary-claim <claim-id> \
  [--secondary-claim <claim-id> ...]
python .agents/skills/method-docs/scripts/method_docs_cli.py new experiment \
  --from-brief <experiment-brief-id> [--version <version-id>]
```

- `new change` creates `change.md` with status `proposed` and the paired
  `report.md`. Provide exactly one of `--primary-claim` or
  `--primary-decision`.
- `new experiment` copies the brief's stable id, title, claims, and method owners
  into an experiment record with status `designing`. It requires the method
  change to be implemented or finalized. For a versioned change, pass the
  version or let it default to the active implemented version.
- Both commands validate the tree and roll back the new files if validation
  fails. They never set a user-approved status.
- After scaffolding, fill the record and refresh generated indexes with
  `generate_indexes.py`.
- Use `version record` after the user commits candidate content. Record only
  formal candidates, not every draft.

## References

- `references/layout.md`: default file layout and relationships.
- `references/common-fields.md`: header fields, ids, aliases, and body links.
- `references/method-unit.md`: the current method description.
- `references/method-motivation.md`: claims and evidence.
- `references/literature-positioning.md`: current literature view.
- `references/method-results.md`: current results view.
- `references/method-change.md`: change record, briefs, and review gates.
- `references/change-report.md`: living change report.
- `references/versions.md`: formal version manifest, peer checks, and reviews.
- `references/summaries-and-edits.md`: section summaries, navigation handles,
  fingerprints, and section-addressed edits.
- `references/experiment.md`: experiment record, commands, and manifest.
- `references/review-sections.md`: where independent reviews live.
- `references/validation.md`: loader checks, limits, and commands.

Starting templates live in `assets/templates/` for the project context, method
unit, motivation, literature positioning, results, change, change report, and
experiment. Copy the relevant template, replace the placeholders, and validate
the tree.

For the documentation map, see [docs/README.md](../../../docs/README.md); for
exact fields, see
[docs/reference/record-fields.md](../../../docs/reference/record-fields.md).
