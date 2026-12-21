"""Git-derived recent changes for documentation files.

Recency comes only from the repository's Git history; there is no manual
``last_changed`` field.  A non-Git directory, a missing ``git`` executable, or a
Git failure raises :class:`RecencyError` with a clear message rather than
returning a silent empty list.  An empty repository with no commits yet is still
a valid repository and returns no commits.  Merge commits are skipped; the
non-merge commits that changed the docs path are reported instead.
"""

from __future__ import annotations

import json
import shutil
import subprocess
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import Any

DEFAULT_DOCS_PATH = "docs"
DEFAULT_RECENT_LIMIT = 20

_SELECTOR_SEPARATOR = "\x1e"
_FIELD_SEPARATOR = "\x1f"


class RecencyError(ValueError):
    """Recent Git changes could not be derived for the requested repository."""


@dataclass(frozen=True, kw_only=True, slots=True)
class RecentCommit:
    """One Git commit that changed the requested docs path."""

    commit: str
    date: str
    subject: str
    paths: tuple[str, ...]

    def to_dict(self) -> dict[str, Any]:
        return {
            "commit": self.commit,
            "date": self.date,
            "subject": self.subject,
            "paths": list(self.paths),
        }


def _check_limit(limit: int) -> None:
    if isinstance(limit, bool) or not isinstance(limit, int) or limit < 1:
        raise RecencyError("limit must be a positive integer")


def _normalize_docs_path(docs_path: str) -> str:
    if not isinstance(docs_path, str):
        raise RecencyError("docs_path must be a string")
    raw = docs_path.strip()
    if not raw:
        raise RecencyError("docs_path must not be empty")
    if "\\" in raw:
        raise RecencyError("docs_path must use forward slashes")
    if raw.startswith("/"):
        raise RecencyError("docs_path must be repository-relative")
    parts = raw.split("/")
    if ".." in parts:
        raise RecencyError("docs_path must not contain '..'")
    normalized = "/".join(part for part in parts if part not in ("", "."))
    if not normalized:
        raise RecencyError("docs_path must name a path inside the repository")
    return normalized


def _run_git(
    git: str,
    repo_root: Path,
    *args: str,
) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [git, "--no-pager", "-C", str(repo_root), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )


def _parse_log(output: str) -> tuple[RecentCommit, ...]:
    commits: list[RecentCommit] = []
    for chunk in output.split(_SELECTOR_SEPARATOR):
        if not chunk.strip():
            continue
        lines = chunk.splitlines()
        header = lines[0]
        fields = header.split(_FIELD_SEPARATOR, 2)
        if len(fields) != 3:
            raise RecencyError(f"unexpected git log output: {header!r}")
        commit, date, subject = fields
        paths = tuple(
            line.rstrip("\r")
            for line in lines[1:]
            if line.strip()
        )
        commits.append(
            RecentCommit(
                commit=commit,
                date=date,
                subject=subject,
                paths=paths,
            )
        )
    return tuple(commits)


def _collect(
    repo_root: Path | str,
    *,
    docs_path: str,
    limit: int,
) -> tuple[RecentCommit, ...]:
    _check_limit(limit)
    root = Path(repo_root).resolve()
    if not root.is_dir():
        raise RecencyError(f"repository root is not a directory: {repo_root!r}")
    git = shutil.which("git")
    if git is None:
        raise RecencyError("git executable was not found on PATH")
    toplevel = _run_git(git, root, "rev-parse", "--show-toplevel")
    if toplevel.returncode != 0 or not toplevel.stdout.strip():
        detail = toplevel.stderr.strip() or "not a Git work tree"
        raise RecencyError(f"not a Git repository: {root} ({detail})")
    git_root = Path(toplevel.stdout.strip()).resolve()
    if not (git_root / docs_path).resolve().is_relative_to(git_root):
        raise RecencyError(f"docs_path leaves the repository: {docs_path!r}")
    head = _run_git(git, git_root, "rev-parse", "--verify", "--quiet", "HEAD")
    if head.returncode != 0:
        return ()
    result = _run_git(
        git,
        git_root,
        "-c",
        "core.quotepath=false",
        "log",
        "--no-merges",
        f"--max-count={limit}",
        f"--format={_SELECTOR_SEPARATOR}%H{_FIELD_SEPARATOR}%cI"
        f"{_FIELD_SEPARATOR}%s",
        "--name-only",
        "--no-renames",
        "--",
        docs_path,
    )
    if result.returncode != 0:
        detail = result.stderr.strip() or f"exit status {result.returncode}"
        raise RecencyError(f"git log failed for {docs_path!r}: {detail}")
    return _parse_log(result.stdout)


def collect_recent_changes(
    repo_root: Path | str,
    *,
    docs_path: str = DEFAULT_DOCS_PATH,
    limit: int = DEFAULT_RECENT_LIMIT,
) -> tuple[RecentCommit, ...]:
    """Return typed recent commits affecting ``docs_path``, newest first."""

    return _collect(
        repo_root,
        docs_path=_normalize_docs_path(docs_path),
        limit=limit,
    )


def recent_changes(
    repo_root: Path | str,
    *,
    docs_path: str = DEFAULT_DOCS_PATH,
    limit: int = DEFAULT_RECENT_LIMIT,
) -> dict[str, Any]:
    """Return JSON-serializable recent commits affecting ``docs_path``.

    ``repo_root`` is resolved to the Git worktree top level and ``docs_path`` is
    interpreted relative to that top level.  Each commit carries its full hash,
    strict ISO 8601 committer date, subject, and the changed paths under
    ``docs_path``.  No commit is recorded for changes outside ``docs_path``.
    """

    normalized = _normalize_docs_path(docs_path)
    commits = _collect(repo_root, docs_path=normalized, limit=limit)
    return {
        "docs_path": normalized,
        "limit": limit,
        "commits": [commit.to_dict() for commit in commits],
    }


def render_recent_changes(
    data: Mapping[str, Any],
    *,
    json_output: bool = False,
) -> str:
    """Render a :func:`recent_changes` result as JSON or compact Markdown."""

    if json_output:
        return json.dumps(dict(data), indent=2, ensure_ascii=False) + "\n"
    docs_path = data.get("docs_path", DEFAULT_DOCS_PATH)
    limit = data.get("limit", DEFAULT_RECENT_LIMIT)
    commits = data.get("commits", [])
    lines = [f"# Recent changes under `{docs_path}` (limit {limit})", ""]
    if not commits:
        lines.append("No commits affecting this path were found.")
    for commit in commits:
        lines.append(
            f"- `{commit['commit'][:12]}` {commit['date']} — {commit['subject']}"
        )
        for path in commit["paths"]:
            lines.append(f"  - `{path}`")
    return "\n".join(lines).rstrip() + "\n"


__all__ = [
    "DEFAULT_DOCS_PATH",
    "DEFAULT_RECENT_LIMIT",
    "RecencyError",
    "RecentCommit",
    "collect_recent_changes",
    "recent_changes",
    "render_recent_changes",
]
