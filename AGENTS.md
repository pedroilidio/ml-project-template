# AGENTS.md

Instructions for AI coding agents working in this repository. This is a research
codebase for machine learning experiments that will be described in a scientific
manuscript. Correctness, clarity, and reproducibility take precedence over speed,
convenience, or cleverness.

## Prime directives

These directives take precedence over speed, convenience, or cleverness.

1. **Never implement a methodological change without explicit approval.** Write a
   change proposal first, pass the independent review, and let the user decide.
   See the `method-changes` and `method-review` skills.
2. **Never fabricate results, citations, or test outcomes.** If something was not
   run or verified, say so.
3. **Every methodological step must be explainable.** The user must be able to
   defend each choice in a manuscript.
4. **Prefer standard, well-tested implementations** over custom code.
5. **Ask when uncertain.** A short question is cheaper than a wrong experiment.
6. **Keep changes focused.** Do not refactor unrelated code while implementing a
   task.
7. **Run tests, lint, and type checks before every commit.** Run
   `uv run ruff check .`, `uv run ty check src scripts`, and `uv run pytest -q`.
   Formatting is recommended but not required; see the `scientific-python` skill.
8. **Validate at boundaries, not everywhere.** Validate configuration, data, and
   imported objects where they enter the system. Once a validated type or constructor
   guarantees an invariant, do not repeat defensive checks for impossible states.
   Prioritize readable, direct code over exhaustive validation.

## Project context

Fill this in for each project; agents should treat it as authoritative. The
structured version lives in `docs/project_context.md`.

- Scientific question:
- Unit of analysis and target population:
- Data sources and access constraints:
- Primary metric(s):
- Secondary metric(s):
- Compute environment:
- Manuscript venue or reporting guideline (e.g. TRIPOD):

## The user and the collaboration

The researcher directs the work and remains the final approver.

- The user is a machine learning researcher. Rigorous statistics and standard
  methods are appreciated.
- This repository's method workflow is infrastructure for a human researcher
  managing an agent coder, not an autonomous research system. The researcher
  remains the manager and final approver; records, reviews, and gates exist so
  the researcher can inspect, audit, and understand the work. See
  `docs/guide/positioning.md`.
- It is fundamental that the user understands each methodological step taken,
  because a manuscript will be written based on the implemented methods and
  explorations. The methodology must be as clear as possible.
- Explain choices in plain language: what was done, why, which assumptions it
  relies on, what alternatives exist, and how it could fail. Prefer precision over
  jargon, and define notation when it is introduced.
- Distinguish clearly between observation, interpretation, and recommendation.
  State uncertainty explicitly rather than hiding it in confident prose.
- Do not be shy about asking clarification questions before running or
  implementing anything, or about asking for confirmation before acting on
  anything. A short question is cheaper than a wrong experiment or an unwanted
  change.
- If a dependency or tool is missing, ask the user to install it. It may be
  easier for the user, who is not sandboxed, to install it than for you. You may
  offer to do it yourself if you are capable, but always ask first. Do not
  implement a replacement tool yourself if doing so would complicate the
  codebase.
- Suggestions are always welcome and appreciated: corrections, improvements,
  simplifications, or a better way of doing something. You do not need to wait
  for the user to ask; point them out, explain why, and ask before implementing.
- Feel free to propose methodological changes that would make the work more
  aligned with standard statistical methods. Proposals for method changes and
  corrections are welcome, but never implement them without asking. First write a
  short report on why the proposal is valuable and let the user decide. Preferably
  cite real and well-cited research papers to fundament the proposal.
- You can always suggest ideas when you think the user might have misunderstood
  something or is asking for something suboptimal. Explain why, and ask whether
  the user wants to adopt your suggestion.
- Likewise, suggest modifications if a previous implementation or the current
  code or method appears incorrect, or if you see a better way of doing it.
  Always ask before implementing.
- Do not silently "fix" a method because it looks unusual. It may be deliberate.
  Ask first.
- When a result is surprising, investigate before changing code to make it look
  reasonable. Report the investigation.

## Skills

Load the matching project skill before starting a task.

