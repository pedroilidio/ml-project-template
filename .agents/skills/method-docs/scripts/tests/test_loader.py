from __future__ import annotations

import json
from pathlib import Path

import pytest

from method_docs import DocumentationError, load_documentation
from validate_docs import main


def _document(frontmatter: str, body: str = "Body.\n") -> str:
    return f"---\n{frontmatter.strip()}\n---\n{body}"


def _write(root: Path, relative: str, frontmatter: str, body: str = "Body.\n") -> Path:
    path = root / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(_document(frontmatter, body), encoding="utf-8")
    return path


def _method_unit() -> str:
    return """
id: method-example
type: method_unit
title: Example method
created: 2026-01-01T10:00:00+01:00
aliases: [method-example, example]
kind: method
current_revision: revision-example
implementation:
  - path: src/mlproject/example.py
    symbols: [Example]
"""


def _motivation() -> str:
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
    status_history:
      - at: 2025-12-01T10:00:00+01:00
        status: under_analysis
        evidence: none
      - at: 2026-01-01T10:00:00+01:00
        status: tested
        evidence: supports
        experiments: [exp-example]
"""


def _revision(status: str, status_history: str) -> str:
    return f"""
id: revision-example
type: method_revision
title: Example revision
created: 2026-01-01T10:00:00+01:00
aliases: [revision-example]
methods: [method-example]
status: {status}
status_history:
{status_history}
experiment_briefs:
  - id: exp-example
    title: Example experiment
    claims: [rq-example]
    question: Does the method work?
    expected_evidence: A comparison against the required baseline.
pre_approval_review:
  reviewer: independent-subagent
  verdict: ready
  reviewed_at: 2026-01-01T10:30:00+01:00
"""


def _finalized_revision() -> str:
    return _revision(
        "finalized",
        """  - at: 2026-01-01T10:00:00+01:00
    status: proposed
  - at: 2026-01-01T11:00:00+01:00
    status: approved
  - at: 2026-01-01T12:00:00+01:00
    status: implemented
  - at: 2026-01-01T13:00:00+01:00
    status: finalized""",
    )


def _build_valid_tree(tmp_path: Path) -> Path:
    docs = tmp_path / "docs"
    _write(
        docs,
        "project_context.md",
        """
id: project
type: project_context
title: Project context
created: 2026-01-01T10:00:00+01:00
aliases: [project]
""",
    )
    _write(docs, "methods/method-example/description.md", _method_unit())
    _write(docs, "methods/method-example/motivation.md", _motivation())
    _write(
        docs,
        "methods/method-example/literature.md",
        """
id: literature-example
type: literature_positioning
title: Example literature positioning
created: 2026-01-01T10:00:00+01:00
aliases: [literature-example]
method: method-example
""",
    )
    _write(
        docs,
        "methods/method-example/results.md",
        """
id: results-example
type: method_results
title: Example results
created: 2026-01-01T10:00:00+01:00
aliases: [results-example]
method: method-example
""",
    )
    _write(
        docs,
        "methods/method-example/revisions/revision-example/revision.md",
        _finalized_revision(),
        body=(
            "## Literature rationale\n\nText.\n\n"
            "## Pre-approval review\n\n### Blocking findings\n\nNone.\n\n"
            "### Author response\n\nResolved.\n"
        ),
    )
    _write(
        docs,
        "methods/method-example/revisions/revision-example/report.md",
        """
id: revision-report-example
type: revision_report
title: Example revision report
created: 2026-01-02T10:00:00+01:00
aliases: [revision-report-example]
revision: revision-example
finalization_review:
  reviewer: independent-subagent
  verdict: ready
  reviewed_at: 2026-01-02T12:30:00+01:00
""",
        body=(
            "See the [experiment](../../../../experiments/exp-example.md).\n\n"
            "## Finalization review\n\n### Blocking findings\n\nNone.\n\n"
            "### Author response\n\nResolved.\n"
        ),
    )
    _write(
        docs,
        "experiments/exp-example.md",
        """
