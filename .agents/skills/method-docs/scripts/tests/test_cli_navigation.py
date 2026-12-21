from __future__ import annotations

import json
import subprocess
from pathlib import Path

from test_migration import _top_level_tree

from method_docs.cli import main


def _run(repo: Path, *args: str) -> int:
    return main(["--repo-root", str(repo), *args])


def _note(repo: Path) -> Path:
    path = repo / "notes.md"
    path.write_text(
        """---
title: Notes
summary: A short file summary.
---
# Notes

## First section

This is the first summary.

More first content.

### Child

Child summary.

Child content.

## Second section

Second summary.
""",
        encoding="utf-8",
    )
    return path


def test_outline_show_and_edit_cli(tmp_path: Path, capsys) -> None:
    path = _note(tmp_path)
    assert _run(tmp_path, "outline", "notes.md") == 0
    data = json.loads(capsys.readouterr().out)
    assert data["fingerprint"].startswith("sha256:")
    assert data["children"][0]["title"] == "First section"
    fingerprint = data["fingerprint"]

    assert (
        _run(tmp_path, "show", "notes.md", "--section", "1.1", "--content") == 0
    )
    shown = json.loads(capsys.readouterr().out)
    assert "Child summary." in shown["content"]

    assert _run(tmp_path, "outline", ".", "--recursive", "--markdown") == 0
    assert "notes.md" in capsys.readouterr().out

    assert (
        _run(
            tmp_path,
            "edit",
            "append",
            "notes.md",
            "--section",
            "1.1",
            "--text",
            "Appended paragraph.",
            "--if-match",
            fingerprint,
            "--dry-run",
        )
        == 0
    )
    receipt = json.loads(capsys.readouterr().out)
    assert receipt["lines_delta"] >= 1
    assert "Appended paragraph." not in path.read_text(encoding="utf-8")

    assert (
        _run(
            tmp_path,
            "edit",
            "append",
            "notes.md",
            "--section",
            "1.1",
            "--text",
            "Appended paragraph.",
            "--if-match",
            fingerprint,
        )
        == 0
    )
    capsys.readouterr()
    assert "Appended paragraph." in path.read_text(encoding="utf-8")


def test_edit_rejects_stale_fingerprint(tmp_path: Path, capsys) -> None:
    _note(tmp_path)
    assert (
        _run(
            tmp_path,
            "edit",
            "append",
            "notes.md",
            "--section",
            "1",
            "--text",
            "Text.",
            "--if-match",
            "sha256:0000000000000000",
        )
        == 1
    )
    assert "fingerprint" in capsys.readouterr().err.lower()


def test_recent_cli(tmp_path: Path, capsys) -> None:
    docs = tmp_path / "docs"
    docs.mkdir()
    (docs / "note.md").write_text("# Note\n", encoding="utf-8")
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.name", "Test"], cwd=tmp_path, check=True)
    subprocess.run(["git", "add", "docs"], cwd=tmp_path, check=True)
    subprocess.run(["git", "commit", "-q", "-m", "docs update"], cwd=tmp_path, check=True)

    assert _run(tmp_path, "recent", "--json", "--limit", "5") == 0
    data = json.loads(capsys.readouterr().out)
    assert data["commits"][0]["subject"] == "docs update"
    assert "docs/note.md" in data["commits"][0]["paths"]


def test_migrate_cli_is_dry_run_by_default(tmp_path: Path, capsys) -> None:
    _top_level_tree(tmp_path)

    assert _run(tmp_path, "migrate") == 0
    assert "dry run" in capsys.readouterr().out
    assert (tmp_path / "docs/revisions/revision-example/revision.md").is_file()

    assert _run(tmp_path, "migrate", "--apply") == 0
    capsys.readouterr()
    assert (tmp_path / "docs/changes/revision-example/change.md").is_file()
    assert not (tmp_path / "docs/revisions/revision-example/revision.md").exists()
