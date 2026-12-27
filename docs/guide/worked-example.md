# Worked example

This is an illustrative walk-through, not a project record and not evidence. It
uses placeholder IDs and omits results. Its purpose is to show how the workflow,
records, reviews, and user gates fit together.

Suppose an existing method, `example-method`, uses random cross-validation
splits. A change proposes adding group-aware splits so that rows from the same
group do not appear on both sides of a split.

## 1. Triage and draft

The change is a change of an existing method, not a new method piece. The
change `example-change` contains:

- a contribution and novelty section;
- a literature rationale with verified bibliography keys;
- one experiment brief, `example-exp`, testing an existing claim, `example-claim`.

The user has not approved anything yet.

## 2. Pre-approval review

A fresh reviewer checks the change. Illustrative findings:

- **Blocking:** the brief does not say how group leakage will be checked.
- **Non-blocking:** the contribution statement should name the closest prior
  work more directly.

The author resolves both and records the changes under `### Author response`.
The review summary in the change frontmatter records the reviewer, verdict,
and date. The user then approves the change. The approved content is recorded as
version `v1`.

## 3. Implement the method

The example implements the approved method while keeping the approved version and briefs frozen.

The method code is changed to support group-aware split construction. The
approved version and its experiment briefs remain frozen. If implementation
showed that the method itself had to change, the workflow would stop and propose
a new candidate version; a new primary claim or decision would require a new
change.

## 4. Design and execute the experiment

The example designs the experiment, records its design review, and separates implementation and execution authorizations.

The experiment record `example-exp` starts at status `designing`. It reuses the
brief's id and links back to `example-change`. The design states the primary
comparison, the group-aware split, the leakage checks, uncertainty, the planned
run and analysis commands, and the confirmatory analysis.

A fresh reviewer checks the design and method code. An illustrative blocking
finding is that the primary comparison lacks an uncertainty statement; the author
adds it and responds. The user ends the design loop, moving the experiment to
`approved`.

The user asks to implement. The experiment code and the confirmatory analysis
code are implemented. The pre-run code review checks them; an illustrative
finding is that the analysis treats folds as independent samples, and the author
corrects it. After the review and response, the user asks to run.

The run completes, the analysis runs, and the experiment moves through
`executed` to `analysed`. The claim evidence and status history are updated. A
result is not shown here; it would come from the actual run.

## 5. Report and finalize

The example updates the change report, records finalization review and responses, and finalizes the version.

The change report links the experiment, its manifest, and curated assets. A
fresh reviewer performs the finalization review. An illustrative finding is that
a claim statement is stronger than the evidence supports; the author revises the
wording and records the response. The user finalizes the change version `v1`.

At finalization, the current method view is synchronized:
`description.md`, `literature_positioning.md`, and `results.md` change together
with `current_change` and `current_version`. Claim evidence in `motivation.md` was already updating
as experiments were analysed.

## 6. A version iteration

The example keeps the same change while creating a new candidate version for a changed grouping rule.

Suppose later work shows that the group-aware split needs a different grouping
rule. The contribution is unchanged, so `example-change` stays the same change;
it gets a candidate version `v2`. The author updates `change.md`, commits the
candidate, records `v2` in `versions.yaml` with `change_class: method`, and runs
the independent review again. The method's `current_change`/`current_version`
remain on the finalized `v1` until `v2` is finalized, and the results from `v1`
stay attached to `v1`. A changed primary claim, estimand, or primary comparison
would instead start a new change.

## What to notice

These bullets highlight the review, gate, analysis, and synchronization lessons of the example.

- Each review is independent and advisory; the user makes the gate decision.
- The design gate approves the design; implementation and execution need
  separate user requests.
- The confirmatory analysis is reviewed before execution; later analysis is
  exploratory unless it belongs to a new approved design.
- The current method view is a finalization snapshot; claims are a live evidence
  register. Formal versions are Git commits indexed by `versions.yaml`; no
  per-version files are created.

See the [workflow](workflow.md), [reviews](reviews.md),
[glossary](../reference/glossary.md), and
[record templates](../../.agents/skills/method-docs/assets/templates/).
