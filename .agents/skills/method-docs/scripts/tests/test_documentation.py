from __future__ import annotations

from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import pytest

from method_docs import (
    ClaimStatusEvent,
    DocumentationError,
    Experiment,
    ExperimentBrief,
    ExperimentStatusEvent,
    LiteraturePositioning,
    MarkdownDocument,
    MethodMotivation,
    MethodResults,
    MethodRevision,
    MethodUnit,
    ProjectContext,
    ReviewSummary,
    RevisionReport,
    has_frontmatter,
    parse_document,
    parse_document_file,
)


def _document(frontmatter: str, body: str = "Body.\n") -> str:
    return f"---\n{frontmatter.strip()}\n---\n{body}"


def _project_context() -> str:
    return """
id: project
type: project_context
title: Project context
created: 2026-01-01T10:00:00+01:00
aliases: [project]
"""


def _method_unit() -> str:
    return """
id: method-example
type: method_unit
title: Example method
created: 2026-01-01T10:00:00+01:00
aliases: [method-example, example]
kind: method
composed_of: [method-part]
implementation:
  - path: src/mlproject/example.py
    symbols: [Example]
"""


def _method_motivation() -> str:
    return """
id: motivation-example
type: method_motivation
title: Example motivation
created: 2026-01-01T10:00:00+01:00
aliases: [motivation-example]
method: method-example
items:
  - id: rq-example
    kind: research_question
    statement: Does the method work?
    status: tested
    evidence: supports
    addressed_by: [method-example]
    contribution: A method contribution.
    expected_solution: It solves the question.
    status_history:
      - at: 2025-12-01T10:00:00+01:00
        status: under_analysis
        evidence: none
      - at: 2026-01-01T10:00:00+01:00
        status: tested
        evidence: supports
        experiments: [exp-example]
"""


def _literature_positioning() -> str:
    return """
id: literature-example
type: literature_positioning
title: Example literature positioning
created: 2026-01-01T10:00:00+01:00
aliases: [literature-example]
method: method-example
"""


def _method_results() -> str:
    return """
id: results-example
type: method_results
title: Example results
created: 2026-01-01T10:00:00+01:00
aliases: [results-example]
method: method-example
"""


def _experiment() -> str:
    return """
id: exp-example
type: experiment
title: Example experiment
created: 2026-01-01T10:00:00+01:00
aliases: [exp-example]
revision: revision-example
status: analysed
status_history:
  - at: 2026-01-01T09:00:00+01:00
    status: designing
  - at: 2026-01-01T10:00:00+01:00
    status: approved
  - at: 2026-01-01T11:00:00+01:00
    status: implemented
  - at: 2026-01-01T12:00:00+01:00
    status: executed
  - at: 2026-01-01T13:00:00+01:00
    status: analysed
run_command: uv run python scripts/example.py
analysis_command: uv run python scripts/analyse.py
report_manifest: reports/example/manifest.json
methods: [method-example]
claims: [rq-example]
mlflow_runs: [run-1]
"""


def _method_revision() -> str:
    return """
id: revision-example
type: method_revision
title: Example method revision
created: 2026-01-01T10:00:00+01:00
aliases: [revision-example]
methods: [method-example]
status: proposed
status_history:
  - at: 2026-01-01T10:00:00+01:00
    status: proposed
experiment_briefs:
  - id: exp-example
    title: Example experiment
    claims: [rq-example]
    question: Does the method work?
    expected_evidence: A comparison against the required baseline.
"""


def _revision_report() -> str:
    return """
id: revision-report-example
type: revision_report
title: Example revision report
created: 2026-01-02T10:00:00+01:00
aliases: [revision-report-example]
revision: revision-example
"""


def _designing_experiment() -> str:
    return """
id: exp-designing
type: experiment
title: Designing experiment
created: 2026-01-01T10:00:00+01:00
aliases: [exp-designing]
revision: revision-example
status: designing
status_history:
  - at: 2026-01-01T10:00:00+01:00
    status: designing
methods: [method-example]
claims: [rq-example]
"""


