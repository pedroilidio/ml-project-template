from __future__ import annotations

import json
from pathlib import Path

from test_loader import _build_valid_tree

from method_docs.cli import main
from method_docs.loader import load_documentation


def _run(repo: Path, *args: str) -> int:
    return main(["--repo-root", str(repo), *args])


def test_context_reads_current_state(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert _run(tmp_path, "context") == 0
    output = capsys.readouterr().out
    assert "method-example" in output
    assert "change-example" in output
    assert "exp-example" in output
    assert "rq-example" in output
    assert "finalized" in output
    assert "DocumentationError" not in output


def test_context_selection_and_json(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert _run(tmp_path, "context", "--method", "method-example", "--json") == 0
    data = json.loads(capsys.readouterr().out)
    assert [method["id"] for method in data["methods"]] == ["method-example"]
    assert [change["id"] for change in data["changes"]] == ["change-example"]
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
            "change-example",
            "--gate",
            "pre-approval",
            "--request",
            "Check whether this change is ready.",
            "--out",
            str(output),
        )
        == 0
    )
    assert output.is_file()
    text = output.read_text(encoding="utf-8")
    assert "Gate: `pre-approval`" in text
    assert "Check whether this change is ready." in text
    assert "## Target record" in text
    assert "## Current method view" in text
    assert "change-example" in text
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
    assert "pre-approval packets require a method change" in capsys.readouterr().err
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
            "change-report-example",
            "--gate",
            "finalization",
            "--out",
            str(output),
        )
        == 0
    )
    text = output.read_text(encoding="utf-8")
    assert "Gate: `finalization`" in text
    assert "change-report-example" in text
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
    assert main(["schema", "method_change"]) == 0
    output = capsys.readouterr().out
    assert "# MethodChange" in output
    assert "`methods`" in output
    assert "ChangeStatusEvent[]" in output

    assert main(["schema", "method_unit", "--json"]) == 0
    schema = json.loads(capsys.readouterr().out)
    assert schema["properties"]["kind"]["enum"] == ["method", "component"]


def test_schema_unknown_type(capsys) -> None:
    assert main(["schema", "missing_type"]) == 1
    assert "unknown schema type" in capsys.readouterr().err


def test_new_change_creates_change_and_report(tmp_path: Path) -> None:
    docs = _build_valid_tree(tmp_path)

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
    change = docs / "changes/change-second/change.md"
    report = docs / "changes/change-second/report.md"
    assert change.is_file()
    assert report.is_file()
    index = load_documentation(docs, repo_root=tmp_path)
    loaded = index.by_id["change-second"]
    assert loaded.metadata.status == "proposed"
    assert loaded.metadata.methods == ("method-example",)
    assert index.by_id["change-report-change-second"].metadata.change == "change-second"


def test_new_change_rejects_unknown_method(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert (
        _run(
            tmp_path,
            "new",
            "change",
            "--id",
            "change-second",
            "--method",
            "missing",
            "--title",
            "Second change",
            "--primary-claim",
            "rq-example",
        )
        == 1
    )
    assert "unknown method 'missing'" in capsys.readouterr().err


def test_new_experiment_from_brief(tmp_path: Path, capsys) -> None:
    docs = _build_valid_tree(tmp_path)
    experiment = docs / "experiments/exp-example.md"
    experiment.unlink()
    report = docs / "methods/method-example/changes/change-example/report.md"
    report.write_text(
        report.read_text(encoding="utf-8").replace(
            "See the [experiment](../../../../experiments/exp-example.md).",
            "See the experiment record.",
        ),
        encoding="utf-8",
    )
    motivation = docs / "methods/method-example/motivation.md"
    motivation.write_text(
        motivation.read_text(encoding="utf-8").replace(
            "        experiments: [exp-example]\n",
            "",
        ),
        encoding="utf-8",
    )

    assert _run(tmp_path, "new", "experiment", "--from-brief", "exp-example") == 0
    assert experiment.is_file()
    index = load_documentation(docs, repo_root=tmp_path)
    loaded = index.by_id["exp-example"]
    assert loaded.metadata.status == "designing"
    assert loaded.metadata.methods == ("method-example",)
    assert loaded.metadata.claims == ("rq-example",)
    assert "Created experiment:" in capsys.readouterr().out


def test_new_experiment_rejects_existing_record(tmp_path: Path, capsys) -> None:
    _build_valid_tree(tmp_path)

    assert _run(tmp_path, "new", "experiment", "--from-brief", "exp-example") == 1
    assert "record id or alias already exists" in capsys.readouterr().err
