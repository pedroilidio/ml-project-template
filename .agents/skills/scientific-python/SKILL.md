---
name: scientific-python
description: Use when writing or reviewing scientific Python code in this repository, including library selection, the approved stack, readability, type hints, dataclasses and the data model, errors and logging, and formatting.
---

# Scientific Python standards

Load this skill when writing or reviewing scientific Python code in this repository.

## Libraries

- Use `numpy`, `scipy`, and `scikit-learn` whenever possible instead of implementing
  functionality from scratch.
- Do not reimplement standard metrics, splitters, scalers, statistical tests, or
  estimators that these libraries already provide.
- If a needed method is unavailable, implement it as a small, documented, tested
  function and cite the source.
- Propose new dependencies if they would simplify the code. Prefer standard,
  well-maintained packages such as `numpy` or `scipy`.
- Ask before adding any dependency. The proposal should state the purpose, why the
  existing stack is insufficient, alternatives, license, maintenance status, and
  install cost.
- Prefer the standard library for trivial functionality. Do not add a dependency for
  a one-line helper.
- Use `statsmodels` for inferential models and diagnostics when appropriate, but
  propose it first.
- Use `pandas` when tabular indexing and labeling materially improve clarity, and
  for long-form result tables used by plotting; otherwise prefer NumPy arrays and
  explicit dataclasses.
- Use `matplotlib` and `seaborn` for figures. Label axes with units, save figures to
  files, and avoid chartjunk.
- If deep learning is used, prefer a standard framework (e.g. PyTorch) and apply the
  same reproducibility, evaluation, and data-leakage rules.

## Approved core stack

The following are approved and form the default stack. Do not build replacements for
them. Adding anything else still requires the dependency-approval process above.

| Layer | Use |
| --- | --- |
| Run tracking and artifacts | `mlflow` |
| Configuration and experiment specs | `pydantic` dataclasses |
| Hyperparameter tuning | `optuna` |
| Numerical and statistical work | `numpy`, `scipy`, `scikit-learn`, `statsmodels` |
| Plotting | `matplotlib`, `seaborn`, `pandas`, scikit-learn Display objects |
| Testing, formatting, and type checking | `pytest`, `ruff`, `ty` |

`DVC` is not part of the current stack. Revisit it only when data outgrow Git or
pipeline caching becomes painful. Record dataset provenance and content digests in
MLflow in the meantime.

Read `references/code-standards.md` for the detailed rules on readability, type hints, dataclasses, errors and I/O, and formatting.