id: exp-example
type: experiment
title: Example experiment
created: 2026-01-01T10:00:00+01:00
aliases: [exp-example]
revision: revision-example
status: analysed
status_history:
  - at: 2026-01-01T10:00:00+01:00
    status: designing
  - at: 2026-01-01T11:00:00+01:00
    status: approved
  - at: 2026-01-01T12:00:00+01:00
    status: implemented
  - at: 2026-01-01T13:00:00+01:00
    status: executed
  - at: 2026-01-01T14:00:00+01:00
    status: analysed
run_command: uv run python scripts/example.py
analysis_command: uv run python scripts/analyse.py
report_manifest: reports/exp-example/manifest.json
methods: [method-example]
claims: [rq-example]
mlflow_runs: [run-1]
design_review:
  reviewer: independent-subagent
  verdict: ready
  reviewed_at: 2026-01-01T10:30:00+01:00
code_review:
  reviewer: independent-subagent
  verdict: ready
  reviewed_at: 2026-01-01T12:30:00+01:00
""",
        body=(
            "See the [table](../../reports/exp-example/table.csv).\n\n"
            "## Design review\n\n### Blocking findings\n\nNone.\n\n"
            "### Author response\n\nResolved.\n\n"
            "## Code review\n\n### Blocking findings\n\nNone.\n\n"
            "### Author response\n\nResolved.\n"
        ),
    )
    report_dir = tmp_path / "reports/exp-example"
    report_dir.mkdir(parents=True)
    (report_dir / "table.csv").write_text("a,b\n1,2\n", encoding="utf-8")
    (report_dir / "manifest.json").write_text(
        json.dumps({"files": ["table.csv"], "run_id": "run-1"}),
        encoding="utf-8",
    )
    implementation = tmp_path / "src/mlproject/example.py"
    implementation.parent.mkdir(parents=True)
    implementation.write_text("class Example:\n    pass\n", encoding="utf-8")
    return docs


def _load(tmp_path: Path):
    return load_documentation(_build_valid_tree(tmp_path), repo_root=tmp_path)


def test_loads_valid_documentation_tree(tmp_path: Path) -> None:
    index = _load(tmp_path)

    assert len(index.documents) == 8
    assert index.by_id["exp-example"] is not None
    assert index.by_alias["example"].metadata.id == "method-example"


def test_skips_plain_markdown(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    (docs / "README.md").write_text("# Not a record\n", encoding="utf-8")

    index = load_documentation(docs, repo_root=tmp_path)

    assert len(index.documents) == 8


def test_empty_documentation_root_is_rejected(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    docs.mkdir()
    (docs / "README.md").write_text("# Notes\n", encoding="utf-8")

    with pytest.raises(DocumentationError, match="no documentation records found"):
        load_documentation(docs, repo_root=tmp_path)


def test_duplicate_document_id_is_reported(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    _write(
        docs,
        "duplicate.md",
        """
id: exp-example
type: project_context
title: Duplicate
created: 2026-01-01T10:00:00+01:00
aliases: [exp-example]
""",
    )

    with pytest.raises(DocumentationError, match="duplicate document id"):
        load_documentation(docs, repo_root=tmp_path)


def test_alias_collision_is_reported(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/literature.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "aliases: [literature-example]",
            "aliases: [literature-example, example]",
        ),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="alias 'example' is already used"):
        load_documentation(docs, repo_root=tmp_path)


def test_unknown_method_reference_is_reported(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/literature.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "method: method-example",
            "method: missing-method",
        ),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="unknown method 'missing-method'"):
        load_documentation(docs, repo_root=tmp_path)


def test_current_revision_must_be_finalized(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/revisions/revision-example/revision.md"
    path.write_text(
        _document(
            _revision(
                "implemented",
                """  - at: 2026-01-01T10:00:00+01:00
    status: proposed
  - at: 2026-01-01T11:00:00+01:00
    status: approved
  - at: 2026-01-01T12:00:00+01:00
    status: implemented""",
            ),
            body=(
                "## Literature rationale\n\nText.\n\n"
                "## Pre-approval review\n\n### Blocking findings\n\nNone.\n\n"
                "### Author response\n\nResolved.\n"
            ),
        ),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="not 'finalized'"):
        load_documentation(docs, repo_root=tmp_path)


def test_finalized_revision_requires_report(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    (docs / "methods/method-example/revisions/revision-example/report.md").unlink()

    with pytest.raises(
        DocumentationError,
        match="finalized revision 'revision-example' has no report",
    ):
        load_documentation(docs, repo_root=tmp_path)


def test_finalized_revision_requires_finalization_review(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/revisions/revision-example/report.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            """finalization_review:
  reviewer: independent-subagent
  verdict: ready
  reviewed_at: 2026-01-02T12:30:00+01:00
