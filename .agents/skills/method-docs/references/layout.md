# Method documentation layout

Use this as the default layout for a project using these skills:

```text
docs/
  README.md
  guide/
    workflow.md
    reviews.md
  reference/
    records.md
    record-fields.md
    record-schema.json
    skills.md
  project_context.md
  bibliography.bib
  methods/
    README.md
    <method-id>/
      description.md
      motivation.md
      literature_positioning.md
      results.md
  revisions/
    README.md
    <revision-id>/
      revision.md
      report.md
  experiments/
    README.md
    <experiment-id>.md
  examples/
    *.md
reports/
  <experiment-id>/
    manifest.json
    ...
```

- `docs/README.md` is the human entry point. The pages under `guide/` and
  `reference/` explain the workflow, review gates, record model, and skill
  ownership. They have no frontmatter and are ignored by the loader.
- `reference/record-fields.md` and `reference/record-schema.json` are generated
  from the typed models by `scripts/generate_reference.py`. Regenerate them after
  changing the models; the generator has a `--check` mode.
- `reference/status-values.md` is generated from the model literal types by the
  same script.
- `methods/README.md`, `revisions/README.md`, and `experiments/README.md` are
  generated from the records by `scripts/generate_indexes.py`; that script also
  has a `--check` mode.
- `description.md` is the method-unit record and the canonical description of
  the method. Its directory name matches the method id.
- `motivation.md` holds the method's claims and their evidence status.
- `literature_positioning.md` and `results.md` are the method's current accepted
  view. They change at revision finalization, not while a revision is active.
- Revisions are global records because one revision can affect several method
  units. The method's history is the set of revisions whose `methods` list
  includes that method.
- A revision has one record file and one living report file. The report is not a
  second revision and has no status.
- Experiment records are global. Their id is the experiment-brief id from the
  revision, and their `revision` field links back to that revision.
- `docs/examples/` holds illustrative notes that are not formal records. They have
  no required frontmatter and are ignored by the validator.
- Curated tables and figures live under `reports/`. The experiment's
  `report_manifest` points to its manifest, which records the produced files and
  source MLflow runs.
- `docs/project_context.md` is the singleton project context record.
- The global bibliography is shared by all revisions; it is not copied per
  revision.

The loader is path-agnostic: it parses every Markdown file with frontmatter below
the supplied root, so another layout is allowed. The paths above are the default
convention and the ones used by the templates.