@pytest.mark.parametrize(
    ("frontmatter", "expected_type"),
    [
        (_project_context(), ProjectContext),
        (_method_unit(), MethodUnit),
        (_method_motivation(), MethodMotivation),
        (_literature_positioning(), LiteraturePositioning),
        (_method_results(), MethodResults),
        (_experiment(), Experiment),
        (_method_revision(), MethodRevision),
        (_revision_report(), RevisionReport),
    ],
)
def test_dispatches_every_object_type(
    frontmatter: str,
    expected_type: type[object],
) -> None:
    document = parse_document(_document(frontmatter), path=Path("example.md"))

    assert isinstance(document.metadata, expected_type)


def test_parses_common_fields_and_body() -> None:
    document = parse_document(
        _document(_project_context(), body="## Context\n\nText.\n"),
        path=Path("example.md"),
    )

    assert document.path == Path("example.md")
    assert document.metadata.id == "project"
    assert document.metadata.created == datetime(
        2026,
        1,
        1,
        10,
        tzinfo=timezone(timedelta(hours=1)),
    )
    assert document.metadata.aliases == ("project",)
    assert document.body == "## Context\n\nText.\n"


def test_parses_nested_claim_history() -> None:
    document = parse_document(
        _document(_method_motivation()),
        path=Path("motivation.md"),
    )

    item = document.metadata.items[0]

    assert item.status == "tested"
    assert item.evidence == "supports"
    assert item.status_history[-1] == ClaimStatusEvent(
        at=datetime(2026, 1, 1, 10, tzinfo=timezone(timedelta(hours=1))),
        status="tested",
        evidence="supports",
        experiments=("exp-example",),
    )


def test_parses_experiment_status_history() -> None:
    document = parse_document(_document(_experiment()), path=Path("experiment.md"))

    assert document.metadata.status_history[0] == ExperimentStatusEvent(
        at=datetime(2026, 1, 1, 9, tzinfo=timezone(timedelta(hours=1))),
        status="designing",
    )


def test_parse_document_file_reads_utf8(tmp_path: Path) -> None:
    path = tmp_path / "project.md"
    path.write_text(_document(_project_context()), encoding="utf-8")

    document = parse_document_file(path)

    assert isinstance(document, MarkdownDocument)
    assert document.metadata.title == "Project context"


@pytest.mark.parametrize("text", ["", "no frontmatter", "---\ntype: project_context\n"])
def test_missing_or_unterminated_frontmatter(text: str) -> None:
    with pytest.raises(DocumentationError):
        parse_document(text, path=Path("example.md"))


@pytest.mark.parametrize(
    ("text", "message"),
    [
        ("---\n---\nBody\n", "YAML frontmatter is empty"),
        ("---\n- item\n---\nBody\n", "YAML frontmatter must be a mapping"),
        ("---\n1: value\n---\nBody\n", "keys must be strings"),
        ("---\nid: project\nid: other\n---\nBody\n", "found duplicate key"),
    ],
)
def test_invalid_yaml_frontmatter(text: str, message: str) -> None:
    with pytest.raises(DocumentationError, match=message):
        parse_document(text, path=Path("example.md"))


