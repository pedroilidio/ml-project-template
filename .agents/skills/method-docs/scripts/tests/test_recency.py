from __future__ import annotations

import json
import os
import shutil
import subprocess
from datetime import datetime
from pathlib import Path

import pytest

from method_docs.recency import (
    RecencyError,
    collect_recent_changes,
    recent_changes,
    render_recent_changes,
)

pytestmark = pytest.mark.skipif(
    shutil.which("git") is None,
    reason="git executable is not available",
)

DATE_1 = "2026-01-01T10:00:00+00:00"
DATE_2 = "2026-01-02T10:00:00+00:00"
DATE_3 = "2026-01-03T10:00:00+00:00"
DATE_4 = "2026-01-04T10:00:00+00:00"


def _git(
    repo: Path,
    *args: str,
    env: dict[str, str] | None = None,
) -> str:
    environment = {
        **os.environ,
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_CONFIG_GLOBAL": os.devnull,
    }
    if env is not None:
        environment.update(env)
    result = subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True,
        text=True,
        check=False,
        env=environment,
    )
    assert result.returncode == 0, result.stderr
    return result.stdout


def _init_repo(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    _git(path, "init", "-q")
    _git(path, "config", "user.name", "Recency Test")
    _git(path, "config", "user.email", "recency@example.com")
    _git(path, "config", "commit.gpgsign", "false")
    return path


def _commit(
    repo: Path,
    files: dict[str, str],
    message: str,
    date: str,
) -> str:
    for relative, content in files.items():
        file_path = repo / relative
        file_path.parent.mkdir(parents=True, exist_ok=True)
        file_path.write_text(content, encoding="utf-8")
    _git(repo, "add", "-A")
    _git(
        repo,
        "commit",
        "-q",
        "-m",
        message,
        env={"GIT_AUTHOR_DATE": date, "GIT_COMMITTER_DATE": date},
    )
    return _git(repo, "rev-parse", "HEAD").strip()


def _docs_repo(tmp_path: Path) -> tuple[Path, dict[str, str]]:
    repo = _init_repo(tmp_path / "repo")
    hashes = {
        "code_initial": _commit(
            repo,
            {"src/code.py": "value = 1\n"},
            "code: initial",
            DATE_1,
        ),
        "docs_a": _commit(
            repo,
            {"docs/a.md": "# A\n", "src/code.py": "value = 2\n"},
            "docs: add a",
            DATE_2,
        ),
        "docs_b": _commit(
            repo,
            {"docs/b.md": "# B\n"},
            "docs: add b",
            DATE_3,
        ),
        "code_update": _commit(
            repo,
            {"src/code.py": "value = 3\n"},
            "code: update",
            DATE_4,
        ),
    }
    return repo, hashes


def test_recent_changes_lists_docs_commits_newest_first(tmp_path: Path) -> None:
    repo, hashes = _docs_repo(tmp_path)

    result = recent_changes(repo)

    assert result["docs_path"] == "docs"
    assert result["limit"] == 20
    assert [commit["commit"] for commit in result["commits"]] == [
        hashes["docs_b"],
        hashes["docs_a"],
    ]
    newest, older = result["commits"]
    assert newest["subject"] == "docs: add b"
    assert newest["date"] == DATE_3
    assert newest["paths"] == ["docs/b.md"]
    assert older["subject"] == "docs: add a"
    assert older["date"] == DATE_2
    assert older["paths"] == ["docs/a.md"]
    assert isinstance(newest["paths"], list)
    assert datetime.fromisoformat(newest["date"]) == datetime.fromisoformat(DATE_3)
    json.dumps(result)

    typed = collect_recent_changes(repo)
    assert [commit.commit for commit in typed] == [hashes["docs_b"], hashes["docs_a"]]
    assert typed[0].paths == ("docs/b.md",)
    assert typed[0].to_dict() == newest

    # A subdirectory of the repository resolves to the Git worktree top level.
    assert recent_changes(repo / "docs") == result


def test_limit_and_path_scope_are_configurable(tmp_path: Path) -> None:
    repo, hashes = _docs_repo(tmp_path)

    newest_only = recent_changes(repo, limit=1)
    assert [commit["commit"] for commit in newest_only["commits"]] == [
        hashes["docs_b"]
    ]
    assert newest_only["limit"] == 1
    assert len(collect_recent_changes(repo, limit=2)) == 2

    src = recent_changes(repo, docs_path="src")
    assert src["docs_path"] == "src"
    assert [commit["commit"] for commit in src["commits"]] == [
        hashes["code_update"],
        hashes["docs_a"],
        hashes["code_initial"],
    ]
    assert all(
        commit["paths"] == ["src/code.py"] for commit in src["commits"]
    )
    assert recent_changes(repo, docs_path="./docs") == recent_changes(repo)

    for invalid_limit in (0, -1, True):
        with pytest.raises(RecencyError, match="limit must be a positive integer"):
            recent_changes(repo, limit=invalid_limit)
    for invalid_path in (
        "",
        "   ",
        "../outside",
        "/absolute",
        "docs\\windows",
        ".",
    ):
        with pytest.raises(RecencyError):
            recent_changes(repo, docs_path=invalid_path)


def test_unicode_and_spaced_paths_are_returned_verbatim(tmp_path: Path) -> None:
    repo = _init_repo(tmp_path / "repo")
    commit = _commit(
        repo,
        {
            "docs/with space.md": "# Spaced\n",
            "docs/caf\u00e9.md": "# Cafe\n",
        },
        "docs: unusual paths",
        DATE_1,
    )

    result = recent_changes(repo)

    assert len(result["commits"]) == 1
    assert result["commits"][0]["commit"] == commit
    assert set(result["commits"][0]["paths"]) == {
        "docs/with space.md",
        "docs/caf\u00e9.md",
    }


def test_empty_repository_returns_no_commits(tmp_path: Path) -> None:
    repo = _init_repo(tmp_path / "empty")

    result = recent_changes(repo)

    assert result["commits"] == []
    assert collect_recent_changes(repo) == ()
    rendered = render_recent_changes(result)
    assert "No commits affecting this path were found." in rendered


def test_non_git_directory_raises_a_clear_error(tmp_path: Path) -> None:
    plain = tmp_path / "plain"
    plain.mkdir()

    with pytest.raises(RecencyError, match="not a Git repository"):
        recent_changes(plain)
    with pytest.raises(RecencyError, match="not a Git repository"):
        collect_recent_changes(plain)
    with pytest.raises(RecencyError, match="not a directory"):
        recent_changes(tmp_path / "missing")


def test_render_recent_changes_text_and_json(tmp_path: Path) -> None:
    repo, hashes = _docs_repo(tmp_path)
    result = recent_changes(repo)

    text = render_recent_changes(result)
    assert text.startswith("# Recent changes under `docs` (limit 20)\n")
    assert "docs: add b" in text
    assert hashes["docs_b"][:12] in text
    assert "`docs/b.md`" in text

    payload = json.loads(render_recent_changes(result, json_output=True))
    assert payload == result
