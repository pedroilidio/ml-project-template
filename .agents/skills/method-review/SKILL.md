---
name: method-review
description: Use when independently reviewing a method change, experiment design, implemented experiment code, or change finalization before a user approval, execution, or finalization gate, checking methodological and code correctness, simplicity, scientific contribution, novelty, and naming.
---

# Independent method review

This skill defines a critical pre-approval review. The reviewer did not write the
proposal or design and must not edit it. The review is advisory: the user remains
the approver.

## When the review is required

Review before each of these user gates:

- approving a method change;
- ending an experiment design loop;
- finalizing a method change.

Also review implemented experiment code and the confirmatory analysis before it is
executed. This is a pre-execution checkpoint, not a user approval gate. The user
separately authorizes execution after the review.

The authoring skill (`method-changes` or `experiment-design`) must invoke a
fresh reviewer before asking the user for approval. Do not substitute a review by
the authoring agent in the same context. Use a fresh subagent context, not a
forked conversation, and do not disclose the author's reasoning. If the runtime
cannot create a fresh reviewer, stop and ask the user to run the review in a
separate session.

Non-independent peer checks are a cheaper advisory layer and are never a review
gate. They may be repeated on drafts and recorded as an advisory summary. They
must not fill a review summary or authorize a gate.

## Reviewer inputs

Give the reviewer a gate-scoped packet, not the entire record set. Use `outline`
and `show --section` reads to include the relevant sections and prior blocking
findings; the reviewer can ask for more.

Give the reviewer:

- the user's original request and the current scope;
- the project context and the reporting guideline recorded there;
- the change record, experiment record, or change report under review;
- the relevant current method view and earlier accepted changes;
- code references, implementation diffs, tests, and relevant experiment assets;
- the code or exact procedure for the confirmatory analysis, when reviewing a
  pre-execution package;
- the literature rationale, verified sources, and contribution statement;
- the previous blocking findings and author response, if this is a further round;
- known constraints on data, compute, ethics, and time.

The reviewer may read the repository, load other project skills, and run cheap
read-only checks or tests. It must not run expensive jobs, edit files, commit, or
approve a gate.

## Review posture

- Be critical and constructive. Look for the strongest reasons the work could be
  wrong, unidentifiable, unnecessary, or not a scientific contribution.
- Separate blocking issues from improvements and open questions.
- Do not defend the proposal, seek praise, or rearrange prose to make weak work
  look stronger.
- Prefer simpler standard methods when they answer the question. Challenge
  unnecessary complexity and propose concrete alternatives.
- Distinguish observation, inference, and speculation. Do not invent results,
  citations, or tests.
- State what was checked and found sound; silence is not evidence of review.

## External guidance

