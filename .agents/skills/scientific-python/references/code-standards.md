# Code standards

## Simplicity and readability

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

## Type hints

- Add type hints to every public function and method, all dataclass fields, and
  non-trivial module-level constants.
- Use `numpy.typing.NDArray` for arrays and document shapes in docstrings.
- Use `collections.abc` types (`Sequence`, `Mapping`, `Iterable`) for inputs and
  concrete types for outputs.
- Avoid `Any`. If it is unavoidable at a serialization boundary, isolate it there
  and validate immediately.
- Use `Enum` or `Literal` for closed sets of options instead of magic strings.
- Keep the codebase type-checkable. If a type checker is configured, it must pass.

## Dataclasses and the data model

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

## Errors, logging, and I/O

- Raise specific exceptions with context (file, key, shape, expected value).
- Validate external inputs at the boundary: shapes, dtypes, missing values, class
  labels, units, and ranges.
- Write outputs atomically where practical; never overwrite previous results.
- Use UTF-8 for text I/O.
- Do not commit credentials, secrets, or machine-specific paths.

## Formatting and linting

- Use `ruff` for linting and as the recommended formatter, configured once in the
  root `pyproject.toml`. Do not pass ad hoc style options on the command line.
- Formatting is recommended but not required. There is no CI or pre-commit
  formatting check. To format your changes, run:

  ```bash
  uv run ruff format .
  ```

  Do not treat formatting changes as a merge requirement.
- Before every commit, run:

  ```bash
  uv run ruff check .
  uv run ty check src scripts
  uv run pytest -q
  ```

  Ruff and ty print concise diagnostics by default; pass `--output-format full`
  when you need more context.

  Fix lint findings rather than suppressing them. Use `# noqa` only with a specific
  rule code and a short justification.
- Do not add per-file ignores or excluded paths merely to avoid lint findings. If a
  generated file must be excluded, configure it in the root `pyproject.toml` and
  document why.
- Keep formatting-only changes in a separate commit from behavioral changes when
  practical, so methodological diffs remain reviewable.