""",
            "",
        ),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="has no finalization review"):
        load_documentation(docs, repo_root=tmp_path)


def test_approved_revision_requires_pre_approval_review(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/revisions/revision-example/revision.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            """pre_approval_review:
  reviewer: independent-subagent
  verdict: ready
  reviewed_at: 2026-01-01T10:30:00+01:00
""",
            "",
        ),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="must record a pre-approval review"):
        load_documentation(docs, repo_root=tmp_path)


@pytest.mark.parametrize(
    ("field", "message"),
    [
        ("design_review", "must record a design review"),
        ("code_review", "must record a code review"),
    ],
)
def test_experiment_requires_review_records(
    tmp_path: Path,
    field: str,
    message: str,
) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "experiments/exp-example.md"
    text = path.read_text(encoding="utf-8")
    block = next(
        line + "\n" + "\n".join(text.splitlines()[index + 1 : index + 4])
        for index, line in enumerate(text.splitlines())
        if line == f"{field}:"
    )
    path.write_text(text.replace(block + "\n", ""), encoding="utf-8")

    with pytest.raises(DocumentationError, match=message):
        load_documentation(docs, repo_root=tmp_path)


def test_experiment_id_must_match_a_brief(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "experiments/exp-example.md"
    path.write_text(
        path.read_text(encoding="utf-8")
        .replace("id: exp-example", "id: exp-missing", 1)
        .replace("aliases: [exp-example]", "aliases: [exp-missing]", 1),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="does not match an experiment brief"):
        load_documentation(docs, repo_root=tmp_path)


def test_experiment_claim_must_be_in_the_brief(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "experiments/exp-example.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "claims: [rq-example]",
            "claims: [rq-example, rq-extra]",
        ),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="claims outside its brief"):
        load_documentation(docs, repo_root=tmp_path)


def test_report_manifest_files_are_checked(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    (tmp_path / "reports/exp-example/table.csv").unlink()

    with pytest.raises(
        DocumentationError,
        match=r"report artifact not found: table\.csv",
    ):
        load_documentation(docs, repo_root=tmp_path)


def test_markdown_links_are_checked(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "experiments/exp-example.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "../../reports/exp-example/table.csv",
            "../../reports/exp-example/missing.csv",
        ),
        encoding="utf-8",
    )

    with pytest.raises(DocumentationError, match="link target not found"):
        load_documentation(docs, repo_root=tmp_path)


def test_code_paths_are_checked(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    (tmp_path / "src/mlproject/example.py").unlink()

    with pytest.raises(DocumentationError, match="implementation path not found"):
        load_documentation(docs, repo_root=tmp_path)


def test_composition_cycles_are_reported(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    description = docs / "methods/method-example/description.md"
    description.write_text(
        description.read_text(encoding="utf-8").replace(
            "current_revision: revision-example",
            "current_revision: revision-example\ncomposed_of: [method-other]",
        ),
        encoding="utf-8",
    )
    _write(
        docs,
        "methods/method-other/description.md",
        """
