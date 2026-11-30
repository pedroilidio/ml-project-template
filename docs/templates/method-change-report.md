# Method-change report: <short title>

> Copy this file to `docs/method_changes/YYYY-MM-DD-<slug>/report.md` after
> implementing an approved methodological change, in the same folder as its
> `proposal.md`. Record what was actually done, not what was planned. This report is
> the source for `docs/methods.md` and the manuscript's Methods section. Complete it
> even if the change was reverted.
>
> Scale the length to the size of the change, but never omit Sections 3 (Method as
> implemented), 4 (Deviations), 9 (Reproducibility record), or 10 (Manuscript-ready
> methods paragraph).

| Field | Value |
| --- | --- |
| Date | YYYY-MM-DD |
| Author | |
| Status | implemented / partially implemented / reverted |
| Proposal | `docs/method_changes/.../proposal.md` |
| Commit(s) | `<hash>` |
| Run(s) | `runs/...` |
| Resolved config | `runs/.../config.toml` |
| Related experiment note(s) | `docs/experiments/...` |

## 1. Summary

Three to five sentences: what changed, why, what was observed, and whether the change
was adopted. Mention any important deviation from the proposal.

## 2. Scope of implementation

- **Implemented:**
- **Not implemented:**
- **Files and packages changed:**
- **Public API or configuration changes:**
- **Dependencies added, removed, or changed:**
- **Effect on existing results:** which results must be re-run?

## 3. Method as implemented

Describe the implementation, not the intention. This section must be precise enough
to reproduce the method and to draft the manuscript.

- **Estimator, algorithm, or test:**
- **Notation:**
- **Libraries and functions used:**
- **Inputs and outputs** (shapes, units, types):
- **Loss, objective, or test statistic:**
- **Hyperparameters and defaults:**
- **Preprocessing and fitting procedure:**
- **Training or optimization procedure:**
- **Inference or prediction procedure:**
- **Numerical details** (tolerances, convergence criteria, dtype):
- **Random seeds and RNG handling:**
- **Edge cases and error behavior:**

Mathematical definition:

$$
% Write the estimator, objective, test statistic, or update rule as implemented.
$$

## 4. Deviations from the approved proposal

| Planned | Actual | Reason | Approved? |
| --- | --- | --- | --- |
| | | | yes / no / not required |

If a deviation affects the method and was not approved, stop and request approval
before proceeding. Do not retroactively describe an unapproved change as approved.

## 5. Data and evaluation protocol

- **Datasets and versions or hashes:**
- **Splits and grouping:**
- **Leakage controls:**
- **Baselines:**
- **Metrics:**
- **Statistical tests and multiplicity correction:**
- **Decision thresholds and how they were chosen:**

## 6. Validation performed

| Check | Acceptance criterion | Result | Evidence |
| --- | --- | --- | --- |
| Unit tests | | pass / fail | |
| Reference implementation comparison | | pass / fail | |
| Simulation or sanity check | | pass / fail | |
| Leakage check | | pass / fail | |
| Acceptance criteria | | met / not met | |

- **Commands run:**
- **Tests added:**
- **Rollback criteria triggered?**
- **Anything not verified:**

## 7. Results

Report estimates with uncertainty. Do not report only the best run or the best seed.

| Run | Configuration | Metric | Estimate | Uncertainty |
| --- | --- | --- | --- | --- |
| | | | | |

- **Figures and tables:**
- **Negative or inconclusive results:**
- **Sensitivity to seeds, hyperparameters, or data:**
- **Compute used:**
- **Existing results affected:**

## 8. Interpretation and limitations

- What can be concluded?
- What cannot be concluded?
- Which assumptions were checked, and which remain untested?
- What are the threats to internal, external, and statistical validity?
- What would change the conclusion?
- How does this relate to the original hypothesis or estimand?
- Is the result exploratory or confirmatory?

## 9. Reproducibility record

- **Git commit and dirty state:**
- **Exact command:**
- **Resolved configuration snapshot:**
- **Environment and lock file:**
- **Seeds:**
- **Data version or content hash:**
- **Hardware and backend:**
- **Artifacts, logs, and figures:**
- **Determinism notes:**

## 10. Manuscript-ready methods paragraph

Write concise prose suitable for the Methods section. Include the method, the
preprocessing, the evaluation protocol, and citations. Do not include results here.
The paragraph must match the code and `docs/methods.md`.

> ...

## 11. Follow-ups

- [ ] Update `docs/methods.md`.
- [ ] Add or update the experiment note in `docs/experiments/`.
- [ ] Add or update regression tests.
- [ ] Remove temporary flags, scripts, and debug code.
- [ ] Re-run affected experiments.
- [ ] ...

**Open questions:**

## 12. Approval and status

- **Implementation reviewed by:**
- **Review date:**
- **Final status:** adopted / reverted / pending
- **Notes:**

## Appendix

Derivations, additional results, logs, or details that would interrupt the main
report.
