from __future__ import annotations

import json
from pathlib import Path

from test_loader import _build_valid_tree

from method_docs.cli import main


def _run(repo: Path, *args: str) -> int:
    return main(["--repo-root", str(repo), *args])


def test_context_reads_current_state(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert _run(tmp_path, "context") == 0
    output = capsys.readouterr().out
    assert "method-example" in output
    assert "revision-example" in output
    assert "exp-example" in output
    assert "rq-example" in output
    assert "finalized" in output
    assert "DocumentationError" not in output


def test_context_selection_and_json(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert _run(tmp_path, "context", "--method", "method-example", "--json") == 0
    data = json.loads(capsys.readouterr().out)
    assert [method["id"] for method in data["methods"]] == ["method-example"]
    assert [revision["id"] for revision in data["revisions"]] == ["revision-example"]
    assert [experiment["id"] for experiment in data["experiments"]] == ["exp-example"]
    assert [claim["id"] for claim in data["claims"]] == ["rq-example"]


def test_context_rejects_unknown_selection(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert _run(tmp_path, "context", "--method", "missing") == 1
    assert "unknown method 'missing'" in capsys.readouterr().err


def test_packet_pre_approval(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    output = tmp_path / "packet.md"

    assert (
        _run(
            tmp_path,
            "packet",
            "revision-example",
            "--gate",
            "pre-approval",
            "--request",
            "Check whether this revision is ready.",
            "--out",
            str(output),
        )
        == 0
    )
    assert output.is_file()
    text = output.read_text(encoding="utf-8")
    assert "Gate: `pre-approval`" in text
    assert "Check whether this revision is ready." in text
    assert "## Target record" in text
    assert "## Current method view" in text
    assert "revision-example" in text
    assert "rq-example" in text
    assert "Pre-approval review" in text
    assert "Packet:" in capsys.readouterr().out


def test_packet_gate_type_mismatch(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    output = tmp_path / "packet.md"

    assert (
        _run(
            tmp_path,
            "packet",
            "exp-example",
            "--gate",
            "pre-approval",
            "--out",
            str(output),
        )
        == 1
    )
    assert "pre-approval packets require a method revision" in capsys.readouterr().err
    assert not output.exists()


def test_packet_code_and_diff(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    diff = tmp_path / "change.diff"
    diff.write_text("diff --git a/x.py b/x.py\n+print('x')\n", encoding="utf-8")
    output = tmp_path / "packet.md"

    assert (
        _run(
            tmp_path,
            "packet",
            "exp-example",
            "--gate",
            "code",
            "--diff-file",
            str(diff),
            "--out",
            str(output),
        )
        == 0
    )
    text = output.read_text(encoding="utf-8")
    assert "Gate: `code`" in text
    assert "## Code diff" in text
    assert "+print('x')" in text
    assert "Code review" in text


def test_packet_finalization_from_report(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    output = tmp_path / "packet.md"

    assert (
        _run(
            tmp_path,
            "packet",
            "revision-report-example",
            "--gate",
            "finalization",
            "--out",
            str(output),
        )
        == 0
    )
    text = output.read_text(encoding="utf-8")
    assert "Gate: `finalization`" in text
    assert "revision-report-example" in text
    assert "exp-example" in text
    assert "Finalization review" in text


def test_packet_unknown_record(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert (
        _run(
            tmp_path,
            "packet",
            "missing",
            "--gate",
            "design",
            "--out",
            str(tmp_path / "packet.md"),
        )
        == 1
    )
    assert "unknown record 'missing'" in capsys.readouterr().err


def test_bib_valid_and_strict(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    (tmp_path / "docs/bibliography.bib").write_text(
        "@article{known,\n  author = {A. Author},\n  title = {Title},\n"
        "  journal = {Journal},\n  year = {2026},\n}\n",
        encoding="utf-8",
    )
    (tmp_path / "docs/note.md").write_text("See [@known].\n", encoding="utf-8")

    assert _run(tmp_path, "bib", "--check") == 0
    assert "No structural citation problems found." in capsys.readouterr().out
    assert _run(tmp_path, "bib", "--check", "--strict") == 0
    capsys.readouterr()
    assert _run(tmp_path, "bib", "--json") == 0
    assert json.loads(capsys.readouterr().out)["citations"] == ["known"]


def test_bib_reports_problems(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)
    (tmp_path / "docs/bibliography.bib").write_text(
        "@article{known,\n  title = {Title},\n}\n"
        "@article{known,\n  author = {A. Author},\n  title = {Title},\n"
        "  journal = {Journal},\n  year = {2026},\n}\n",
        encoding="utf-8",
    )
    (tmp_path / "docs/note.md").write_text("See [@missing].\n", encoding="utf-8")

    assert _run(tmp_path, "bib", "--check") == 1
    output = capsys.readouterr().out
    assert "duplicate bibliography key" in output
    assert "missing required fields" in output
    assert "citation key not found" in output


def test_schema_query(capsys) -> None:
    assert main(["schema", "method_revision"]) == 0
    output = capsys.readouterr().out
    assert "# MethodRevision" in output
    assert "`methods`" in output
    assert "RevisionStatusEvent[]" in output

    assert main(["schema", "method_unit", "--json"]) == 0
    schema = json.loads(capsys.readouterr().out)
    assert schema["properties"]["kind"]["enum"] == ["method", "component"]


def test_schema_unknown_type(capsys) -> None:
    assert main(["schema", "missing_type"]) == 1
    assert "unknown schema type" in capsys.readouterr().err