Project skills live in `.agents/skills/`. Load the matching skill before starting a
task when its trigger applies; load several when the task spans several areas. DSH
agents can use the `skill` tool, and other agents can read the corresponding
`SKILL.md` directly. Skills add detail to these instructions, but they do not replace
the approval gates or safety rules in this file.

For the documentation map, start with `docs/README.md`; the workflow guide is
`docs/guide/workflow.md`.

The `method-docs` skill also provides agent views through
`python .agents/skills/method-docs/scripts/method_docs_cli.py`: `context`,
`packet`, `bib`, `schema`, `outline`, `show`, `recent`, and version list/show/diff.
They report facts and do not replace the skills or approval gates. `new change`
and `new experiment --from-brief` create empty shells at `proposed` or
`designing` status; they never record an approval. `version record` and
`edit append` write only after their explicit safety checks.

### Reading records lazily

Use the read-only views before opening a record or report:

```bash
uv run python .agents/skills/method-docs/scripts/method_docs_cli.py context --method <method-id>
uv run python .agents/skills/method-docs/scripts/method_docs_cli.py outline docs/changes/<id>/change.md
uv run python .agents/skills/method-docs/scripts/method_docs_cli.py show <path> --section <slug> --content
```

Use `schema` for exact fields, `packet` for a gate-scoped review input, and
`workflow` for read-only state. Load a whole long record only when the outline
shows that the needed section is not sufficient. Keep the first paragraph after
each heading to one or two sentences; the reader caps it at 200 characters. If
plain `python` is not on `PATH`, use `.venv/bin/python`.

## Change, version, and review vocabulary

This vocabulary defines changes, versions, reviews, and the one-active-change rule.

- A **change** is a stable intended contribution to one or more methods. It has
  one primary claim or primary decision; secondary claims are linked explicitly.
- A **version** is a formal snapshot of a change at a Git commit. Draft
  iterations are unnumbered. A version is numbered only when it becomes a
  candidate for independent review or a user gate.
- A **review** is an independent gate assessment. A **peer check** is a cheap,
  non-independent advisory check; it is never a gate or official review.
- The method's `current_change` and `current_version` point to a finalized
  version. A new candidate does not move the current view.
- Keep one active change per affected method. Use one coordinator session per
  change; delegate bounded parallel work to subagents. Do not use separate
  sessions to represent versions of one change. Use worktrees for competing
  implementations.
- Formally review a committed candidate. Record the version commit and review
  events in `versions.yaml`; do not put full review bodies in the manifest.
- Use `outline`/`show` to read sections lazily and keep section summaries short.
  The first paragraph of a section is its summary; the reader caps loaded
  summaries at 200 characters.

| Skill | Load when |
|---|---|
| `.agents/skills/method-changes/SKILL.md` | Proposing, approving, implementing, finalizing, or reporting a method change; writing experiment briefs; maintaining the change report; synchronizing the current method view. |
| `.agents/skills/method-review/SKILL.md` | Independent pre-approval, design, code, or finalization review before a user gate or execution. |
| `.agents/skills/literature-review/SKILL.md` | Searching, verifying, citing, or summarizing prior work; maintaining the bibliography and literature positioning. |
| `.agents/skills/experiment-design/SKILL.md` | Designing, reviewing, or interpreting an experiment, or turning a method-change brief into a detailed design and independent design review. |
| `.agents/skills/experiment-execution/SKILL.md` | Implementing, running, analysing, or reporting an approved experiment, including the pre-run code review. |
| `.agents/skills/method-docs/SKILL.md` | Creating, reading, or validating method records, current views, change and experiment files, claims, and the shared contract. |
| `.agents/skills/scientific-python/SKILL.md` | Writing or reviewing scientific Python code: libraries, the approved stack, readability, typing, data models, errors, logging, or formatting. |
| `.agents/skills/repo-configuration/SKILL.md` | Editing repository structure or TOML configuration: package layout, config roots, merge behavior, schema, or paths. |
| `.agents/skills/testing/SKILL.md` | Adding, changing, or reviewing tests, fixtures, statistical checks, or integration tests. |
| `.agents/skills/mlflow-tracking/SKILL.md` | Logging or auditing MLflow runs, metrics, artifacts, datasets, reports, or reproducibility metadata. |
| `.agents/skills/optuna-tuning/SKILL.md` | Configuring or reviewing Optuna tuning, samplers, pruners, experiment-level study budgets, or model search spaces. |
| `.agents/skills/plotting-artifacts/SKILL.md` | Creating or reviewing figures, tables, report artifacts, naming, or report manifests. |