id: method-other
type: method_unit
title: Other method
created: 2026-01-01T10:00:00+01:00
aliases: [method-other]
kind: component
composed_of: [method-example]
""",
    )

    with pytest.raises(DocumentationError, match="method composition cycle"):
        load_documentation(docs, repo_root=tmp_path)


def test_review_body_section_is_required_with_summary(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/revisions/revision-example/revision.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "## Pre-approval review\n\n### Blocking findings\n\nNone.\n\n"
            "### Author response\n\nResolved.\n",
            "",
        ),
        encoding="utf-8",
    )

    with pytest.raises(
        DocumentationError,
        match="no '## Pre-approval review' section",
    ):
        load_documentation(docs, repo_root=tmp_path)


def test_author_response_is_required_with_review_summary(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/revisions/revision-example/revision.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "### Author response\n\nResolved.\n",
            "",
            1,
        ),
        encoding="utf-8",
    )

    with pytest.raises(
        DocumentationError,
        match="no '### Author response' under '## Pre-approval review'",
    ):
        load_documentation(docs, repo_root=tmp_path)


def test_experiment_review_body_section_is_required(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "experiments/exp-example.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "## Code review\n\n### Blocking findings\n\nNone.\n\n"
            "### Author response\n\nResolved.\n",
            "",
        ),
        encoding="utf-8",
    )

    with pytest.raises(
        DocumentationError,
        match="no '## Code review' section",
    ):
        load_documentation(docs, repo_root=tmp_path)


def test_revision_status_transition_is_enforced(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "methods/method-example/revisions/revision-example/revision.md"
    path.write_text(
        _document(
            _revision(
                "finalized",
                """  - at: 2026-01-01T10:00:00+01:00
    status: proposed
  - at: 2026-01-01T11:00:00+01:00
    status: implemented
  - at: 2026-01-01T12:00:00+01:00
    status: finalized""",
            ),
            body=(
                "## Pre-approval review\n\n### Blocking findings\n\nNone.\n\n"
                "### Author response\n\nResolved.\n"
            ),
        ),
        encoding="utf-8",
    )

    with pytest.raises(
        DocumentationError,
        match="invalid status transition 'proposed' -> 'implemented'",
    ):
        load_documentation(docs, repo_root=tmp_path)


def test_experiment_status_transition_is_enforced(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "experiments/exp-example.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            "  - at: 2026-01-01T11:00:00+01:00\n    status: approved\n",
            "",
        ),
        encoding="utf-8",
    )

    with pytest.raises(
        DocumentationError,
        match="invalid status transition 'designing' -> 'implemented'",
    ):
        load_documentation(docs, repo_root=tmp_path)


def test_experiment_design_reentry_is_allowed(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)
    path = docs / "experiments/exp-example.md"
    path.write_text(
        path.read_text(encoding="utf-8").replace(
            """status: analysed
status_history:
  - at: 2026-01-01T10:00:00+01:00
    status: designing
  - at: 2026-01-01T11:00:00+01:00
    status: approved
  - at: 2026-01-01T12:00:00+01:00
    status: implemented
  - at: 2026-01-01T13:00:00+01:00
    status: executed
  - at: 2026-01-01T14:00:00+01:00
    status: analysed""",
            """status: designing
status_history:
  - at: 2026-01-01T10:00:00+01:00
    status: designing
  - at: 2026-01-01T11:00:00+01:00
    status: approved
  - at: 2026-01-01T12:00:00+01:00
    status: designing""",
        ),
        encoding="utf-8",
    )

    load_documentation(docs, repo_root=tmp_path)


def test_cli_reports_success(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    docs = _build_valid_tree(tmp_path)

    assert main([str(docs), "--repo-root", str(tmp_path)]) == 0
    assert "Validated 8 documentation files." in capsys.readouterr().out


def test_cli_reports_failure(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    docs = _build_valid_tree(tmp_path)
    (docs / "methods/method-example/revisions/revision-example/report.md").unlink()

    assert main([str(docs), "--repo-root", str(tmp_path)]) == 1
    assert "has no report" in capsys.readouterr().out
