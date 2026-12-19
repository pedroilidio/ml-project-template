"""Create empty method revision and experiment shells from the templates."""

from __future__ import annotations

import contextlib
from datetime import datetime
from pathlib import Path

import yaml

from .errors import DocumentationError
from .loader import DocumentationIndex, load_documentation
from .models import MethodMotivation, MethodRevision, MethodUnit

_TEMPLATES = Path(__file__).resolve().parents[2] / "assets/templates"


def _now() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def _template_body(name: str) -> str:
    text = (_TEMPLATES / name).read_text(encoding="utf-8")
    lines = text.splitlines(keepends=True)
    closing = next(
        index for index in range(1, len(lines)) if lines[index].strip() == "---"
    )
    return "".join(lines[closing + 1 :]).lstrip("\n")


def _render(frontmatter: dict[str, object], body: str) -> str:
    yaml_text = yaml.safe_dump(
        frontmatter,
        sort_keys=False,
        width=1000,
        allow_unicode=True,
    ).rstrip()
    return f"---\n{yaml_text}\n---\n\n{body}"


def _cleanup(paths: list[Path]) -> None:
    for path in paths:
        path.unlink(missing_ok=True)
    for path in paths:
        with contextlib.suppress(OSError):
            path.parent.rmdir()


def _validate_after(repo_root: Path, created: list[Path]) -> None:
    try:
        load_documentation(repo_root / "docs", repo_root=repo_root)
    except DocumentationError:
        _cleanup(created)
        raise


def create_revision(
    index: DocumentationIndex,
    repo_root: Path,
    *,
    revision_id: str,
    method_ids: list[str],
    title: str,
) -> tuple[Path, Path]:
    if not title.strip():
        raise ValueError("revision title must not be empty")
    if not method_ids:
        raise ValueError("a revision needs at least one method")
    for method_id in method_ids:
        method = index.by_id.get(method_id)
        if method is None or not isinstance(method.metadata, MethodUnit):
            raise ValueError(f"unknown method {method_id!r}")
    if revision_id in index.by_id or revision_id in index.by_alias:
        raise ValueError(f"record id or alias already exists: {revision_id!r}")
    report_id = f"revision-report-{revision_id}"
    if report_id in index.by_id or report_id in index.by_alias:
        raise ValueError(f"report id or alias already exists: {report_id!r}")
    revision_path = repo_root / "docs/revisions" / revision_id / "revision.md"
    report_path = revision_path.with_name("report.md")
    if revision_path.exists() or report_path.exists():
        raise ValueError(f"revision files already exist under {revision_path.parent}")
    now = _now()
    revision_text = _render(
        {
            "id": revision_id,
            "type": "method_revision",
            "title": title.strip(),
            "created": now,
            "aliases": [revision_id],
            "methods": method_ids,
            "status": "proposed",
            "status_history": [{"at": now, "status": "proposed"}],
            "experiment_briefs": [],
        },
        _template_body("method-revision.md"),
    )
    report_text = _render(
        {
            "id": report_id,
            "type": "revision_report",
            "title": f"{title.strip()} report",
            "created": now,
            "aliases": [report_id],
            "revision": revision_id,
        },
        _template_body("revision-report.md"),
    )
    revision_path.parent.mkdir(parents=True, exist_ok=True)
    revision_path.write_text(revision_text, encoding="utf-8")
    report_path.write_text(report_text, encoding="utf-8")
    _validate_after(repo_root, [revision_path, report_path])
    return revision_path, report_path


def _claim_methods(index: DocumentationIndex) -> dict[str, str]:
    result: dict[str, str] = {}
    for document in index.documents:
        metadata = document.metadata
        if isinstance(metadata, MethodMotivation):
            for item in metadata.items:
                result[item.id] = metadata.method
    return result


def create_experiment(
    index: DocumentationIndex,
    repo_root: Path,
    *,
    brief_id: str,
) -> Path:
    matches: list[tuple[object, object]] = []
    for document in index.documents:
        metadata = document.metadata
        if not isinstance(metadata, MethodRevision):
            continue
        for brief in metadata.experiment_briefs:
            if brief.id == brief_id:
                matches.append((document, brief))
    if not matches:
        raise ValueError(f"unknown experiment brief {brief_id!r}")
    if len(matches) > 1:
        raise ValueError(f"experiment brief id {brief_id!r} appears more than once")
    revision_document, brief = matches[0]
    revision = revision_document.metadata
    if not isinstance(revision, MethodRevision):
        raise ValueError("experiment brief is not attached to a method revision")
    if revision.status not in {"implemented", "finalized"}:
        raise ValueError(
            f"revision {revision.id!r} is {revision.status!r}; "
            "method implementation is required before experiment design"
        )
    if brief_id in index.by_id or brief_id in index.by_alias:
        raise ValueError(f"record id or alias already exists: {brief_id!r}")
    path = repo_root / "docs/experiments" / f"{brief_id}.md"
    if path.exists():
        raise ValueError(f"experiment file already exists: {path}")
    owners = _claim_methods(index)
    methods: set[str] = set()
    for claim_id in brief.claims:
        method_id = owners.get(claim_id)
        if method_id is None:
            raise ValueError(f"brief claim {claim_id!r} has no method motivation")
        methods.add(method_id)
    if not methods <= set(revision.methods):
        raise ValueError("brief claims point outside the revision's methods")
    now = _now()
    text = _render(
        {
            "id": brief.id,
            "type": "experiment",
            "title": brief.title,
            "created": now,
            "aliases": [brief.id],
            "revision": revision.id,
            "status": "designing",
            "status_history": [{"at": now, "status": "designing"}],
            "methods": sorted(methods),
            "claims": list(brief.claims),
            "mlflow_runs": [],
        },
        _template_body("experiment.md"),
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    _validate_after(repo_root, [path])
    return path
