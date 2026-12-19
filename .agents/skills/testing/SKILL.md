---
name: testing
description: Use when adding, changing, or reviewing tests, including fixtures, statistical and leakage tests, integration tests, and verification commands.
---

# Tests

- Use `pytest` for unit tests.
- Tests should be deterministic, fast, and independent. Use small synthetic fixtures;
  do not depend on network access or large external datasets.
- Use `tmp_path` for filesystem tests.
- Test contracts, not implementation details:
  - shapes, dtypes, and units;
  - edge cases: empty input, single class, missing values, extreme values;
  - invariances and equivariances where relevant;
  - reproducibility with a fixed seed;
  - leakage guards: preprocessing must be fit on training data only.
- Test statistical code against reference implementations in `scipy` or
  `scikit-learn`, and against known analytical results where possible. Use
  `pytest.approx` or `numpy.testing` with justified tolerances.
- Add a regression test for every bug fix.
- Test plotting specs on small synthetic frames. Use the `Agg` backend, assert the
  expected artists or table contents, and save into `tmp_path`.
- Test MLflow integration against a temporary tracking URI or a mocked client; never
  require a running MLflow server.
- Test Optuna helpers with small in-memory or temporary SQLite studies. Do not run
  long tuning jobs in the default test suite.
- Mark slow, integration, or GPU tests and keep the default suite runnable locally.
- Do not weaken, skip, or delete a test merely to make a change pass. If a test is
  wrong, explain why and ask before removing it.
- Run the relevant tests before claiming completion, and report the exact command and
  outcome.
