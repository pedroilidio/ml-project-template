# Records and data model

This is the conceptual model of what the method workflow writes. Records are
Markdown files with frontmatter; some objects are embedded in their parent record
instead of having a separate file. The exact field shapes are in the
[generated field reference](record-fields.md), and the procedural contract is in
the [method-docs references](../../.agents/skills/method-docs/references/layout.md).

## How the records relate

```mermaid
erDiagram
  METHOD_UNIT ||--o{ METHOD_UNIT : composes
  METHOD_UNIT ||--o{ METHOD_MOTIVATION : motivates
  METHOD_UNIT ||--o{ LITERATURE_POSITIONING : positions
  METHOD_UNIT ||--o{ METHOD_RESULTS : reports
  METHOD_MOTIVATION ||--o{ CLAIM : contains
  METHOD_REVISION }o--o{ METHOD_UNIT : affects
  METHOD_UNIT }o--o| METHOD_REVISION : current_revision
  METHOD_REVISION ||--o{ EXPERIMENT_BRIEF : contains
  METHOD_REVISION ||--o| REVIEW_SUMMARY : pre_approval
  METHOD_REVISION ||--o| REVISION_REPORT : reports
  REVISION_REPORT ||--o| REVIEW_SUMMARY : finalization
  EXPERIMENT }o--|| METHOD_REVISION : belongs_to
  EXPERIMENT }o--|| EXPERIMENT_BRIEF : reuses_id
  EXPERIMENT ||--o| REVIEW_SUMMARY : design
  EXPERIMENT ||--o| REVIEW_SUMMARY : code
  EXPERIMENT }o--o{ CLAIM : evaluates
  EXPERIMENT_BRIEF }o--o{ CLAIM : tests
```

The diagram shows relationships, not every field. Claims, experiment briefs, code
references, and review summaries are embedded in their parent records. The
Experiment id is the id of its revision brief. A finalized method unit points at a
finalized revision through `current_revision`. A finalized revision must have a
report, and the report must carry a finalization review.

## Where records live

| Record | Location |
| --- | --- |
| Project context | `docs/project_context.md` |
| Current method view | `docs/methods/<method-id>/description.md`, `literature_positioning.md`, `results.md` |
| Method claims | `docs/methods/<method-id>/motivation.md` |
| Method revision | `docs/revisions/<revision-id>/revision.md` |
| Revision report | `docs/revisions/<revision-id>/report.md` |
| Experiment | `docs/experiments/<experiment-id>.md` |
| Global bibliography | `docs/bibliography.bib` |
| Curated report manifest | `reports/<experiment-id>/manifest.json` |
| Illustrative notes | `docs/examples/*.md` |

The current method view changes only at revision finalization. Claim status and
evidence update after each analysed experiment. Revision and experiment records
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

- [Field reference](record-fields.md) lists the exact fields, defaults, and
  allowed values. It is generated from the Pydantic models.
- [JSON Schema](record-schema.json) is the machine-readable form.
- [Method-docs layout](../../.agents/skills/method-docs/references/layout.md)
  defines the default paths and record relationships.
- [Templates](../../.agents/skills/method-docs/assets/templates/) are starting
  points for each record.
- [Validation reference](../../.agents/skills/method-docs/references/validation.md)
  describes the loader checks and their limits.
