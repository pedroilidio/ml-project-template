---
name: method-change
description: Use when proposing, approving, implementing, reverting, or documenting a methodological change to estimators, loss, preprocessing, feature selection, data splits, cross-validation, metrics, thresholds, statistical tests, evaluation protocols, or data filtering.
---

# Methodological change workflow

Load this skill before making or documenting a change to the experiment method.

## Proposing methodological changes

A methodological change includes any change to the estimator, loss, preprocessing,
feature selection, data split, cross-validation scheme, metric, threshold,
statistical test, evaluation protocol, or data filtering.

Before implementing such a change:

1. Stop and write a proposal using `docs/templates/proposal.md`. Copy it to
   `docs/method_changes/YYYY-MM-DD-short-title/proposal.md`. For truly trivial
   changes, a concise report in chat may be acceptable, but any change that affects
   the method should be documented in a proposal file.
2. Wait for explicit approval. Do not implement "while waiting".

The proposal must cover:

- the current approach and why it is being questioned;
- the proposed change, stated precisely;
- the statistical or scientific rationale;
- assumptions, failure modes, and what could get worse;
- evidence from real, verifiable, well-cited literature;
- expected impact on results, cost, and timeline;
- a minimal implementation and validation plan;
- alternatives considered.

Citation rules:

- Cite real papers with authors, year, title, and venue. Include a DOI or stable URL
  when available.
- Prefer primary sources and highly cited methodological papers over blog posts.
- Verify that the citation exists and supports the claim. If you cannot verify it,
  label it as unverified rather than inventing details.
- Never fabricate a reference, page number, or finding.

## Recording implemented methodological changes

After an approved methodological change is implemented:

1. Copy `docs/templates/method-change-report.md` to
   `docs/method_changes/YYYY-MM-DD-short-title/report.md`, in the same folder as the
   approved proposal.
2. Record the method as implemented, deviations from the proposal, validation,
   results, reproducibility details, limitations, and a manuscript-ready methods
   paragraph.
3. Update `docs/methods.md` so it remains the current canonical description.
4. Keep the proposal and report together, and link the commit and run directories.

The report describes what was actually done, not what was planned. If implementation
deviates from the approved proposal in a way that affects the method, stop and ask for
approval first, then document the approved deviation. If the change was reverted, still
complete the report and state why.

## Templates

## Appendix A: Method-change templates

Two templates support the method-change workflow:

- `docs/templates/proposal.md` — use before implementing a methodological change.
  Copy it to `docs/method_changes/YYYY-MM-DD-<slug>/proposal.md`.
- `docs/templates/method-change-report.md` — use after implementation. Copy it to
  `docs/method_changes/YYYY-MM-DD-<slug>/report.md`, in the same folder as the
  proposal.

The proposal is an argument for a change; the report is a record of what was actually
implemented, including deviations, validation, results, reproducibility details, and a
manuscript-ready methods paragraph. Neither replaces `docs/methods.md`, which always
describes the current methodology.
