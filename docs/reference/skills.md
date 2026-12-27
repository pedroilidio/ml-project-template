# Skills and ownership

The six method workflow skills hold the procedures. This page is the human map of
which skill owns which artifact. The skills add detail to `AGENTS.md`; they do not
replace its approval gates.

## Ownership

The arrows show primary authorship. Reviews and validation are shared
responsibilities listed below.

```mermaid
flowchart LR
  subgraph Skills
    MR[method-changes]
    LR[literature-review]
    RV[method-review]
    ED[experiment-design]
    EE[experiment-execution]
    MD[method-docs]
  end
  subgraph Artifacts
    REV[Change record + primary claim + versions]
    RPT[Change report]
    VIEW[Current method view]
    BIB[Global bibliography]
    LIT[Change literature rationale]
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

| Skill | Review, validation, or gate responsibility |
| --- | --- |
| `method-review` | Independent pre-approval, design, pre-run code, and finalization reviews; peer checks are advisory, never gates. |
| `method-docs` | Shared contract, templates, loader, and validator; validates records and report manifests. |
| `method-changes` | Maintains the change record, experiment briefs, change report, and current-view synchronization. |
| `experiment-design` | Owns the detailed experiment design and its approval gate. |
| `experiment-execution` | Owns experiment implementation, execution, analysis, and the experiment report. |
| `literature-review` | Owns source verification, the global bibliography, and literature positioning. |

The review skill does not approve records; the user owns those gates. Formal
reviews attach to a frozen version; peer checks never fill a review field. Review
findings become sections in the reviewed records, their structured verdicts and
dates live in the record frontmatter, and the author records a separate response.

## Where the procedures live

These links lead to the project skills that define each workflow procedure.

- [method-changes](../../.agents/skills/method-changes/SKILL.md)
- [method-review](../../.agents/skills/method-review/SKILL.md)
- [literature-review](../../.agents/skills/literature-review/SKILL.md)
- [experiment-design](../../.agents/skills/experiment-design/SKILL.md)
- [experiment-execution](../../.agents/skills/experiment-execution/SKILL.md)
- [method-docs](../../.agents/skills/method-docs/SKILL.md)

The supporting engineering skills—`scientific-python`, `repo-configuration`,
`testing`, `mlflow-tracking`, `optuna-tuning`, and `plotting-artifacts`—are
listed in [AGENTS.md](../../AGENTS.md).

## Go deeper

These links point to reviews, records, and the field reference.

- [Review and approval gates](../guide/reviews.md) describes the advisory reviews
  and the user decisions.
- [Records and data model](records.md) shows the artifacts.
- [Field reference](record-fields.md) is the generated field catalogue.
