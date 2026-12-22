from __future__ import annotations

import json
from pathlib import Path

import pytest
from test_loader import _build_valid_tree, _write
from test_versions import _manifest, _versioned_tree

from method_docs.cli import main
from method_docs.workflow import (
    SOURCE_MAX_BYTES,
    WORKFLOW_VIEW_VERSION,
    read_workflow_source,
)


def _run(repo: Path, *args: str) -> int:
    return main(["--repo-root", str(repo), *args])


def _change_path(repo: Path) -> Path:
    return next((repo / "docs").rglob("change.md"))


def test_workflow_view_exposes_record_facts(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert _run(tmp_path, "workflow", "--json") == 0
    view = json.loads(capsys.readouterr().out)

    assert view["schema_version"] == WORKFLOW_VIEW_VERSION
    assert view["methods"][0]["title"] == "Example method"
    assert view["methods"][0]["kind"] == "method"
    assert view["methods"][0]["composed_of"] == []
    assert view["methods"][0]["implementation"] == [
        {"path": "src/mlproject/example.py", "symbols": ["Example"]}
    ]
    assert "src/mlproject/example.py" in view["source_paths"]

    change = view["changes"][0]
    assert change["title"] == "Example change"
    assert change["status"] == "finalized"
    assert [event["status"] for event in change["status_history"]] == [
        "proposed",
        "approved",
        "implemented",
        "finalized",
    ]
    assert change["pre_approval_review"]["verdict"] == "ready"
    assert change["finalization_review"]["reviewer"] == "independent-subagent"
    assert change["experiment_briefs"][0]["id"] == "exp-example"
    assert change["report"] == (
        "docs/methods/method-example/changes/change-example/report.md"
    )

    experiment = view["experiments"][0]
    assert experiment["title"] == "Example experiment"
    assert experiment["status"] == "analysed"
    assert [event["status"] for event in experiment["status_history"]] == [
        "designing",
        "approved",
        "implemented",
        "executed",
        "analysed",
    ]
    assert experiment["design_review"]["verdict"] == "ready"
    assert experiment["code_review"]["verdict"] == "ready"
    assert experiment["claims"] == ["rq-example"]

    assert view["claims"][0]["statement"] == "Does the method work?"
    assert view["claims"][0]["method"] == "method-example"
    paths = [
        item["path"]
        for collection in ("methods", "changes", "experiments", "claims")
        for item in view[collection]
    ]
    assert all(not Path(path).is_absolute() for path in paths)


def test_workflow_view_exposes_version_reviews(tmp_path: Path, capsys) -> None:
    manifest = _manifest()
    manifest["versions"][0]["reviews"] = [
        {
            "gate": "pre-approval",
            "round": 1,
            "reviewer": "independent-subagent",
            "verdict": "revise",
            "reviewed_at": "2026-01-01T10:15:00+01:00",
            "note": "Add a baseline comparison.",
        },
        {
            "gate": "pre-approval",
            "round": 2,
            "reviewer": "independent-subagent",
            "verdict": "ready",
            "reviewed_at": "2026-01-01T10:30:00+01:00",
        },
        {
            "gate": "finalization",
            "round": 1,
            "reviewer": "independent-subagent",
            "verdict": "ready",
            "reviewed_at": "2026-01-02T09:00:00+01:00",
            "note": "Ready for finalization.",
        },
    ]
    manifest["versions"].append(
        {
            "id": "v2",
            "parent": "v1",
            "commit": "b" * 40,
            "state": "candidate",
            "change_class": "implementation",
            "summary": "Implementation refinement",
            "created_at": "2026-01-03T10:00:00+01:00",
            "reviews": [
                {
                    "gate": "code",
                    "round": 1,
                    "reviewer": "independent-subagent",
                    "verdict": "revise",
                    "reviewed_at": "2026-01-03T10:30:00+01:00",
                    "note": "Tighten the loop bound.",
                },
            ],
        }
    )
    _versioned_tree(tmp_path, manifest=manifest)

    assert _run(tmp_path, "workflow", "--json") == 0
    view = json.loads(capsys.readouterr().out)

    change = view["changes"][0]
    assert change["active_version"] == "v1"
    assert change["versions"] == [
        {
            "id": "v1",
            "parent": None,
            "commit": "a" * 40,
            "state": "finalized",
            "change_class": "method",
            "summary": "Final method version",
            "review_count": 3,
            "reviews": [
                {
                    "gate": "pre-approval",
                    "round": 1,
                    "reviewer": "independent-subagent",
                    "verdict": "revise",
                    "reviewed_at": "2026-01-01T10:15:00+01:00",
                    "note": "Add a baseline comparison.",
                },
                {
                    "gate": "pre-approval",
                    "round": 2,
                    "reviewer": "independent-subagent",
                    "verdict": "ready",
                    "reviewed_at": "2026-01-01T10:30:00+01:00",
                    "note": None,
                },
                {
                    "gate": "finalization",
                    "round": 1,
                    "reviewer": "independent-subagent",
                    "verdict": "ready",
                    "reviewed_at": "2026-01-02T09:00:00+01:00",
                    "note": "Ready for finalization.",
                },
            ],
            "active": True,
            "evidence": ["exp-example"],
            "evidence_waiver": None,
        },
        {
            "id": "v2",
            "parent": "v1",
            "commit": "b" * 40,
            "state": "candidate",
            "change_class": "implementation",
            "summary": "Implementation refinement",
            "review_count": 1,
            "reviews": [
                {
                    "gate": "code",
                    "round": 1,
                    "reviewer": "independent-subagent",
                    "verdict": "revise",
                    "reviewed_at": "2026-01-03T10:30:00+01:00",
                    "note": "Tighten the loop bound.",
                },
            ],
            "active": False,
            "evidence": [],
            "evidence_waiver": None,
        },
    ]


def test_workflow_view_exposes_method_composition(tmp_path: Path, capsys) -> None:
    docs = _build_valid_tree(tmp_path)
    implementation = tmp_path / "src/mlproject/component.py"
    implementation.write_text("class Component:\n    pass\n", encoding="utf-8")
    _write(
        docs,
        "methods/component-example/description.md",
        """
id: component-example
type: method_unit
title: Example component
created: 2026-01-01T10:00:00+01:00
aliases: [component-example]
kind: component
implementation:
  - path: src/mlproject/component.py
    symbols: [Component]
""",
    )
    method_path = docs / "methods/method-example/description.md"
    method_path.write_text(
        method_path.read_text(encoding="utf-8").replace(
            "kind: method\n",
            "kind: method\ncomposed_of: [component-example]\n",
        ),
        encoding="utf-8",
    )

    assert _run(tmp_path, "workflow", "--json") == 0
    view = json.loads(capsys.readouterr().out)
    methods = {item["id"]: item for item in view["methods"]}

    assert methods["method-example"]["composed_of"] == ["component-example"]
    assert methods["component-example"]["kind"] == "component"
    assert methods["component-example"]["implementation"][0]["path"] == (
        "src/mlproject/component.py"
    )
    assert "src/mlproject/component.py" in view["source_paths"]


def test_source_reads_only_referenced_text_files(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    record = "docs/methods/method-example/description.md"

    assert _run(tmp_path, "source", "--path", record, "--json") == 0
    result = json.loads(capsys.readouterr().out)
    assert result["path"] == record
    assert result["content"] == (tmp_path / record).read_text(encoding="utf-8")

    assert (
        _run(
            tmp_path,
            "source",
            "--path",
            "src/mlproject/example.py",
            "--json",
        )
        == 0
    )
    result = json.loads(capsys.readouterr().out)
    assert "class Example" in result["content"]


def test_source_rejects_unreferenced_and_traversing_paths(
    tmp_path: Path,
    capsys,
) -> None:
    _build_valid_tree(tmp_path)
    (tmp_path / "docs/unreferenced.md").write_text("private\n", encoding="utf-8")

    assert _run(tmp_path, "source", "--path", "docs/unreferenced.md", "--json") == 3
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "not referenced" in captured.err

    assert _run(tmp_path, "source", "--path", "../outside.txt", "--json") == 3
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "repository-relative" in captured.err


def test_source_rejects_missing_binary_and_large_files(tmp_path: Path) -> None:
    docs = tmp_path / "docs"
    docs.mkdir()

    with pytest.raises(ValueError, match="not available"):
        read_workflow_source(
            {"source_paths": ["docs/missing.txt"]},
            tmp_path,
            "docs/missing.txt",
        )

    binary = docs / "binary.txt"
    binary.write_bytes(b"\xff\xfe\x00")
    with pytest.raises(ValueError, match="not UTF-8 text"):
        read_workflow_source(
            {"source_paths": ["docs/binary.txt"]},
            tmp_path,
            "docs/binary.txt",
        )

    large = docs / "large.txt"
    large.write_text("x" * (SOURCE_MAX_BYTES + 1), encoding="utf-8")
    with pytest.raises(ValueError, match="inspection limit"):
        read_workflow_source(
            {"source_paths": ["docs/large.txt"]},
            tmp_path,
            "docs/large.txt",
        )


def test_source_rejects_a_symlink_escape(
    tmp_path: Path,
    tmp_path_factory,
) -> None:
    outside = tmp_path_factory.mktemp("source-outside")
    secret = outside / "secret.txt"
    secret.write_text("not part of the repository", encoding="utf-8")
    docs = tmp_path / "docs"
    docs.mkdir()
    link = docs / "linked.txt"
    try:
        link.symlink_to(secret)
    except OSError:
        pytest.skip("symlinks are unavailable on this platform")

    with pytest.raises(ValueError, match="leaves the repository"):
        read_workflow_source(
            {"source_paths": ["docs/linked.txt"]},
            tmp_path,
            "docs/linked.txt",
        )


def test_workflow_view_rejects_invalid_records_without_partial_json(
    tmp_path: Path,
    capsys,
) -> None:
    _build_valid_tree(tmp_path)
    change_path = _change_path(tmp_path)
    change_path.write_text(
        change_path.read_text(encoding="utf-8").replace(
            "status: finalized",
            "status: not-a-status",
        ),
        encoding="utf-8",
    )

    assert _run(tmp_path, "workflow", "--json") == 2
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "not-a-status" in captured.err or "status" in captured.err


def test_workflow_view_reads_scaffolded_records(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    change_path = _change_path(tmp_path)
    change_path.write_text(
        change_path.read_text(encoding="utf-8").replace(
            "pre_approval_review:",
            """  - id: exp-second
    title: Second experiment
    claims: [rq-example]
    question: Does the second experiment work?
    expected_evidence: A second comparison.
pre_approval_review:""",
        ),
        encoding="utf-8",
    )

    assert (
        _run(
            tmp_path,
            "new",
            "change",
            "--id",
            "change-second",
            "--method",
            "method-example",
            "--title",
            "Second change",
            "--primary-claim",
            "rq-example",
        )
        == 0
    )
    assert _run(tmp_path, "new", "experiment", "--from-brief", "exp-second") == 0
    capsys.readouterr()

    assert _run(tmp_path, "workflow", "--json") == 0
    view = json.loads(capsys.readouterr().out)
    changes = {item["id"]: item for item in view["changes"]}
    experiments = {item["id"]: item for item in view["experiments"]}

    assert changes["change-second"]["status"] == "proposed"
    assert changes["change-second"]["title"] == "Second change"
    assert experiments["exp-second"]["status"] == "designing"
    assert experiments["exp-second"]["title"] == "Second experiment"
