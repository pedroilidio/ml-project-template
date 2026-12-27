# Change versions

A method change is the stable unit of scientific intent. A version is one
snapshot of that change. The version is a Git commit, not a copied directory:
the active `change.md` is updated in place, and the commit preserves what the
work looked like at that point.

## Method, change, and version

A method is the accepted procedure, a change is one intended contribution, and a version is a formal snapshot of that change.

A **method** is the accepted current procedure. A **change** is one intended
contribution to one or more methods: it has a primary claim or primary decision,
optional secondary claims, and the methods it affects. A **version** is a formal
snapshot of that change's method, design, code, evidence, and review state.

A method points at the finalized version that defines its current view through
`current_change` and `current_version`. A method can be affected by many changes
over time; one change can affect several methods; claims are linked across them.
The hierarchy is a graph, not a strict folder tree. See
[Records and data model](../reference/records.md).

## When a version is formal

A version is numbered only when its committed candidate enters an independent review or user gate.

Draft iterations are unnumbered. A version gets an id (`v1`, `v2`, ...) only when
it becomes a candidate for an independent review or a user gate. Record it with
`version record` after the candidate content is committed. The commit is the
immutable content; `docs/changes/<id>/versions.yaml` is the small index that
records the version id, commit, state, change class, reviews, peer checks, and
evidence.

There are no per-version files. One `versions.yaml` per change is the only
version-index file. It sits outside the content commit because a commit cannot
contain its own hash, and because review and gate outcomes must point back to a
known commit.

The `change.md` record describes the active candidate. The change record's status
and the active version state move together.

## Claims, focus, and work in progress

Each change has one primary claim or decision, and each affected method keeps at most one active change.

Each change has exactly one primary claim or primary decision. A change may link
other claims explicitly. A new primary claim, estimand, or primary comparison
starts a new change; method, design, analysis, implementation, and presentation
changes can be new versions of the same change.

Keep one active change per affected method. Different methods may proceed in
parallel. A method with an unrun primary experiment should not be given another
change unless the user explicitly defers the previous one.

## Review layers

Draft checks, independent reviews, and delta verification form separate review layers.

- **Draft checks** are automated tests, the author's self-audit, and one
  non-independent peer check. A peer check is recorded under `advisory_checks`;
  it is never a gate and never fills a review field.
- **Independent reviews** are fresh-context assessments at a user gate or the
  pre-run code checkpoint. A candidate gets one full review per required gate.
- A blocker-only fix may get one delta verification, limited to the prior
  blocking findings and the changes that resolved them. New non-blocking
  suggestions do not create a new round. A change to the primary decision,
  estimand, comparison, or evaluation scope requires a new candidate and a full
  review.
- The full review findings and author responses remain in the record; the
  version's `versions.yaml` entries carry the gate, round, reviewer, verdict, and
  time.

The independent reviewer is a fresh context. The peer check may be a
context-aware subagent. Peer checks cannot replace an independent review.

## Gates and finalization

Method, design, and confirmatory-analysis changes require the relevant user gates and finalization evidence.

Method, design, and confirmatory-analysis changes require the relevant user
gates. Implementation-equivalent fixes, tests, and presentation edits require
tests or code review only. A method-only finalization with no experiment evidence
requires an explicit user waiver recorded on the version.

A version changing the approved method, design, or confirmatory analysis must be
re-reviewed and re-approved. Results stay tied to the version that produced them;
a new version does not inherit old evidence automatically.

The method's current view moves only when a version is finalized. Before that,
the current view remains on the last finalized version.

## Commands

These commands inspect and record the formal version manifest.

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py version list --json
python .agents/skills/method-docs/scripts/method_docs_cli.py version show <change-id> v1
python .agents/skills/method-docs/scripts/method_docs_cli.py version record \
  --change <change-id> --id v2 --commit HEAD \
  --change-class method --summary "Short candidate summary"
python .agents/skills/method-docs/scripts/method_docs_cli.py version diff \
  <change-id> v1 v2
python .agents/skills/method-docs/scripts/method_docs_cli.py packet <record-id> \
  --gate pre-approval --version v2 --request "Review this candidate"
```

`version record` requires the change to be `proposed` and the candidate's
`change.md` content to match the named commit. The tools never approve a gate.
The exact manifest fields are in [the versions reference](../../.agents/skills/method-docs/references/versions.md).

## Go deeper

These links point to the guide pages, worked example, records, and glossary.

- [How a method change moves](workflow.md)
- [Lazy reading and section edits](reading-and-editing.md)
- [Reviews and gates](reviews.md)
- [The worked example](worked-example.md)
- [Records and data model](../reference/records.md)
- [Glossary and statuses](../reference/glossary.md)