@pytest.mark.parametrize(
    ("frontmatter", "message"),
    [
        (
            _project_context().replace("type: project_context\n", ""),
            "string 'type'",
        ),
        (
            _project_context().replace("type: project_context", "type: unknown"),
            "does not match any of the expected tags",
        ),
        (
            _project_context().replace(
                "created: 2026-01-01T10:00:00+01:00\n",
                "",
            ),
            "created",
        ),
        (
            _project_context().replace(
                "created: 2026-01-01T10:00:00+01:00",
                "created: 2026-01-01T10:00:00",
            ),
            "created",
        ),
        (
            _project_context().replace("aliases: [project]", "aliases: [other]"),
            "aliases must include the document id",
        ),
        (
            _project_context().replace(
                "aliases: [project]",
                "aliases: [project, project]",
            ),
            "aliases must not contain duplicates",
        ),
        (
            _project_context().replace("aliases: [project]", "aliases: project"),
            "aliases",
        ),
        (
            _project_context().replace("id: project", "id: Project_1"),
            "id",
        ),
        (
            _project_context().replace("title: Project context", 'title: ""'),
            "title must not be empty",
        ),
        (
            f"{_project_context()}extra: value\n",
            "Unexpected keyword argument",
        ),
    ],
)
def test_invalid_common_fields(frontmatter: str, message: str) -> None:
    with pytest.raises(DocumentationError, match=message):
        parse_document(_document(frontmatter), path=Path("example.md"))


def test_naive_timestamp_is_rejected() -> None:
    frontmatter = _project_context().replace(
        "2026-01-01T10:00:00+01:00",
        "2026-01-01T10:00:00",
    )

    with pytest.raises(DocumentationError, match="created"):
        parse_document(_document(frontmatter), path=Path("example.md"))


def test_duplicate_claim_ids_are_rejected() -> None:
    duplicated = _method_motivation() + """
  - id: rq-example
    kind: gap
    statement: Duplicate.
    status: open
    evidence: none
    status_history:
      - at: 2026-01-01T10:00:00+01:00
        status: open
        evidence: none
"""

    with pytest.raises(DocumentationError, match="claim ids must not contain duplicates"):
        parse_document(_document(duplicated), path=Path("motivation.md"))


def test_claim_history_must_match_current_state() -> None:
    frontmatter = _method_motivation().replace(
        "status: tested",
        "status: under_analysis",
        1,
    )

    with pytest.raises(DocumentationError, match="last status_history entry"):
        parse_document(_document(frontmatter), path=Path("motivation.md"))


def test_claim_history_must_be_ordered() -> None:
    frontmatter = _method_motivation().replace(
        "at: 2025-12-01T10:00:00+01:00",
        "at: 2027-12-01T10:00:00+01:00",
    )

    with pytest.raises(DocumentationError, match="ordered by time"):
        parse_document(_document(frontmatter), path=Path("motivation.md"))


def test_tested_claim_requires_evidence() -> None:
    frontmatter = _method_motivation().replace(
        "evidence: supports",
        "evidence: none",
    )

    with pytest.raises(DocumentationError, match="tested claim"):
        parse_document(_document(frontmatter), path=Path("motivation.md"))


def test_method_unit_rejects_self_composition() -> None:
    frontmatter = _method_unit().replace(
        "composed_of: [method-part]",
        "composed_of: [method-example]",
    )

    with pytest.raises(DocumentationError, match="must not compose itself"):
        parse_document(_document(frontmatter), path=Path("description.md"))


def test_code_paths_must_be_repo_relative() -> None:
    frontmatter = _method_unit().replace(
        "path: src/mlproject/example.py",
        "path: /absolute/example.py",
    )

    with pytest.raises(DocumentationError, match="must be relative"):
        parse_document(_document(frontmatter), path=Path("description.md"))


def test_method_revision_requires_a_method() -> None:
    frontmatter = _method_revision().replace(
        "methods: [method-example]",
        "methods: []",
    )

    with pytest.raises(DocumentationError, match="at least one method unit"):
        parse_document(_document(frontmatter), path=Path("revision.md"))


def test_method_revision_rejects_duplicate_experiment_brief_ids() -> None:
    frontmatter = _method_revision() + """
  - id: exp-example
    title: Duplicate experiment
    claims: [rq-example]
    question: Duplicate?
    expected_evidence: A duplicate.
"""

    with pytest.raises(DocumentationError, match="experiment brief ids"):
        parse_document(_document(frontmatter), path=Path("revision.md"))


