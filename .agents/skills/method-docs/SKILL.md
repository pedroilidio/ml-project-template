---
name: method-docs
description: Use when creating, reading, validating, or updating method documentation records: method units, current method views, method revisions, experiment records, claims, and their shared contract.
---

# Method documentation

Load this skill before creating or editing a method record or running the
documentation validator.

## What this skill owns

- The shared contract, templates, reference files, and validation tooling.
- The current method view: `description.md`, `literature_positioning.md`, and
  `results.md`.
- The document types for method revisions and experiments.
- Claim records and their evidence links.
- Citation links to the global bibliography.

## Rules

- The contract is authoritative for fields, IDs, aliases, links, and status
  values. Do not invent fields.
- Read the relevant reference before writing a record.
- Validate after edits.
- Keep the current method view and revision history separate. Do not move working
  rationale into the current view.
- Experiment records reference MLflow run IDs and the report manifest. Do not
  duplicate per-run artifacts or the manifest's curated file list.
- Use the workflow skills for decisions and approval gates; this skill describes
  and validates records, not methodology.
- Update the current method view only at revision finalization, under
  `method-revisions`.

## Current state and history

- Current method view: description, literature positioning, and results.
- History: method revisions, revision reports, experiment records, and experiment
  reports.
- A revision record is the revision object; its report is a separate living
  attachment.
- Experiment records reference the revision and reuse the experiment-brief ID.
- Pre-approval, design, code, and finalization reviews have a structured
  frontmatter summary and a section inside the reviewed record; they are not
  separate document types.
- Claims in `motivation.md` are a live register, not part of the finalization-only
  current view. A revision may add or retire claims with a status-history event.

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

The method, revision, and experiment indexes are generated from the records:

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
python .agents/skills/method-docs/scripts/method_docs_cli.py context --revision <revision-id> --json
python .agents/skills/method-docs/scripts/method_docs_cli.py packet <record-id> \
  --gate pre-approval|design|code|finalization --request "<user request>"
python .agents/skills/method-docs/scripts/method_docs_cli.py bib --check
python .agents/skills/method-docs/scripts/method_docs_cli.py schema method_revision
python .agents/skills/method-docs/scripts/method_docs_cli.py workflow --json
python .agents/skills/method-docs/scripts/method_docs_cli.py source \
  --path docs/methods/<method-id>/description.md --json
```

- `context` prints current state, structural notes, claims, and allowed next
  statuses without dumping record bodies.
- `packet` writes an ephemeral review packet and prompt for a fresh reviewer. It
  is not a record and must not be committed.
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

These commands report facts. They do not set statuses, approve gates, or replace
the workflow skills.

## Scaffolding

Create empty shells without approving anything:

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py new revision \
  --id <revision-id> --method <method-id> [--method <method-id> ...] \
  --title "<title>"
python .agents/skills/method-docs/scripts/method_docs_cli.py new experiment \
  --from-brief <experiment-brief-id>
```

- `new revision` creates `revision.md` with status `proposed` and the paired
  `report.md`.
- `new experiment` copies the brief's stable id, title, claims, and method owners
  into an experiment record with status `designing`. It requires the method
  revision to be implemented or finalized.
- Both commands validate the tree and roll back the new files if validation
  fails. They never set a user-approved status.
- After scaffolding, fill the record and refresh generated indexes with
  `generate_indexes.py`.

## References

- `references/layout.md`: default file layout and relationships.
- `references/common-fields.md`: header fields, ids, aliases, and body links.
- `references/method-unit.md`: the current method description.
- `references/method-motivation.md`: claims and evidence.
- `references/literature-positioning.md`: current literature view.
- `references/method-results.md`: current results view.
- `references/method-revision.md`: revision record, briefs, and review gates.
- `references/revision-report.md`: living revision report.
- `references/experiment.md`: experiment record, commands, and manifest.
- `references/review-sections.md`: where independent reviews live.
- `references/validation.md`: loader checks, limits, and commands.

Starting templates live in `assets/templates/` for the project context, method
unit, motivation, literature positioning, results, revision, revision report, and
experiment. Copy the relevant template, replace the placeholders, and validate
the tree.

For the documentation map, see [docs/README.md](../../../docs/README.md); for
exact fields, see
[docs/reference/record-fields.md](../../../docs/reference/record-fields.md).
