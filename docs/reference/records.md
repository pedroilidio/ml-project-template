# Records and data model

This is the conceptual model of what the method workflow writes. Records are
Markdown files with frontmatter; some objects are embedded in their parent record
instead of having a separate file. The exact field shapes are in the
[generated field reference](record-fields.md), and the procedural contract is in
the [method-docs references](../../.agents/skills/method-docs/references/layout.md).

## How the records relate

The relationship diagram shows how methods, claims, changes, experiments, and reports connect.

```mermaid
erDiagram
  METHOD_UNIT ||--o{ METHOD_UNIT : composes
  METHOD_UNIT ||--o{ METHOD_MOTIVATION : motivates
  METHOD_UNIT ||--o{ LITERATURE_POSITIONING : positions
  METHOD_UNIT ||--o{ METHOD_RESULTS : reports
  METHOD_MOTIVATION ||--o{ CLAIM : contains
  METHOD_CHANGE }o--o{ METHOD_UNIT : affects
  METHOD_UNIT }o--o| METHOD_CHANGE : current_change
  METHOD_CHANGE ||--o{ EXPERIMENT_BRIEF : contains
  METHOD_CHANGE ||--|| VERSION_MANIFEST : versions
  VERSION_MANIFEST ||--o{ VERSION_ENTRY : records
  METHOD_UNIT }o--o| VERSION_ENTRY : current_version
  METHOD_CHANGE ||--o| REVIEW_SUMMARY : pre_approval
  METHOD_CHANGE ||--o| CHANGE_REPORT : reports
  CHANGE_REPORT ||--o| REVIEW_SUMMARY : finalization
  EXPERIMENT }o--|| METHOD_CHANGE : belongs_to
  EXPERIMENT }o--o| VERSION_ENTRY : tests_version
  EXPERIMENT }o--|| EXPERIMENT_BRIEF : reuses_id
  EXPERIMENT ||--o| REVIEW_SUMMARY : design
  EXPERIMENT ||--o| REVIEW_SUMMARY : code
  EXPERIMENT }o--o{ CLAIM : evaluates
  EXPERIMENT_BRIEF }o--o{ CLAIM : tests
```

The diagram shows relationships, not every field. Claims, experiment briefs, code
references, and review summaries are embedded in their parent records. The
Experiment id is the id of its change brief. A finalized method unit points at a
finalized change version through `current_change` and `current_version`. A
change has one primary claim or primary decision; versions carry method, design,
code, evidence, and reviews. A finalized change must have a report, and the
report must carry a finalization review.

## Where records live

This table locates each record type in the documentation tree.

| Record | Location |
| --- | --- |
| Project context | `docs/project_context.md` |
| Current method view | `docs/methods/<method-id>/description.md`, `literature_positioning.md`, `results.md` |
| Method claims | `docs/methods/<method-id>/motivation.md` |
| Method change | `docs/changes/<change-id>/change.md` |
| Change report | `docs/changes/<change-id>/report.md` |
| Version manifest | `docs/changes/<change-id>/versions.yaml` |
| Experiment | `docs/experiments/<experiment-id>.md` |
| Global bibliography | `docs/bibliography.bib` |
| Curated report manifest | `reports/<experiment-id>/manifest.json` |
| Illustrative notes | `docs/examples/*.md` |

The version manifest is a YAML sidecar, not a Markdown record. It lists formal
versions and their commits, states, change classes, peer checks, reviews, and
evidence. The Git commit is the immutable content; the manifest entry is added
after the content commit. See [Change versions](../guide/versions.md) for the
workflow and [the versions reference](../../.agents/skills/method-docs/references/versions.md)
for the exact fields.

The current method view changes only at change finalization. Claim status and
evidence update after each analysed experiment. Change and experiment records
preserve the path that led there.

## External references

These are linked from records but are not part of the core relationship graph:

| External reference | Role |
| --- | --- |
| `PROJECT_CONTEXT` | The project-level context record. |
| `BIBLIOGRAPHY_ENTRY` | A verified key in the shared bibliography. |
| `MLFLOW_RUN` | A run id recorded by an experiment. |
| `REPORT_MANIFEST` | The manifest for curated report assets. |

## Go deeper

These links lead to the field reference, version guide, schema, layout, and templates.

- [Field reference](record-fields.md) lists the exact fields, defaults, and
  allowed values. It is generated from the Pydantic models.
- [Change versions](../guide/versions.md) explains the version lifecycle and
  review layers.
- [JSON Schema](record-schema.json) is the machine-readable form.
- [Method-docs layout](../../.agents/skills/method-docs/references/layout.md)
  defines the default paths and record relationships.
- [Templates](../../.agents/skills/method-docs/assets/templates/) are starting
  points for each record.
- [Validation reference](../../.agents/skills/method-docs/references/validation.md)
  describes the loader checks and their limits.
