---
name: documentation
description: Use when updating methods documentation, experiment notes, report manifests, templates, or the README.
---

# Documentation

- Maintain `docs/methods.md` as the current methodological description: estimand,
  data, preprocessing, model, training procedure, evaluation, statistical tests,
  assumptions, and citations.
- Keep method-change proposals in `docs/method_changes/`, created from
  `docs/templates/proposal.md`.
- Record every implemented methodological change in the same
  `docs/method_changes/YYYY-MM-DD-<slug>/` folder as `report.md`, created from
  `docs/templates/method-change-report.md`. This includes changes that were
  partially implemented or reverted.
- Maintain one short note per experiment in `docs/experiments/`:
  question, hypothesis, data, configuration, command, results, interpretation, and
  decision (including "do not pursue"). Include the MLflow run IDs and the source
  runs for any figures or tables.
- Keep templates in `docs/templates/`. Update the template when the required content
  of a proposal or report changes.
- Keep `README.md` focused on setup, commands, and repository layout.
- Update documentation in the same change as the code. If code and documentation
  disagree, fix both before finishing.
- When implementing a non-obvious method, update `docs/methods.md` and the
  method-change report with the equations and assumptions needed for the manuscript.
