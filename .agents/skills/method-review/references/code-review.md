# Code review checklist

Use this reference when a review includes existing or newly implemented code.
The reviewer loads it, checks the actual diff and tests, and reports findings. It
does not rewrite the code.

This is an audit lens, not a replacement for the project standards. Read
`AGENTS.md` and load `scientific-python`, `testing`, and `repo-configuration` as
relevant; use those files as the source of truth.

## Dependencies and environment

- Flag any new dependency, version change, install command, or lockfile change
  that was not explicitly approved by the user.
- Check that code uses the approved stack and existing repository utilities before
  adding a package or reimplementing a helper.
- Verify that environment fixes, generated files, and temporary workarounds do not
  leak into the repository.

## Reuse and numerical code

- Check whether an existing repository utility or a standard `numpy`, `scipy`,
  `scikit-learn`, `statsmodels`, or pandas operation already does the work.
- Use vectorized NumPy patterns for genuine numerical work when they remain
  readable. Do not trade clarity for small or speculative speedups.
- Flag unnecessary complexity, duplicated logic, and machinery that does not
  serve the method or design.
- Check for leakage, seed handling, shape handling, missing values, and unsafe
  assumptions.

## Clarity and documentation

- Check names, type hints, small functions, explicit errors, and logging.
- Comments explain why, not what. Docstrings should state behavior, assumptions,
  and units without restating the code.
- Flag over-verbose documentation, stale comments, debug prints, dead code, and
  magic values.
- Check that no secrets, credentials, absolute paths, or machine-specific details
  are committed.

## Tests and reproducibility

- Check that critical paths and edge cases have tests and that existing tests were
  not weakened or skipped.
- Compare code with the method and experiment design; flag implementation drift,
  silent fallbacks, and untested branches.
- Check that seeds, resolved configuration, commands, data versions, and run
  records are captured where the experiment requires them.
- Run the relevant cheap tests and lint checks. Report the exact commands and
  outcomes.

## Findings

- Classify findings as blocking or suggestions.
- Give each a file and line, why it matters, and a concrete action.
- State what was checked and found sound.
- Preserve the reviewer findings. The author adds a separate response: accepted
  with what changed, declined with reasons, or deferred with when it will be
  revisited.
