# Method system overview

This page is the human-facing map of the method documentation and review system.
The `SKILL.md` files hold the procedures; this page shows how the skills,
artifacts, reviews, and user gates fit together.

## Workflow

An independent reviewer is a fresh context. A review that finds blocking issues
returns to the draft; the author records its responses. The user gates remain the
approval points.

```mermaid
flowchart TD
  U(["User request"]) --> T{"Method work intended?"}
  T -->|"no"| OTHER(["Use another workflow"])
  T -->|"yes"| Q{"Scope clear?"}
  Q -->|"no"| ASK["Ask: new method piece or revision of an existing method?"]
  ASK --> D
  Q -->|"yes"| D["Draft revision<br/>contribution, literature rationale, experiment briefs<br/>method-revisions"]
  D --> L["Literature review<br/>literature-review"]
  L --> PR(["Independent pre-approval review<br/>method-review"])
  PR -->|"blocking findings, author response"| D
  PR -->|"findings answered"| G1{"User approves revision?"}
  G1 -->|"no"| D
  G1 -->|"yes"| IM["Implement method revision<br/>method-revisions"]
  IM --> ED["Detailed experiment design loop<br/>experiment-design"]
  ED --> DR(["Independent design review<br/>method-review"])
  DR -->|"blocking findings, author response"| ED
  DR -->|"findings answered"| G2{"User ends design loop?"}
  G2 -->|"no"| ED
  G2 -->|"yes"| IE["Implement experiment<br/>experiment-execution"]
  IE --> CR(["Pre-run code review<br/>method-review"])
  CR -->|"blocking findings, author response"| IE
  CR -->|"findings answered"| RUN["Run and analyse<br/>experiment-execution"]
  RUN --> RR["Update revision report after each analysed experiment<br/>method-revisions"]
  RR -->|"more experiments"| ED
  RR --> FR(["Finalization review<br/>method-review"])
  FR -->|"blocking findings, author response"| RR
  FR -->|"findings answered"| G3{"User finalizes revision?"}
  G3 -->|"no"| ED
  G3 -->|"yes"| SYNC(["Sync current method view<br/>description, literature positioning, results<br/>method-docs"])
```

The main skills are:

- [method-revisions](../.agents/skills/method-revisions/SKILL.md)
- [method-review](../.agents/skills/method-review/SKILL.md)
- [literature-review](../.agents/skills/literature-review/SKILL.md)
- [experiment-design](../.agents/skills/experiment-design/SKILL.md)
- [experiment-execution](../.agents/skills/experiment-execution/SKILL.md)
- [method-docs](../.agents/skills/method-docs/SKILL.md)

## Record and relationship model

The record types are stored as separate Markdown files, except for embedded
objects such as experiment briefs, claims, code references, and review summaries.
The `method-docs` references define their exact frontmatter fields.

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

The `Experiment` id is the id of its revision brief. A finalized method unit
points at a finalized revision through `current_revision`. A finalized revision
must have a report, and the report must carry a finalization review.

This overview shows relationships, not every field. Claims, briefs, code
references, and review summaries are embedded in their parent records rather than
stored as separate files. These external references are linked from records but
are not part of the core relationship graph:

| External reference | Role |
| --- | --- |
| `PROJECT_CONTEXT` | The project-level context record. |
| `BIBLIOGRAPHY_ENTRY` | A verified key in the shared bibliography. |
| `MLFLOW_RUN` | A run id recorded by an experiment. |
| `REPORT_MANIFEST` | The manifest for curated report assets. |

## Skill ownership

The arrows show primary authorship. Reviews and validation are shared
responsibilities listed below.

```mermaid
flowchart LR
  subgraph Skills
    MR[method-revisions]
    LR[literature-review]
    RV[method-review]
    ED[experiment-design]
    EE[experiment-execution]
    MD[method-docs]
  end
  subgraph Artifacts
    REV[Revision record + experiment briefs]
    RPT[Revision report]
    VIEW[Current method view]
    BIB[Global bibliography]
    LIT[Revision literature rationale]
    POS[Current literature positioning]
    DES[Experiment design]
    EXE[Experiment execution + report]
    CON[Contract + templates + validator]
    REVSUM[Review summaries + findings<br/>inside reviewed records]
  end
  MR --> REV
  MR --> RPT
  MR --> VIEW
  LR --> BIB
  LR --> LIT
  LR --> POS
  ED --> DES
  EE --> EXE
  MD --> CON
  RV --> REVSUM
```

The review skill does not approve records; the user owns those gates. Review
findings become sections in the reviewed records, their structured verdicts and
dates live in the record frontmatter, and the author records a separate response.

| Skill | Review, validation, or gate responsibility |
| --- | --- |
| `method-review` | Independent pre-approval, design, pre-run code, and finalization reviews; advisory only. |
| `method-docs` | Shared contract, templates, loader, and validator; validates records and report manifests. |
| `method-revisions` | Maintains the revision record, experiment briefs, revision report, and current-view synchronization. |
| `experiment-design` | Owns the detailed experiment design and its approval gate. |
| `experiment-execution` | Owns experiment implementation, execution, analysis, and the experiment report. |
| `literature-review` | Owns source verification, the global bibliography, and literature positioning. |

For the exact fields and statuses, start with the
[method-docs references](../.agents/skills/method-docs/references/layout.md).