Use the applicable external reporting guideline as a reference; this skill and
the repository criteria do not replace it. Use the guideline named in
[project_context.md](../../../docs/project_context.md) when one applies. For
ML-based empirical work, the [REFORMS
checklist](https://reforms.cs.princeton.edu/) is the default reference. For
clinical prediction models, use
[TRIPOD+AI](https://doi.org/10.1136/bmj-2023-078378). When preparing a
submission, use the venue's checklist. State in the review section which
guideline you used and which items did not apply; if no guideline applies, say
so. Do not claim compliance with a guideline you did not check.

## Review criteria

### Method and code

- Check the method definition, assumptions, estimand, identification, and
  connection to the claims.
- Look for leakage, invalid evaluation, unfair comparisons, weak baselines,
  omitted uncertainty, confounding, and conclusions the design cannot support.
- Inspect the implementation and tests where code exists. Flag code that does not
  implement the described method, silent failures, leakage, or untested critical
  paths. Run cheap tests. Do not repair the code.
- Load `references/code-review.md` and audit the actual diff against `AGENTS.md`,
  `scientific-python`, `testing`, and `repo-configuration`.
- Check that the implementation is reproducible and that commands, data versions,
  configuration, and assets are recorded where applicable.

### Scientific contribution and novelty

- Require an explicit contribution statement: contribution type, closest prior
  work, specific delta, scientific question, and what would be learned even if the
  method does not win.
- Compare the claim with the literature. Name the closest work and the precise
  difference. Do not accept “new” or “improved” without evidence.
- Distinguish methodological, theoretical, empirical, benchmark/data, and
  application contributions. If the work is an application or routine combination,
  say so plainly and suggest honest positioning.
- Ask whether the work tests something scientifically useful, not merely whether
  it can be run.

### Experiment design

- Use the `experiment-design` criteria for estimands, baselines, splits, leakage,
  metrics, comparisons, uncertainty, subgroup analyses, and exploratory versus
  confirmatory work.
- Check that the experiment briefs and design actually test the stated claims and
  that the analysis plan can distinguish the proposed method from the baselines.
- Check that the design identifies the confirmatory analysis that will inform the
  primary decision; anything later is exploratory unless covered by a new
  approved design.
- Flag experiments that are too broad, too expensive, underpowered, or unlikely to
  change a decision.

### Simplicity, alternatives, and labels

- Ask whether a simpler method, baseline, or experiment answers the question.
- Propose clear alternatives when a component is overcomplicated or redundant.
- Suggest better names, labels, metric names, and terminology when they reduce
  ambiguity. Do not rename without user approval.

### Finalization reviews

- Check that the change report, experiment reports, claim evidence, and current
  method view agree.
- Check that the reported claims do not exceed the evidence, that failures and
  inconclusive results are reported, and that the contribution statement has not
  drifted.
- Confirm that the confirmatory analysis approved in each executed experiment was
  covered by its pre-run code review.
- Confirm the required review sections and author responses exist.

### Pre-run code review

- Review the actual implemented experiment code, tests, commands, and diff before
  execution. The design review cannot see code that was written afterward.
- Include the implementation of the confirmatory analysis identified in the
  approved design. Analysis written or changed after seeing results is
  exploratory, not confirmatory evidence.
- Use the code-review checklist. Pay particular attention to unapproved
  dependencies, reuse of existing utilities, vectorized numerical code, concise
  documentation, tests, and reproducibility.
- Record the review as `## Code review` in the experiment record.
- If the review finds that the approved design no longer fits, say so explicitly;
  the experiment returns to `designing`, reruns design review, and repeats the
  user design gate before execution.

## Output

Return a review section for the record. Use the matching section title:
`Pre-approval review` in a change record, `Design review` in an experiment
record, `Code review` for a pre-execution review, and `Finalization review` in a
change report.

Return the structured summary separately:

```yaml
reviewer: independent-subagent
verdict: ready
reviewed_at: 2026-01-01T00:00:00+00:00
```

The authoring agent records it under `pre_approval_review`, `design_review`,
`code_review`, or `finalization_review`; it is not repeated as a body line. The
verdict is `ready` or `revise`.

Formal reviews attach to a numbered candidate version and its commit. Record the
gate, round, reviewer, verdict, and time in that version's `reviews` list as well
as the record summary. A full review is required for the first round. A
blocker-only fix may receive one delta verification by the same independent
reviewer (or a fresh reviewer given the prior blocking findings and the diff).
New non-blocking suggestions do not create a new round. A scope change requires
a new candidate and a full review.

```markdown
## Pre-approval review

### Blocking findings

1. [location] Issue. Why it matters. Suggested action.

### Contribution and novelty

...

### Method and code

...

### Experiment design

...

### Simplicity and alternatives

...

### Naming and labels

...

### Checked without findings

...
```

- Give each finding a location, why it matters, and a concrete action.
- The reviewer never writes a final approval or edits the reviewed record.
- Preserve the reviewer's findings. The author appends an `### Author response`
  subsection after receiving the review: accepted (with what changed), declined
  (with reasons), or deferred (with why and when it will be revisited).
- The authoring agent must resolve or explicitly decline every blocking finding
  before asking the user for approval. If the changes are substantial, run a fresh
  review again. Do not turn a full review into an unbounded sequence of review
  rounds; stop at the user gate and let the user decide whether to continue.

## Invocation

Before invoking, build the reviewer packet from the record under review:

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py packet <record-id> \
  --gate pre-approval|design|code|finalization \
  --version vN --request "<user request and scope>"
```

The command prints a packet path and a short invocation prompt. Pass both to the
fresh reviewer instead of reading and copying all linked records yourself. The
packet contains the version's records and the explicit user request; it is
ephemeral and must not be committed. The reviewer still loads this skill and may
inspect repository code and linked paths. The committed candidate is the
immutable review input; the packet identifies its hash.

The authoring agent starts a fresh subagent with this skill and a prompt like:

> Review the attached proposal as an independent reviewer. Load the `method-review`
> skill and return the required review section. You did not write this work and
> must not edit files or approve it. Identify blocking methodological, code,
> novelty, simplicity, and naming issues. Use the listed materials and inspect the
> repository where useful. Do not ask me for my justification; judge the written
> record and the evidence directly.

The main agent then records the review, answers it, and only then asks the user for
the relevant decision.

For the human guide to review gates, see
[docs/guide/reviews.md](../../../docs/guide/reviews.md).
