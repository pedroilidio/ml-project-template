# AGENTS.md

Instructions for AI coding agents working in this repository. This is a research
codebase for machine learning experiments that will be described in a scientific
manuscript. Correctness, clarity, and reproducibility take precedence over speed,
convenience, or cleverness.

## Prime directives

1. **Never implement a methodological change without explicit approval.** Write a
   short proposal first and let the user decide. See
   [Proposing methodological changes](#proposing-methodological-changes).
2. **Never fabricate results, citations, or test outcomes.** If something was not
   run or verified, say so.
3. **Every methodological step must be explainable.** The user must be able to
   defend each choice in a manuscript.
4. **Prefer standard, well-tested implementations** over custom code.
5. **Ask when uncertain.** A short question is cheaper than a wrong experiment.
6. **Keep changes focused.** Do not refactor unrelated code while implementing a
   task.
7. **Format and lint with Ruff before every commit.** Run
   `uv run ruff format .` and `uv run ruff check .`; both must pass. See
   [Formatting and linting](#formatting-and-linting).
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

## Methodological standards

### Define the question before running code

Before implementing an experiment, make explicit:

- the estimand or hypothesis;
- the unit of analysis and the population it generalizes to;
- the primary metric and the decision it will inform;
- the comparison or baseline;
- the data split and evaluation protocol;
- the statistical test, if any, and its assumptions.

Write these down in `docs/experiments/` or the relevant methods note. Do not
choose the metric, threshold, or test after seeing the test results.

### Prefer standard methods and baselines

- Use established estimators, metrics, splitters, and statistical tests. Do not
  invent a metric or an ad hoc correction when a standard one exists.
- Always include a trivial baseline (majority class, mean prediction, or a simple
  model) and, where meaningful, a strong standard baseline.
- Start simple. Add complexity only when the simpler model has been evaluated and
  the added complexity is justified.
- If a non-standard method is necessary, document the source, the assumptions, and
  why the standard alternative is inadequate.

### Data splitting and leakage

- Split the data **before** fitting any preprocessing step.
- Fit imputation, scaling, feature selection, target encoding, resampling, and
  hyperparameter search on the training data only. Prefer putting these inside an
  `sklearn.pipeline.Pipeline`.
- Never use the test set for exploration, model selection, threshold selection, or
  repeated peeking. Evaluate it once, at the end, with the pre-specified protocol.
- Respect the dependence structure:
  - group splits when observations share a patient, subject, site, or cluster;
  - time-ordered splits for temporal data;
  - spatially blocked splits for spatial data.
- Use nested cross-validation when hyperparameters are tuned and performance is
  also being estimated. Tuning and evaluating on the same folds is biased.
- Keep raw data immutable. Derived datasets must be reproducible from a script.

### Model selection and evaluation

- Tune on a validation split or inner CV folds; report final performance on held-out
  data.
- Prefer repeated CV or multiple seeds and report mean and dispersion, not a single
  number.
- Report all pre-specified metrics, including unfavorable ones. Do not cherry-pick.
- Report confidence intervals or other uncertainty estimates for the primary metric.
- For classification with probabilities, report calibration (e.g. Brier score, log
  loss, reliability curves) when decisions depend on probabilities.
- For imbalanced classification, use precision-recall AUC, balanced accuracy, or
  another justified metric; accuracy alone is usually misleading.
- For regression, report error in the target's units and inspect residual
  diagnostics; R² alone can hide systematic error.
- Evaluate relevant subgroups when the data contain them. Flag performance
  disparities rather than averaging them away.
- Consider privacy, consent, and potential harms when data involve people.

### Uncertainty and statistical inference

- Report effect sizes and confidence intervals, not only p-values.
- Check the assumptions of every statistical test. Use robust or nonparametric
  alternatives when assumptions are violated.
- For comparisons on the same data, use paired procedures (e.g. paired bootstrap,
  McNemar's test for binary correctness, or a corrected resampled t-test for CV
  folds). Do not treat CV folds as independent samples.
- Correct for multiplicity when testing several hypotheses (e.g. Holm-Bonferroni or
  Benjamini-Hochberg). State the family of tests explicitly.
- With many datasets or models, use an omnibus test followed by corrected post-hoc
  comparisons rather than a grid of unadjusted pairwise tests.
- Do not over-interpret small test sets. Discuss sample size and power where
  relevant.
- Avoid causal language unless the design supports causal identification.

### Exploratory versus confirmatory analyses

- Label analyses as exploratory or confirmatory.
- Exploratory findings may motivate a new experiment, but they are not confirmation.
- Do not present a hypothesis generated after seeing the data as if it were
  pre-specified. Record the sequence of decisions.
- Keep an experiment log so that the distinction remains auditable.

### Proposing methodological changes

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

### Recording implemented methodological changes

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

## Code and scientific Python

### Libraries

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

### Approved core stack

The following are approved and form the default stack. Do not build replacements for
them. Adding anything else still requires the dependency-approval process above.

| Layer | Use |
| --- | --- |
| Run tracking and artifacts | `mlflow` |
| Configuration and experiment specs | `pydantic` dataclasses |
| Hyperparameter tuning | `optuna` |
| Numerical and statistical work | `numpy`, `scipy`, `scikit-learn`, `statsmodels` |
| Plotting | `matplotlib`, `seaborn`, `pandas`, scikit-learn Display objects |
| Testing and formatting | `pytest`, `ruff` |

`DVC` is not part of the current stack. Revisit it only when data outgrow Git or
pipeline caching becomes painful. Record dataset provenance and content digests in
MLflow in the meantime.

### Simplicity and readability

- Code should be as simple as possible to read.
- Prefer small functions with explicit inputs and outputs over deep class hierarchies.
- Avoid premature abstraction, metaclasses, and clever one-liners.
- Prefer straightforward loops when they are clearer; use NumPy for genuine
  numerical work and performance-critical paths.
- Name variables by their scientific meaning, not their type.
- Comments should explain *why*, not restate *what* the code does. Docstrings should
  explain behavior, assumptions, shapes, and units.
- No wildcard imports. No mutable default arguments. No hidden global state.
- Use `pathlib` for filesystem paths and avoid hard-coded absolute paths.
- Fail loudly with informative exceptions. Do not silently coerce bad data, catch
  broad exceptions, or replace missing values without a documented policy.
- Use logging in library code; reserve `print` for thin scripts and interactive
  inspection.
- Keep notebooks for exploration only. Move reusable logic into packages and scripts.
- Do not leave debug prints, commented-out code, or temporary files in the final
  change.

### Type hints

- Add type hints to every public function and method, all dataclass fields, and
  non-trivial module-level constants.
- Use `numpy.typing.NDArray` for arrays and document shapes in docstrings.
- Use `collections.abc` types (`Sequence`, `Mapping`, `Iterable`) for inputs and
  concrete types for outputs.
- Avoid `Any`. If it is unavoidable at a serialization boundary, isolate it there
  and validate immediately.
- Use `Enum` or `Literal` for closed sets of options instead of magic strings.
- Keep the codebase type-checkable. If a type checker is configured, it must pass.

### Dataclasses and the data model

- Use Python dataclasses to represent objects, with `kw_only=True` and `slots=True`.
  Use `frozen=True` whenever possible:

  ```python
  @dataclass(frozen=True, kw_only=True, slots=True)
  class SplitConfig:
      test_size: float
      seed: int
  ```

- Use `frozen=False` only when mutation is genuinely required during training or
  streaming. Prefer immutable records plus explicit state transitions.
- Use Pydantic dataclasses for configuration and experiment specs, with
  `ConfigDict(extra="forbid")`. They support `frozen`, `kw_only`, and `slots`; keep
  stdlib dataclasses for data records that hold NumPy arrays.
- Validate invariants at construction time. Do not perform I/O or expensive
  computation in `__post_init__`.
- Use tuples for fixed sequences and read-only mappings for mappings that cross
  module boundaries. Avoid mutable default values.
- Dataclasses that hold NumPy arrays should usually set `eq=False` and be compared
  explicitly in tests, because array equality is ambiguous. Document this choice.
- Structure the data model in a transparent and simple way, to benefit inspection:
  - use explicit, well-named fields;
  - avoid opaque `dict[str, Any]` containers and hidden caches;
  - use separate types for raw data, processed data, predictions, and metrics;
  - avoid one giant "dataset" object that owns unrelated responsibilities;
  - make objects easy to print, serialize, and compare.
- Keep data containers behavior-light. Put algorithms in functions, not in
  data-holding classes.
- Avoid deep inheritance. Prefer composition and small protocols.

### Errors, logging, and I/O

- Raise specific exceptions with context (file, key, shape, expected value).
- Validate external inputs at the boundary: shapes, dtypes, missing values, class
  labels, units, and ranges.
- Write outputs atomically where practical; never overwrite previous results.
- Use UTF-8 for text I/O.
- Do not commit credentials, secrets, or machine-specific paths.

### Formatting and linting

- Use `ruff` for both formatting and linting, configured once in the root
  `pyproject.toml`. Do not pass ad hoc style options on the command line.
- Format in Black-compatible style with `ruff format`. The formatter is the
  authority; do not hand-format code to disagree with it.
- Before every commit, run:

  ```bash
  uv run ruff format .
  uv run ruff check .
  ```

  Both must complete without errors. For a non-mutating final check, run
  `uv run ruff format --check .`.
- Fix lint findings rather than suppressing them. Use `# noqa` only with a specific
  rule code and a short justification.
- Do not add per-file ignores or excluded paths merely to avoid formatting. If a
  generated file must be excluded, configure it in the root `pyproject.toml` and
  document why.
- Keep formatting-only changes in a separate commit from behavioral changes when
  possible, so methodological diffs remain reviewable.
- Do not bypass pre-commit hooks with `--no-verify` unless the user explicitly asks.

## Repository layout: single `uv` package

Organize the project as one installable `mlproject` namespace package with internal
subpackages. The subpackages provide readable responsibilities without repeating a
project prefix in every import.

```text
.
├── AGENTS.md
├── README.md
├── pyproject.toml          # project dependencies, tooling, dev deps
├── uv.lock                 # committed
├── config/<root>/          # one recursively merged configuration per root
├── src/
│   └── mlproject/
│       ├── config/         # typed specs and loader
│       │   └── specs/      # one module per configuration family
│       ├── pipeline/       # component plan and sklearn pipeline construction
│       ├── models/         # project-specific model implementations
│       ├── preprocessors/  # project-specific transformers
│       ├── wrappers/       # project-specific meta-estimators
│       ├── tracking/       # MLflow tracking and run metadata
│       ├── data/           # dataset loading, row identity, split planning
│       ├── evaluation/     # metric evaluation and aggregation
│       ├── plotting/       # FigureSpec/TableSpec base, styles, reusable figures
│       ├── tuning/         # Optuna sampling, study helpers, and plots
│       └── experiments/    # preflight, nested-CV orchestration, runners
├── tests/                  # mirrors src/ layout
├── scripts/                # thin CLI entry points
├── notebooks/              # exploration only
├── docs/
│   ├── methods.md
│   ├── method_changes/     # one folder per change: proposal.md + report.md
│   ├── experiments/
│   └── templates/
├── data/
│   ├── examples/           # tracked example datasets
│   ├── raw/                # gitignored original data
│   └── processed/          # gitignored generated data
├── mlflow.db               # gitignored: MLflow SQLite tracking store
├── mlruns/                 # gitignored: MLflow artifacts
├── runs/                   # gitignored: Optuna databases and scratch outputs
└── reports/                # curated manuscript figures and tables
```

- The root `pyproject.toml` declares the package, its dependencies, development
  dependencies, and tool configuration.
- One `uv.lock` at the root. Commit it.
- Keep the internal dependency direction acyclic: `config` first, then `pipeline`,
  `tracking`, `data`, and the model/preprocessor/wrapper implementations, then
  `evaluation`, then `tuning` and `experiments`.
- Do not import experiment orchestration from reusable subpackages.
- `scripts/` contains thin entry points only. Logic belongs in packages so it can be
  imported and tested.
- `tests/` mirrors the `src/` package structure. If a package becomes large enough to
  justify local tests, ensure the root `pytest` command still collects them.
- `reports/` contains curated outputs for the manuscript. Keep filenames stable and
  record the source MLflow run IDs in a report manifest.

## Configuration

- Keep configuration files under the `config` folder.
- Use the standard-library `tomllib` for parsing (Python 3.11+) and Pydantic
  dataclasses for validation. Do not hand-roll nested type checks.
- Configuration files must be `.toml` files. The loader accepts one configuration
  root, either a single `.toml` file or a directory searched recursively, and
  deep-merges every file below it into one namespace. `config/main` is the default
  root. Each selected root is one coherent configuration; do not point the loader at
  a parent such as `config/` that contains several complete roots.
- Therefore use TOML headers to specify functionality. Filenames are indifferent and
  exist only for human organization. Never branch on a filename or rely on load
  order.
- Use descriptive tables: `[datasets.<name>]`, `[preprocessors.<name>]`,
  `[wrappers.<name>]`, `[models.<name>]`, `[metrics.<name>]`,
  `[experiments.<name>]`, and `[plotting.defaults]`. Avoid a single
  undifferentiated `[config]` blob.
- Experiment selection defaults to all definitions in the configuration root.
  Optional `[experiments.<name>.only]` or `[experiments.<name>.exclude]` tables
  restrict it; the two are mutually exclusive. An omitted dimension means all for
  `only` and no exclusions for `exclude`.
- Because the merge is order-independent, duplicate keys across files must be an
  error, not a silent override. Report both file paths in the error.
- Reject unknown keys so that typos fail loudly.
- Validate the merged configuration into typed, frozen dataclasses. Validate the
  experiment `kind` discriminator and its fields against a typed spec; do not let
  untyped dictionaries leak into the data model.
- Choose one source of truth for defaults. Prefer explicit values in TOML for
  experiment-critical settings; use dataclass defaults only for genuinely optional
  settings.
- Do not put secrets, credentials, or machine-specific absolute paths in `config/`.
  Use environment variables for secrets and document which ones are required.
- Resolve relative paths against the repository root, not the current working
  directory or the TOML file's directory. Make this rule explicit in the loader.
- Because all files below one root are merged, each selected root describes one
  coherent configuration, not a menu of selectable experiment files. Select an
  experiment by its name in `[experiments.<name>]`; do not invent implicit selection
  by filename.
- Log the fully resolved configuration to MLflow for every run.
- Add tests for the loader: merge behavior, duplicate detection, unknown keys, type
  validation, and round-tripping the resolved configuration.

## Tests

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

## Reproducibility and run records

- Pass random number generators explicitly. Use
  `numpy.random.default_rng(seed)`; do not seed global RNGs in library code.
- Record, for every run:
  - MLflow run ID, experiment name, and run name;
  - git commit and whether the working tree was dirty;
  - resolved configuration;
  - random seed(s);
  - data version or content digest;
  - dependency lock file version;
  - hardware/backend and relevant environment details;
  - the exact command;
  - metrics, logs, figures, and tables.
- MLflow is the source of truth for run records. Never overwrite a completed run.
  Do not maintain a parallel JSON run index.
- Keep `mlflow.db`, `mlruns/`, and `runs/` gitignored. `mlflow.db` holds the
  tracking store, `mlruns/` holds artifacts, and `runs/` holds Optuna databases and
  scratch outputs.
- Keep raw data read-only. Derived data must be regenerated by script, not edited by
  hand.
- Record dataset provenance with an MLflow `Dataset` and a content digest. DVC is not
  part of the current stack; revisit it only if data outgrow Git or pipeline caching
  becomes painful.
- Prefer deterministic algorithms and fixed thread counts where practical. Document
  residual nondeterminism (e.g. GPU kernels).
- Do not commit large datasets or run artifacts unless they are small and
  intentionally versioned. Update `.gitignore` accordingly.

## Experiment tracking with MLflow

- MLflow is the source of truth for runs, parameters, metrics, artifacts, and dataset
  provenance. Do not build a custom experiment database, artifact manifest, or run
  index.
- Use a local SQLite backend by default:
  `mlflow.set_tracking_uri("sqlite:///mlflow.db")`. A tracking server is optional.
  Do not use the legacy filesystem tracking backend; current MLflow keeps it in
  maintenance mode and requires an explicit opt-in.
- Use one MLflow experiment per experiment kind or study. Put the configured instance
  name in the run name and in tags such as `experiment_name`, `kind`, `git_commit`,
  and `data_digest`.
- Log the fully resolved configuration as a JSON artifact at the start of every run.
  Use `mlflow.log_params` for scalar parameters and tags for identifiers; do not
  flatten complex configuration into params.
- Use `mlflow.log_metrics`, `mlflow.log_figure`, `mlflow.log_table`, and
  `mlflow.log_artifact` rather than a parallel artifact catalogue.
- Use `mlflow.data.from_pandas` or `from_numpy` plus `mlflow.log_input` for dataset
  provenance: source, digest, schema, and profile.
- Use `MlflowClient.search_runs` to select runs for figures and reports.
- Do not rely on autologging as the primary record. Log metrics, parameters, and
  artifacts explicitly.
- Keep `reports/` for curated manuscript outputs. Every report must record the source
  run IDs in a manifest.

## Tuning with Optuna

- Use Optuna `Study` and `Trial` objects. Do not write custom grid, random, or
  Bayesian search loops.
- Put reusable sampling and study logic in `src/mlproject/tuning/`; put experiment-specific objective
  functions with the experiment kind.
- Configure the number of trials, sampler, pruner, seed, and storage in
  `[experiments.<name>.tuning]`. Per-model overrides may change the budget or
  sampler, but not the tuning metric. Derive the optimization direction from the
  metric specification's `higher_is_better` field.
- Use seeded `TPESampler` or `RandomSampler` and `MedianPruner` or `HyperbandPruner`.
- Persist studies with SQLite under `runs/optuna/` or a dedicated `studies/`
  directory. `runs/` is gitignored.
- Log the study summary, best trial, and `study.trials_dataframe()` to MLflow. Use
  nested runs or Optuna's MLflow callback for per-trial records.
- Use Optuna's built-in matplotlib plots for optimization history and parameter
  importance rather than reimplementing them.
- Tuning does not remove selection bias. Tune on training data only, use nested CV
  when the same data are used to estimate performance, and evaluate the test set once.
  Never report the best CV score as final test performance.

## Plotting artifacts

- Use the `FigureSpec` and `TableSpec` contract in `src/mlproject/plotting/`. A spec is a frozen
  dataclass describing what to draw; base helpers handle facet iteration, stable
  filenames, and saving.
- Pass data into `render(data, info)`. Do not store datasets in specs.
- Prefer composition, such as a `ModelPairSpec` field, over multiple-inheritance
  mixins.
- Load shared style from the typed `[plotting.defaults]` configuration. Per-spec
  overrides are explicit dataclass fields.
- Use scikit-learn Display objects where they exist (`CalibrationDisplay`,
  `RocCurveDisplay`, `PrecisionRecallDisplay`, `ConfusionMatrixDisplay`,
  `LearningCurveDisplay`, `ValidationCurveDisplay`).
- Keep rendering free of MLflow calls. The experiment runner saves figures/tables and
  logs them to MLflow.
- Use stable filenames under `reports/`; do not put timestamps in manuscript figures.
  Faceted tables must concatenate groups or emit one file per group, never overwrite
  the same path.
- Use pandas and seaborn for long-form result tables. Keep estimation and statistical
  computation in NumPy, SciPy, scikit-learn, or statsmodels.

## Documentation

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

## Agent workflow

### Before changing code

1. Read `AGENTS.md`, `README.md`, the relevant configuration, and the surrounding
   code and tests.
2. Restate the task and your assumptions. Ask about anything ambiguous.
3. For multi-step work, present a brief plan.
4. Check whether the task involves a methodological change, a new dependency, a
   configuration schema change, or destructive data operations. If so, stop and ask.

### While changing code

- Make small, reviewable changes. Keep diffs focused on the task.
- Preserve existing user work. Investigate unfamiliar files before editing or
  deleting them.
- Add or update tests alongside the change.
- Run tests and Ruff checks frequently.
- Do not commit, push, rewrite history, or open pull requests unless asked.

### After changing code

- Run the relevant test suite.
- Before committing, run `uv run ruff format .` and `uv run ruff check .`; verify
  formatting with `uv run ruff format --check .`.
- If the change is methodological, complete `report.md` from
  `docs/templates/method-change-report.md` in the same
  `docs/method_changes/YYYY-MM-DD-<slug>/` folder as the proposal, and update
  `docs/methods.md`.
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
- [ ] Lint and formatting pass: `uv run ruff format --check .` and
      `uv run ruff check .` both succeed.
- [ ] Reproducibility metadata is recorded for any new run. New runs are visible in
      MLflow with their resolved config, metrics, and artifacts.
- [ ] Curated figures or tables in `reports/` record their source MLflow run IDs in
      the report manifest.
- [ ] Uncertainty is reported and results are not overstated.
- [ ] No unrelated changes, debug prints, or temporary files remain.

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

## Appendix B: Methodological references

Starting points, not a substitute for reading the literature relevant to the
specific method.

**Evaluation, leakage, and study design**

- Kaufman, Rosset, Perlich & Stitelman (2012). Leakage in Data Mining: Formulation,
  Detection, and Avoidance. *ACM Transactions on Knowledge Discovery from Data*,
  6(4), 1-21.
- Cawley & Talbot (2010). On Over-fitting in Model Selection and Subsequent Selection
  Bias in Performance Evaluation. *Journal of Machine Learning Research*, 11,
  2079-2107.
- Varma & Simon (2006). Bias in error estimation when using cross-validation for model
  selection. *BMC Bioinformatics*, 7, 91.
- Roberts et al. (2017). Cross-validation strategies for data with temporal, spatial,
  hierarchical, or phylogenetic structure. *Ecography*, 40, 913-929.
- Collins, Reitsma, Altman & Moons (2015). Transparent Reporting of a multivariable
  prediction model for Individual Prognosis or Diagnosis (TRIPOD): the TRIPOD
  statement. *Annals of Internal Medicine*, 162(1), 55-63.

**Comparing models and quantifying uncertainty**

- Dietterich (1998). Approximate Statistical Tests for Comparing Supervised
  Classification Learning Algorithms. *Neural Computation*, 10(7), 1895-1923.
- Nadeau & Bengio (2003). Inference for the Generalization Error. *Machine Learning*,
  52, 239-281.
- Demšar (2006). Statistical Comparisons of Classifiers over Multiple Data Sets.
  *Journal of Machine Learning Research*, 7, 1-30.
- Bouthillier et al. (2021). Accounting for Variance in Machine Learning Benchmarks.
  *Proceedings of Machine Learning and Systems (MLSys)*.
- Benjamini & Hochberg (1995). Controlling the False Discovery Rate: A Practical and
  Powerful Approach to Multiple Testing. *Journal of the Royal Statistical Society:
  Series B*, 57(1), 289-300.

**Reproducibility**

- Pineau et al. (2021). Improving Reproducibility in Machine Learning Research.
  *Journal of Machine Learning Research*, 22.
- Gundersen & Kjensmo (2018). State of the Art: Reproducibility in Artificial
  Intelligence. *Proceedings of the AAAI Conference on Artificial Intelligence*.
