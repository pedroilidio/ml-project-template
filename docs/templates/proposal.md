# Method-change proposal: <short title>

> Copy this file to `docs/method_changes/YYYY-MM-DD-<slug>/proposal.md` before
> implementing any methodological change. Keep it short enough to review in one
> sitting; attach long derivations or pilot output as appendices. Do not implement
> until the decision is recorded at the end.
>
> Scale the length to the size of the change, but never omit Sections 3 (Proposed
> change), 6 (Assumptions and failure modes), 10 (Validation plan), or 13 (Decision).

| Field | Value |
| --- | --- |
| Date | YYYY-MM-DD |
| Author | |
| Status | proposed / approved / approved with conditions / rejected / deferred |
| Decision owner | |
| Related experiment or issue | |
| Related proposal(s) | |
| Implementation target | `src/...` |

## 1. Summary

Three to five sentences: what is done now, what you propose, why it is preferable,
and what would change if it is adopted. A reader should be able to make a decision
from this section alone.

## 2. Current approach

- What is currently done?
- Where is it implemented? Link the relevant files and functions.
- What evidence suggests it is inadequate? Be concrete: bias, variance,
  interpretability, assumptions, runtime, or a mismatch with the estimand.
- Is the current approach deliberate? If so, why is it being reconsidered?

## 3. Proposed change

Define the method precisely enough that another researcher could implement it without
guessing.

- **Estimator, algorithm, or test:**
- **Inputs and outputs** (shapes, units, types):
- **Loss, objective, or test statistic:**
- **Hyperparameters and defaults:**
- **Preprocessing and fitting procedure:**
- **Inference or prediction procedure:**
- **Edge cases and failure behavior:**
- **What changes for existing configs, results, or APIs?**

Mathematical definition:

$$
% Write the estimator, objective, test statistic, or update rule here.
$$

If only part of the pipeline changes, state exactly which part changes and which
parts remain fixed.

## 4. Scope

- **In scope:**
- **Out of scope:**
- **Explicitly unchanged:** data, splits, metrics, baselines, reporting, etc.

## 5. Rationale

- Which statistical or scientific problem does this solve?
- Which estimand, assumption, bias, or failure mode does it address?
- Why is this a standard approach in the relevant literature?
- What is the expected effect on bias, variance, calibration, power, or
  interpretability?
- What is the consequence of not changing the current approach?

## 6. Assumptions and failure modes

| Assumption | Why it is needed | How to check it | Consequence if violated |
| --- | --- | --- | --- |
| | | | |

- What could get worse under the proposed change?
- Under what conditions should the change be reverted?
- Which diagnostics or sensitivity analyses will reveal those conditions?

## 7. Evidence

### Literature

| Citation | What it supports | Verified? |
| --- | --- | --- |
| | | yes / no |

Cite real, verifiable sources with authors, year, title, venue, and DOI or stable URL
where available. Prefer primary methodological papers. Do not cite a paper whose
content or metadata you have not checked.

### Pilot, simulation, or preliminary evidence (optional)

Summarize any pilot results. State the sample size, metric, uncertainty, and whether
the analysis was exploratory. Do not present a pilot as confirmatory evidence.

## 8. Alternatives considered

| Alternative | Advantages | Disadvantages | Why not chosen |
| --- | --- | --- | --- |
| Do nothing | | | |
| | | | |

## 9. Expected impact

| Dimension | Expected effect |
| --- | --- |
| Primary and secondary metrics | |
| Uncertainty and statistical inference | |
| Interpretability | |
| Compute and runtime | |
| Data requirements | |
| Manuscript narrative | |
| Timeline | |

## 10. Validation plan

- **Unit tests:**
- **Statistical or simulation checks:**
- **Sanity and leakage checks:**
- **Comparison against a reference implementation:**
- **Acceptance criteria (go/no-go):**
- **Rollback criteria:**

Acceptance criteria should be stated before running the validation, not chosen after
seeing the results.

## 11. Implementation plan

1. ...
2. ...

- **Files and packages affected:**
- **New dependencies** (requires separate approval):
- **Data or configuration changes:**
- **Migration and backward compatibility:**
- **Documentation to update:** `docs/methods.md`, experiment notes, report.
- **Estimated effort:**

## 12. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| | low / medium / high | low / medium / high | |

Consider statistical validity, reproducibility, compute cost, data privacy, and
effects on the manuscript narrative.

## 13. Decision

- [ ] Approved
- [ ] Approved with conditions
- [ ] Rejected
- [ ] Deferred

- **Decision owner:**
- **Date:**
- **Conditions or notes:**

If the change is approved, implement it and then add `report.md` to the same dated
folder using `docs/templates/method-change-report.md`.

## Appendix

Derivations, pilot outputs, additional references, or anything that would interrupt
the main argument.
