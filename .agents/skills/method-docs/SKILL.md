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

## Scripts and status

The typed model, frontmatter parser, loader, and validator live in
`scripts/method_docs/`. Install their dependencies with
`python -m pip install -r scripts/requirements.txt`. Run their tests from
`scripts/tests/` with `python -m pytest`.

Validate a documentation tree with:

```bash
python scripts/validate_docs.py docs --repo-root .
```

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

For a visual overview of the six-skill workflow, record model, and ownership,
see [docs/method-system.md](../../../docs/method-system.md).
