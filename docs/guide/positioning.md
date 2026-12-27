# Positioning: a researcher-managed agent workflow

This page records the design stance, the closest related work, and the practices
this repository borrows. It is a focused scan dated 2026-12-19, not a systematic
review and not a claim of priority. The workflow's existing names are kept
throughout; the sources below are points of comparison, not replacement
terminology.

## Design stance

The workflow is infrastructure for a human researcher who sets the science, approves gates, and remains the final decision-maker.

This workflow is infrastructure for a human researcher managing an agent coder.
The researcher sets the scientific question and method, decides whether to
approve a method change, ends the design loop, authorizes implementation and
execution, and decides when a change is final. The agent drafts records,
writes code, runs approved work, and answers review findings. Records, reviews,
and user gates exist so the researcher can inspect, audit, and understand the
whole process. They are not a step toward autonomous research.

Reviews are second readings by an agent in a fresh context. They are advisory:
the researcher remains the approver and owns the scientific judgement. The
separate implementation and execution requests, and the user gates, are part of
that stance rather than overhead.

## How the records support inspection

This table maps each researcher question to the record where its answer lives.

| Researcher question | Where the answer lives |
| --- | --- |
| What method change is proposed, and why? | The method change's contribution and novelty, literature rationale, and experiment briefs; the current method view and the change history show what is accepted and what is proposed. |
| How will the claim be tested? | The experiment brief and the experiment design: question and estimand, baselines, metrics, splits and leakage controls, uncertainty, and the confirmatory analysis. |
| What did the agent actually do? | The experiment record's status history and commands, its MLflow runs, the report manifest, and the review sections with their author responses. |
| What is accepted now, and how strong is the evidence? | The current method view (`description.md`, `literature_positioning.md`, `results.md`) and the method motivation's claims, evidence, and status histories. |
| What did not work or was not accepted? | Rejected or deferred changes, failed or abandoned experiments, and claim status histories. The records stay in the history. |
| Who decided? | The user gates. Review summaries and verdicts are advisory inputs; they do not approve a record. |

## Related work

Several agent-facing systems share parts of this pattern. They are design
references, not runtimes adopted by this repository; this is a positioning
note, not an evaluation.

