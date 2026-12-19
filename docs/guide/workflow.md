# How a method change moves

This is the shortest end-to-end description of the method workflow. The diagram
is enough to orient. The sections below say what each stage produces and where
to go next.

This workflow is infrastructure for a researcher managing an agent coder, not a
research-automation system. The researcher remains the manager and approver, and
the records and reviews exist so the researcher can inspect, audit, and
understand the work. See [Positioning and borrowed practices](positioning.md).

## The short version

1. **Triage.** Decide whether the request is a new method piece or a revision of
   an existing method.
2. **Draft.** Write the revision: contribution and novelty, literature rationale,
   and experiment briefs.
3. **Review and approve.** An independent reviewer checks the package. The user
   decides whether to approve the revision.
4. **Implement and design.** Implement the method and iterate the detailed
   experiment design through independent design review. The user ends the design
   loop, approving the design.
5. **Execute.** Implement the experiment and its confirmatory analysis when the
   user asks, pass the pre-run code review, and then run and analyse when the user
   asks. Update claim evidence after analysis.
6. **Report and finalize.** Update the revision report, pass the finalization
   review, and let the user finalize the revision.
7. **Sync.** Update the current method view: description, literature positioning,
   and results.

The user remains the approver at every user gate. Reviews are independent and
advisory.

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
  G2 -->|"yes"| APR["Experiment approved<br/>status: approved"]
  APR --> GI{"User asks to implement?"}
  GI -->|"not yet"| WAIT_IMPL["Wait for the implementation request"]
  WAIT_IMPL --> GI
  GI -->|"yes"| IE["Implement experiment and confirmatory analysis<br/>experiment-execution"]
  IE --> CR(["Pre-run code review<br/>experiment, confirmatory analysis, tests, dependencies<br/>method-review"])
  CR -->|"blocking findings, author response"| IE
  CR -->|"approved design no longer fits"| ED
  CR -->|"findings answered"| GR{"User asks to run?"}
  GR -->|"not yet"| WAIT_RUN["Wait for the run request"]
  WAIT_RUN --> GR
  GR -->|"yes"| RUN["Run and analyse<br/>experiment-execution"]
  RUN --> CE["Update claim evidence and status histories<br/>experiment-execution"]
  CE --> RR["Update revision report after each analysed experiment<br/>method-revisions"]
  RR -->|"more experiments"| ED
  RR --> FR(["Finalization review<br/>method-review"])
  FR -->|"blocking findings, author response"| RR
  FR -->|"findings answered"| G3{"User finalizes revision?"}
  G3 -->|"no"| ED
  G3 -->|"yes"| SYNC(["Sync current method view<br/>description, literature positioning, results<br/>method-docs"])
```

## What each stage produces

| Stage | Main output | Primary skill |
| --- | --- | --- |
| Triage and draft | Revision record with contribution, literature rationale, and experiment briefs. | `method-revisions`, `literature-review` |
| Pre-approval | Independent review summary and findings. | `method-review` |
| User approval | Approved revision; design may begin. | user |
| Implement method | Method code; the current method view is not changed yet. | `method-revisions` |
| Design loop | Detailed experiment design and independent design review. | `experiment-design`, `method-review` |
| Execution | Experiment record, confirmatory-analysis code, code review, run, analysis, claim evidence, and report. | `experiment-execution`, `method-review` |
| Finalization | Revision report, finalization review, and updated current method view. | `method-revisions`, `method-review`, `method-docs` |

## Authorization, claims, and exceptional outcomes

The lifecycle has three user approval gates: revision approval, ending the
design loop, and revision finalization. Ending the design loop approves the
design; it does not by itself authorize implementation or execution.
Implementation starts when the user asks for it, and execution starts when the
user asks for it after the pre-run code review.

The pre-run code review covers the implementation of the **confirmatory**
analysis: the analysis named by the approved design that tests the claims and
informs the primary decision. Analysis written or changed after seeing results
is exploratory. It may be reported and may motivate another experiment, but it
cannot by itself turn a claim into supported evidence; that needs a new approved
design or experiment.

Claim status and evidence live in `motivation.md` and update after each analysed
experiment. The finalization review checks the final claim register. The current
method view (description, literature positioning, results) still changes only at
finalization.
A revision may add or retire claims in `motivation.md`; the pre-approval review
and the user's revision approval cover that change.

The diagram shows the normal path, the review loops, and the implementation and
run authorizations. The following outcomes complete the picture:

| Outcome | Rule |
| --- | --- |
| Revision rejected or deferred | Record the status and reason in the revision history; do not update the current method view. A later attempt is a new revision. |
| Experiment failed or abandoned | Record what happened; do not mark it executed or analysed. It remains in the experiment history and is accounted for in the report and finalization review. |
| Method change needed after approval | Stop; do not edit the approved revision. Propose a new revision. |
| Approved design no longer fits | Return the experiment to `designing`; revise the design, rerun design review, and repeat the user design gate before implementation or execution. |
| Analysis after seeing results | Record it as exploratory; it cannot serve as confirmatory evidence without a new approved design or experiment. |

## Go deeper

- [Reviews and gates](reviews.md) explains the four review checkpoints and the
  three user gates.
- [Records and data model](../reference/records.md) shows what gets written and
  how the records relate.
- [Skills and ownership](../reference/skills.md) maps each artifact to the skill
  that owns it.
- [Glossary and statuses](../reference/glossary.md) defines the terms and allowed
  transitions.
- [Worked example](worked-example.md) shows the stages on an illustrative change.
- [Positioning and borrowed practices](positioning.md) explains the design
  stance, related work, and what the workflow borrows.
- [Benchmark example](../examples/benchmark.md) is an illustrative project note.
- The [method index](../methods/README.md) lists the current method and its
  current revision.