def test_parses_experiment_brief() -> None:
    document = parse_document(_document(_method_revision()), path=Path("revision.md"))

    assert document.metadata.experiment_briefs[0] == ExperimentBrief(
        id="exp-example",
        title="Example experiment",
        claims=("rq-example",),
        question="Does the method work?",
        expected_evidence="A comparison against the required baseline.",
    )


def test_parses_review_summary() -> None:
    frontmatter = _method_revision() + """
pre_approval_review:
  reviewer: independent-subagent
  verdict: ready
  reviewed_at: 2026-01-01T10:30:00+01:00
"""
    document = parse_document(_document(frontmatter), path=Path("revision.md"))

    assert document.metadata.pre_approval_review == ReviewSummary(
        reviewer="independent-subagent",
        verdict="ready",
        reviewed_at=datetime(2026, 1, 1, 10, 30, tzinfo=timezone(timedelta(hours=1))),
    )


def test_review_verdict_must_be_known() -> None:
    frontmatter = _method_revision() + """
pre_approval_review:
  reviewer: independent-subagent
  verdict: maybe
  reviewed_at: 2026-01-01T10:30:00+01:00
"""

    with pytest.raises(DocumentationError, match="verdict"):
        parse_document(_document(frontmatter), path=Path("revision.md"))


def test_experiment_brief_requires_a_claim() -> None:
    frontmatter = _method_revision().replace("    claims: [rq-example]", "    claims: []")

    with pytest.raises(DocumentationError, match="at least one claim"):
        parse_document(_document(frontmatter), path=Path("revision.md"))


def test_designing_experiment_may_omit_commands() -> None:
    document = parse_document(_document(_designing_experiment()), path=Path("experiment.md"))

    assert document.metadata.status == "designing"


@pytest.mark.parametrize(
    ("field", "value", "message"),
    [
        ("run_command", "''", "run_command must not be empty"),
        ("analysis_command", "''", "analysis_command must not be empty"),
        ("report_manifest", "''", "report_manifest must not be empty"),
        (
            "report_manifest",
            "/absolute/manifest.json",
            "report_manifest must be relative",
        ),
    ],
)
def test_experiment_fields_are_validated(field: str, value: str, message: str) -> None:
    frontmatter = _experiment()
    original_line = next(line for line in frontmatter.splitlines() if line.startswith(f"{field}:"))
    frontmatter = frontmatter.replace(original_line, f"{field}: {value}")

    with pytest.raises(DocumentationError, match=message):
        parse_document(_document(frontmatter), path=Path("experiment.md"))


def test_executed_experiment_requires_run_command() -> None:
    frontmatter = _experiment().replace("run_command: uv run python scripts/example.py\n", "")

    with pytest.raises(DocumentationError, match="executed experiment must record run_command"):
        parse_document(_document(frontmatter), path=Path("experiment.md"))


def test_executed_experiment_requires_mlflow_run() -> None:
    frontmatter = _experiment().replace("mlflow_runs: [run-1]\n", "")

    with pytest.raises(DocumentationError, match="at least one MLflow run"):
        parse_document(_document(frontmatter), path=Path("experiment.md"))


def test_analysed_experiment_requires_analysis_command() -> None:
    frontmatter = _experiment().replace(
        "analysis_command: uv run python scripts/analyse.py\n",
        "",
    )

    with pytest.raises(DocumentationError, match="must record analysis_command"):
        parse_document(_document(frontmatter), path=Path("experiment.md"))


def test_has_frontmatter_checks_the_leading_line() -> None:
    assert has_frontmatter("---\nid: example\n---\n")
    assert not has_frontmatter("\n---\nid: example\n---\n")
    assert not has_frontmatter("plain text")


def test_utc_timestamp_is_preserved() -> None:
    frontmatter = _project_context().replace(
        "2026-01-01T10:00:00+01:00",
        "2026-01-01T09:00:00+00:00",
    )
    document = parse_document(_document(frontmatter), path=Path("example.md"))

    assert document.metadata.created == datetime(2026, 1, 1, 9, tzinfo=UTC)
