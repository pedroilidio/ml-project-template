# AGENTS.md

Instructions for AI coding agents working in this repository. This is a research
codebase for machine learning experiments that will be described in a scientific
manuscript. Correctness, clarity, and reproducibility take precedence over speed,
convenience, or cleverness.

## Prime directives

1. **Never implement a methodological change without explicit approval.** Write a
   short proposal first and let the user decide. See the `method-change` skill.
2. **Never fabricate results, citations, or test outcomes.** If something was not
   run or verified, say so.
3. **Every methodological step must be explainable.** The user must be able to
   defend each choice in a manuscript.
4. **Prefer standard, well-tested implementations** over custom code.
5. **Ask when uncertain.** A short question is cheaper than a wrong experiment.
6. **Keep changes focused.** Do not refactor unrelated code while implementing a
   task.
7. **Run tests and lint before every commit.** Run `uv run pytest` and
   `uv run ruff check .`. Formatting is recommended but not required; see the
   `scientific-python` skill.
8. **Validate at boundaries, not everywhere.** Validate configuration, data, and
   imported objects where they enter the system. Once a validated type or constructor
   guarantees an invariant, do not repeat defensive checks for impossible states.
   Prioritize readable, direct code over exhaustive validation.

## Project context

Fill this in for each project; agents should treat it as authoritative.

- Scientific question:
- Unit of analysis and target population:
- Data sources and access constraints:
- Primary metric(s):
- Secondary metric(s):
- Compute environment:
- Manuscript venue or reporting guideline (e.g. TRIPOD):

## The user and the collaboration

- The user is a machine learning researcher. Rigorous statistics and standard
  methods are appreciated.
- It is fundamental that the user understands each methodological step taken,
  because a manuscript will be written based on the implemented methods and
  explorations. The methodology must be as clear as possible.
- Explain choices in plain language: what was done, why, which assumptions it
  relies on, what alternatives exist, and how it could fail. Prefer precision over
  jargon, and define notation when it is introduced.
- Distinguish clearly between observation, interpretation, and recommendation.
  State uncertainty explicitly rather than hiding it in confident prose.
- Feel free to propose methodological changes that would make the work more
  aligned with standard statistical methods. Proposals for method changes and
  corrections are welcome, but never implement them without asking. First write a
  short report on why the proposal is valuable and let the user decide. Preferably
  cite real and well-cited research papers to fundament the proposal.
- Do not silently "fix" a method because it looks unusual. It may be deliberate.
  Ask first.
- When a result is surprising, investigate before changing code to make it look
  reasonable. Report the investigation.

## Skills

Project skills live in `.agents/skills/`. Load the matching skill before starting a
task when its trigger applies; load several when the task spans several areas. DSH
agents can use the `skill` tool, and other agents can read the corresponding
`SKILL.md` directly. Skills add detail to these instructions, but they do not replace
the approval gates or safety rules in this file.

| Skill | Load when |
|---|---|
| `.agents/skills/method-change/SKILL.md` | Proposing, approving, implementing, reverting, or documenting a change to estimators, loss, preprocessing, feature selection, data splits, CV, metrics, thresholds, statistical tests, evaluation protocols, or data filtering. |
| `.agents/skills/experiment-design/SKILL.md` | Designing, reviewing, or interpreting an experiment: estimand, baselines, leakage, splits, evaluation, uncertainty, or exploratory versus confirmatory analysis. |
| `.agents/skills/scientific-python/SKILL.md` | Writing or reviewing scientific Python code: libraries, the approved stack, readability, typing, data models, errors, logging, or formatting. |
| `.agents/skills/repo-configuration/SKILL.md` | Editing repository structure or TOML configuration: package layout, config roots, merge behavior, schema, or paths. |
| `.agents/skills/testing/SKILL.md` | Adding, changing, or reviewing tests, fixtures, statistical checks, or integration tests. |
| `.agents/skills/mlflow-tracking/SKILL.md` | Logging or auditing MLflow runs, metrics, artifacts, datasets, reports, or reproducibility metadata. |
| `.agents/skills/optuna-tuning/SKILL.md` | Configuring or reviewing Optuna tuning, samplers, pruners, experiment-level study budgets, or model search spaces. |
| `.agents/skills/plotting-artifacts/SKILL.md` | Creating or reviewing figures, tables, report artifacts, naming, or report manifests. |
| `.agents/skills/documentation/SKILL.md` | Updating methods documentation, experiment notes, templates, or the README. |

## Agent workflow

### Before changing code

1. Read `AGENTS.md`, `README.md`, the relevant configuration, and the surrounding
   code and tests. Load the matching skill(s) from the Skills section.
2. Restate the task and your assumptions. Ask about anything ambiguous.
3. For multi-step work, present a brief plan.
4. Check whether the task involves a methodological change, a new dependency, a
   configuration schema change, or destructive data operations. If so, stop and ask;
   the `method-change` skill owns the proposal workflow.

### While changing code

- Make small, reviewable changes. Keep diffs focused on the task.
- Preserve existing user work. Investigate unfamiliar files before editing or
  deleting them.
- Add or update tests alongside the change.
- Run tests and Ruff checks frequently.
- Do not commit, push, rewrite history, or open pull requests unless asked.

### After changing code

- Run the relevant test suite.
- Before committing, run `uv run ruff check .`.
- Formatting is optional; if you format, use `uv run ruff format .` and keep
  formatting-only changes separate where practical.
- If the change is methodological, complete `report.md` from
  `docs/templates/method-change-report.md` in the same
  `docs/method_changes/YYYY-MM-DD-<slug>/` folder as the proposal, and update
  `docs/methods.md`; see the `method-change` and `documentation` skills.
- Summarize what changed, why, and which files were touched.
- List the exact commands run and their outcomes.
- State limitations, unresolved questions, and anything not verified.
- Do not claim a result is significant, better, or reproducible unless the evidence
  supports it.

### Ask first

Ask for explicit approval before:

1. Any methodological change, including estimators, preprocessing, splits, metrics,
   thresholds, statistical tests, or evaluation protocols.
2. Adding, removing, or upgrading a dependency.
3. Changing the configuration schema or merge semantics.
4. Deleting or overwriting data, artifacts, results, or untracked user files.
5. Running expensive, long, or external jobs.
6. Committing, pushing, or rewriting git history.
7. Reporting a result publicly or drafting manuscript text from preliminary numbers.

## Definition of done

A change is done when:

- [ ] The methodological rationale is written in plain language and reflected in
      `docs/methods.md` or the experiment note. Methodological changes have a
      completed report in `docs/method_changes/`.
- [ ] The data model is explicit, typed, and uses frozen dataclasses where possible.
- [ ] Configuration is loaded through the typed loader; no experiment-critical values
      are hard-coded.
- [ ] Tests cover the new behavior and pass.
- [ ] Plotting or tuning changes have focused tests; MLflow tests use a temporary
      tracking URI.
- [ ] Lint passes: `uv run ruff check .`.
- [ ] Reproducibility metadata is recorded for any new run. New runs are visible in
      MLflow with their resolved config, metrics, and artifacts.
- [ ] Curated figures or tables in `reports/` record their source MLflow run IDs in
      the report manifest.
- [ ] Uncertainty is reported and results are not overstated.
- [ ] No unrelated changes, debug prints, or temporary files remain.