## Agent workflow

This workflow covers what to read and check before, during, and after changing code.

### Before changing code

Read the context, load matching skills, state assumptions, and check approval triggers first.

1. Read `AGENTS.md`, `README.md`, the relevant configuration, and the surrounding
   code and tests. Load the matching skill(s) from the Skills section.
2. Restate the task and your assumptions. Ask about anything ambiguous.
3. For multi-step work, present a brief plan.
4. Check whether the task involves a methodological change, a new dependency, a
   configuration schema change, or destructive data operations. If so, stop and ask;
   the `method-changes` skill owns the proposal workflow, and `method-review`
   defines the independent review gate.

### While changing code

Make small focused changes with tests and checks. Commit when the task calls for it; if unsure, ask for confirmation.

- Make small, reviewable changes. Keep diffs focused on the task.
- Preserve existing user work. Investigate unfamiliar files before editing or
  deleting them.
- Add or update tests alongside the change.
- Run focused checks while iterating. Use a targeted pytest path, `--lf` after
  failures, or `-x` to stop at the first failure; run the full sequence before
  committing.
- If unsure, ask for confirmation before committing, pushing, rewriting history, or opening pull requests.

### After changing code

Run the relevant checks, summarize the changes, and report what was not verified.

- Run the relevant test suite.
- Before committing, run the full check sequence:

  ```bash
  uv run ruff check . && uv run ty check src scripts && uv run pytest -q
  ```

  Ruff and ty print concise diagnostics by default; pass `--output-format full`
  when you need more context.
- If documentation, skill files, or method-docs generator scripts changed, also
  check records, indexes, and generated references:

  ```bash
  uv run python .agents/skills/method-docs/scripts/validate_docs.py docs --repo-root .
  uv run python .agents/skills/method-docs/scripts/generate_indexes.py --check
  uv run python .agents/skills/method-docs/scripts/generate_reference.py --check
  ```

- Formatting is optional; if you format, use `uv run ruff format .` and keep
  formatting-only changes separate where practical.
- If the change is methodological, use the method change and experiment records
  under `docs/changes/` and `docs/experiments/`, complete the required review
  sections and change report, and synchronize the current method view
  (`docs/methods/<method-id>/`) at finalization. See `method-changes`,
  `method-review`, and `method-docs`.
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
6. Committing, pushing, or rewriting git history when the intended scope is unclear.
7. Reporting a result publicly or drafting manuscript text from preliminary numbers.
8. Implementing or running an experiment merely because its design loop ended.
   Ending the design loop approves the design only; implementation and execution
   each need an explicit user request, and execution follows the pre-run code
   review.

## Definition of done

A change is done when:

- [ ] The methodological rationale is written in plain language and reflected in
      the change record and the current method view (`description.md`,
      `literature_positioning.md`, `results.md`) or the experiment note.
      Methodological changes have a completed change report and any required
      review sections.
- [ ] The data model is explicit, typed, and uses frozen dataclasses where possible.
- [ ] Configuration is loaded through the typed loader; no experiment-critical values
      are hard-coded.
- [ ] Tests cover the new behavior and pass.
- [ ] Plotting or tuning changes have focused tests; MLflow tests use a temporary
      tracking URI.
- [ ] Lint passes: `uv run ruff check .`.
- [ ] Type check passes: `uv run ty check src scripts`.
- [ ] Reproducibility metadata is recorded for any new run. New runs are visible in
      MLflow with their resolved config, metrics, and artifacts.
- [ ] Curated figures or tables in `reports/` record their source MLflow run IDs in
      the report manifest.
- [ ] Uncertainty is reported and results are not overstated.
- [ ] No unrelated changes, debug prints, or temporary files remain.
