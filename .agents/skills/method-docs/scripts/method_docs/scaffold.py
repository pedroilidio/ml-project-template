"""Create empty method change and experiment shells from the templates."""

from __future__ import annotations

import contextlib
from datetime import datetime
from pathlib import Path

import yaml

from .errors import DocumentationError
from .loader import DocumentationIndex, load_documentation
from .models import MethodChange, MethodMotivation, MethodUnit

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


def create_change(
    index: DocumentationIndex,
    repo_root: Path,
    *,
    change_id: str,
    method_ids: list[str],
    title: str,
    primary_claim: str | None = None,
    primary_decision: str | None = None,
    secondary_claims: list[str] | None = None,
) -> tuple[Path, Path]:
    if not title.strip():
        raise ValueError("change title must not be empty")
    if not method_ids:
        raise ValueError("a change needs at least one method")
    if (primary_claim is None) == (primary_decision is None):
        raise ValueError("provide exactly one of primary_claim or primary_decision")
    if primary_decision is not None and not primary_decision.strip():
        raise ValueError("primary decision must not be empty")
    secondary_claims = secondary_claims or []
    if primary_claim is not None and primary_claim in secondary_claims:
        raise ValueError("primary_claim must not be repeated in secondary_claims")
    for method_id in method_ids:
        method = index.by_id.get(method_id)
        if method is None or not isinstance(method.metadata, MethodUnit):
            raise ValueError(f"unknown method {method_id!r}")
    if change_id in index.by_id or change_id in index.by_alias:
        raise ValueError(f"record id or alias already exists: {change_id!r}")
    report_id = f"change-report-{change_id}"
    if report_id in index.by_id or report_id in index.by_alias:
        raise ValueError(f"report id or alias already exists: {report_id!r}")
    change_path = repo_root / "docs/changes" / change_id / "change.md"
    report_path = change_path.with_name("report.md")
    if change_path.exists() or report_path.exists():
        raise ValueError(f"change files already exist under {change_path.parent}")
    claim_methods = _claim_methods(index)
    for claim_id in ([primary_claim] if primary_claim else []) + secondary_claims:
        method_id = claim_methods.get(claim_id)
        if method_id is None:
            raise ValueError(f"unknown claim {claim_id!r}")
        if method_id not in method_ids:
            raise ValueError(
                f"claim {claim_id!r} belongs to method {method_id!r} outside this change"
            )
    now = _now()
    change_text = _render(
        {
            "id": change_id,
            "type": "method_change",
            "title": title.strip(),
            "summary": title.strip()[:200],
            "created": now,
            "aliases": [change_id],
            "methods": method_ids,
            "primary_claim": primary_claim,
            "primary_decision": primary_decision,
            "secondary_claims": secondary_claims,
            "status": "proposed",
            "status_history": [{"at": now, "status": "proposed"}],
            "experiment_briefs": [],
        },
        _template_body("method-change.md"),
    )
    report_text = _render(
        {
            "id": report_id,
            "type": "change_report",
            "title": f"{title.strip()} report",
            "summary": f"{title.strip()} report"[:200],
            "created": now,
            "aliases": [report_id],
            "change": change_id,
        },
        _template_body("change-report.md"),
    )
    change_path.parent.mkdir(parents=True, exist_ok=True)
    change_path.write_text(change_text, encoding="utf-8")
    report_path.write_text(report_text, encoding="utf-8")
    _validate_after(repo_root, [change_path, report_path])
    return change_path, report_path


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
    change_version: str | None = None,
) -> Path:
    matches: list[tuple[object, object]] = []
    for document in index.documents:
        metadata = document.metadata
        if not isinstance(metadata, MethodChange):
            continue
        for brief in metadata.experiment_briefs:
            if brief.id == brief_id:
                matches.append((document, brief))
    if not matches:
        raise ValueError(f"unknown experiment brief {brief_id!r}")
    if len(matches) > 1:
        raise ValueError(f"experiment brief id {brief_id!r} appears more than once")
    change_document, brief = matches[0]
    change = change_document.metadata
    if not isinstance(change, MethodChange):
        raise ValueError("experiment brief is not attached to a method change")
    if change.status not in {"implemented", "finalized"}:
        raise ValueError(
            f"change {change.id!r} is {change.status!r}; "
            "method implementation is required before experiment design"
        )
    manifest_document = index.version_manifests.get(change.id)
    if manifest_document is not None:
        version = (
            change_version
            if change_version is not None
            else manifest_document.manifest.active_version
        )
        entry = next(
            (
                item
                for item in manifest_document.manifest.versions
                if item.id == version
            ),
            None,
        )
        if entry is None:
            raise ValueError(
                f"change {change.id!r} has no version {version!r}"
            )
        if entry.state not in {"approved", "implemented", "finalized"}:
            raise ValueError(
                f"version {version!r} of change {change.id!r} is "
                f"{entry.state!r}, not ready for experiment design"
            )
    elif change_version is not None:
        raise ValueError(
            f"change {change.id!r} has no version manifest; do not set change_version"
        )
    else:
        version = None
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
    if not methods <= set(change.methods):
        raise ValueError("brief claims point outside the change's methods")
    now = _now()
    text = _render(
        {
            "id": brief.id,
            "type": "experiment",
            "title": brief.title,
            "summary": brief.title[:200],
            "created": now,
            "aliases": [brief.id],
            "change": change.id,
            "change_version": version,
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