- **Amplify** is a skills-based research workflow with phases, human gates, and
  an integrity discipline; it targets autonomous, AI-conducted research
  [@zhang2026formalized]. Its [repository](https://github.com/EvoClaw/amplify)
  is public.
- **Paper Pilot** studies human approval gates, claim classification, advisory
  LLM review, and evidence-locked change for scientific manuscript generation
  [@jha2026paperpilot].
- **Agent-Native Research Artifacts (ARA)** represent claims, evidence,
  experiment history, and exploration history in a structured research package;
  its Live Research Manager is an agent skill [@liu2026ara]. The
  [repository](https://github.com/Orchestra-Research/Agent-Native-Research-Artifact)
  is public.
- **Research OS** and **ResearchOS CI** are related infrastructure for typed
  protocols, provenance, review gates, and pre-change verification. The
  [Research OS package](https://pypi.org/project/research-os/) and the
  [ResearchOS CI package](https://pypi.org/project/researchos-ci/) are public.
- **Research-agent skill libraries**, notably K-Dense's Scientific Agent Skills
  [@kassis2026scientific] and KalarisLabs'
  [Research Agent Skills](https://github.com/KalarisLabs/research-agent-skills),
  collect reusable procedures for literature, design, analysis, and review.
- **Spec-driven software workflows**, such as
  [GitHub Spec Kit](https://github.com/github/spec-kit) and
  [BMAD](https://github.com/bmad-code-org/BMAD-METHOD), make persistent
  specifications, plans, tasks, and review stages the unit of agent work.

## Practices borrowed

The workflow borrows change control, decision records, and review practices from established scientific and software processes.

| Practice | What this workflow takes from it |
| --- | --- |
| Change control and decision records | A method change is kept as a record of one intended contribution, with versions for method/design/evidence snapshots; the accepted current method view is separate from the proposal and its history. An approved version is not silently rewritten. |
| Spec-driven work contracts | The method change is reviewed before the method change is implemented, and the experiment design is reviewed before the experiment is implemented, so the researcher can inspect the intended work and not only its result. |
| Registered Reports and preregistration | The experiment design is approved before execution, and the design identifies the confirmatory analysis; analyses outside that design are exploratory [@chambers2013registered; @jankowsky2026registered]. |
| Claim–evidence traceability | Claims carry evidence outcomes and status histories, experiment records link to method changes and claims, and failed or abandoned work stays in the history [@liu2026ara; @jha2026paperpilot]. |
| Structured review with an author response | A fresh reviewer checks the record, the author answers its findings, and the user makes the separate approval decision. Review is an input to inspection, not an authority that replaces the researcher. |
| Reporting guidelines | Reviewers use the applicable external reporting guideline as a reference; REFORMS is the default starting point for ML-based empirical work and TRIPOD+AI for clinical prediction models [@kapoor2024reforms; @collins2024tripodai]. A venue checklist is used when preparing a submission. |
| Agent Skills packaging | Procedures are kept as separate skills with short resident descriptions and fuller bodies loaded when needed, following the [Agent Skills specification](https://agentskills.io/specification). |

Most of these practices are already implemented by the workflow. The small
addition made alongside this page is that `method-review` points reviewers to
the applicable external reporting guideline when one applies. That is a review
reference, not a new gate, record, or approval.

## Deliberately not borrowed

The workflow deliberately avoids autonomous loops, multi-agent voting, and external runtimes as the source of truth.

- autonomous research loops or unattended continuation;
- multi-agent debate or tournament verdicts, or an automated reviewer as the
  decision-making authority;
- an external artifact format or runtime as the repository's source of truth;
- additional bookkeeping layers merely to match other systems, including
  design-amendment, protocol-deviation, and analysis-log sections; the existing
  records and reviews are the inspection surface;
- new names for existing records or statuses;
- content-hash or tamper-evident registration; the records' status histories
  and the repository history remain the available record of what was approved.

## Limits and maintenance

The workflow's limits include agent review fallibility and the maintenance needed to keep the records and skills current.

- A fresh-context review is a second reading by an agent, not external peer
  review. Model reviewers can be wrong and can share their base model's blind
  spots. Evidence on self-correction [@huang2024selfcorrect] and evaluator
  self-preference [@panickssery2024selfpreference] cautions against treating
  the review as validation. The user gates are the decision points.
- The validator checks record structure, links, statuses, and required review
  sections. It does not establish that a claim is true or a method is sound.
- This is internal infrastructure for one researcher's repository; it is not a
  general research platform or a substitute for peer review.
- The landscape is moving quickly. The sources here include 2026 preprints and
  early tools; treat the page as a dated snapshot and revisit it if the workflow
  adopts or compares new systems.

The workflow does not claim originality. It is a small, inspectable integration
of established ideas; its value for this repository is fit and legibility, not
novelty. The current structure already carries most of these practices, and
further process changes should justify themselves by improving what the
researcher can inspect and understand.

## Primary sources

These sources motivate the workflow's review and reporting stance.

- [Chambers, Registered Reports: A new publishing initiative at Cortex (2013)](https://doi.org/10.1016/j.cortex.2012.12.016)
- [Jankowsky et al., How Registered Reports can improve trust in machine learning research (2026)](https://doi.org/10.1038/s41562-026-02586-2)
- [Kapoor et al., REFORMS (2024)](https://doi.org/10.1126/sciadv.adk3452)
- [Collins et al., TRIPOD+AI statement (2024)](https://doi.org/10.1136/bmj-2023-078378)
- [Zhang and Zhao, Formalized scientific methodology enables rigorous AI-conducted research across domains (2026)](https://doi.org/10.64898/2026.03.02.709102)
- [Jha et al., Paper Pilot (2026)](https://arxiv.org/abs/2608.28596)
- [Liu et al., The Last Human-Written Paper: Agent-Native Research Artifacts (2026)](https://arxiv.org/abs/2604.24658)
- [Kassis et al., Scientific Agent Skills (2026)](https://arxiv.org/abs/2609.00065)
- [Huang et al., Large Language Models Cannot Self-Correct Reasoning Yet (2024)](https://arxiv.org/abs/2310.01798)
- [Panickssery et al., LLM Evaluators Recognize and Favor Their Own Generations (2024)](https://arxiv.org/abs/2404.13076)
