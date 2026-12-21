"""Compact views of the current method-documentation state."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .frontmatter import MarkdownDocument
from .lifecycle import CHANGE_TRANSITIONS, EXPERIMENT_TRANSITIONS
from .loader import DocumentationIndex
from .models import (
    ChangeReport,
    Experiment,
    LiteraturePositioning,
    MethodChange,
    MethodMotivation,
    MethodResults,
    MethodUnit,
    ProjectContext,
    VersionEntry,
)


def relative_path(path: Path, repo_root: Path) -> str:
    try:
        return path.resolve().relative_to(repo_root.resolve()).as_posix()
    except ValueError:
        return str(path)


def find_document(
    index: DocumentationIndex,
    record_id: str,
) -> MarkdownDocument | None:
    return index.by_id.get(record_id) or index.by_alias.get(record_id)


def method_view_documents(
    index: DocumentationIndex,
    method_id: str,
) -> list[MarkdownDocument]:
    documents: list[MarkdownDocument] = []
    for document in index.documents:
        metadata = document.metadata
        if (
            (isinstance(metadata, MethodUnit) and metadata.id == method_id)
            or (
                isinstance(
                    metadata,
                    (MethodMotivation, LiteraturePositioning, MethodResults),
                )
                and metadata.method == method_id
            )
        ):
            documents.append(document)
    return documents


def report_for_change(
    index: DocumentationIndex,
    change_id: str,
) -> MarkdownDocument | None:
    for document in index.documents:
        metadata = document.metadata
        if isinstance(metadata, ChangeReport) and metadata.change == change_id:
            return document
    return None


def _method_entries(
    index: DocumentationIndex,
    repo_root: Path,
) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    for document in sorted(index.documents, key=lambda item: item.metadata.id):
        method = document.metadata
        if not isinstance(method, MethodUnit):
            continue
        view_paths = [
            relative_path(item.path, repo_root)
            for item in method_view_documents(index, method.id)
        ]
        entries.append(
            {
                "id": method.id,
                "kind": method.kind,
                "summary": method.summary,
                "current_change": method.current_change,
                "current_version": method.current_version,
                "path": relative_path(document.path, repo_root),
                "current_view_paths": view_paths,
            }
        )
    return entries


def _version_reviews(version: VersionEntry) -> list[dict[str, Any]]:
    return [
        {
            "gate": review.gate,
            "round": review.round,
            "reviewer": review.reviewer,
            "verdict": review.verdict,
            "reviewed_at": review.reviewed_at.isoformat(),
            "note": review.note,
        }
        for review in version.reviews
    ]


def _change_entries(
    index: DocumentationIndex,
    repo_root: Path,
) -> list[dict[str, Any]]:
    reports = {
        document.metadata.change: document
        for document in index.documents
        if isinstance(document.metadata, ChangeReport)
    }
    entries: list[dict[str, Any]] = []
    for document in sorted(index.documents, key=lambda item: item.metadata.id):
        change = document.metadata
        if not isinstance(change, MethodChange):
            continue
        report = reports.get(change.id)
        report_metadata = (
            report.metadata if report is not None and isinstance(report.metadata, ChangeReport)
            else None
        )
        manifest_document = index.version_manifests.get(change.id)
        manifest = manifest_document.manifest if manifest_document is not None else None
        versions = (
            [
                {
                    "id": version.id,
                    "parent": version.parent,
                    "commit": version.commit,
                    "state": version.state,
                    "change_class": version.change_class,
                    "summary": version.summary,
                    "review_count": len(version.reviews),
                    "reviews": _version_reviews(version),
                    "active": version.id == manifest.active_version,
                }
                for version in manifest.versions
            ]
            if manifest is not None
            else []
        )
        structural: list[str] = []
        if change.status == "proposed" and change.pre_approval_review is None:
            structural.append("pre-approval review not yet recorded")
        if change.status == "implemented":
            if report is None:
                structural.append("change report not yet present")
            elif report_metadata is not None and report_metadata.finalization_review is None:
                structural.append("finalization review not yet recorded")
        entries.append(
            {
                "id": change.id,
                "summary": change.summary,
                "status": change.status,
                "methods": list(change.methods),
                "primary_claim": change.primary_claim,
                "primary_decision": change.primary_decision,
                "secondary_claims": list(change.secondary_claims),
                "path": relative_path(document.path, repo_root),
                "report": (
                    relative_path(report.path, repo_root) if report is not None else None
                ),
                "pre_approval_review": change.pre_approval_review is not None,
                "finalization_review": (
                    report_metadata.finalization_review is not None
                    if report_metadata is not None
                    else False
                ),
                "allowed_next": sorted(CHANGE_TRANSITIONS.get(change.status, ())),
                "structural_notes": structural,
                "active_version": manifest.active_version if manifest is not None else None,
                "versions": versions,
                "versions_path": (
                    relative_path(manifest_document.path, repo_root)
                    if manifest_document is not None
                    else None
                ),
            }
        )
    return entries


def _experiment_entries(
    index: DocumentationIndex,
    repo_root: Path,
) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    for document in sorted(index.documents, key=lambda item: item.metadata.id):
        experiment = document.metadata
        if not isinstance(experiment, Experiment):
            continue
        structural: list[str] = []
        if experiment.status == "designing" and experiment.design_review is None:
            structural.append("design review not yet recorded")
        if experiment.status == "implemented" and experiment.code_review is None:
            structural.append("code review not yet recorded")
        if experiment.status == "executed" and experiment.analysis_command is None:
            structural.append("analysis command not yet recorded")
        entries.append(
            {
                "id": experiment.id,
                "summary": experiment.summary,
                "status": experiment.status,
                "change": experiment.change,
                "change_version": experiment.change_version,
                "path": relative_path(document.path, repo_root),
                "design_review": experiment.design_review is not None,
                "code_review": experiment.code_review is not None,
                "run_command": experiment.run_command,
                "analysis_command": experiment.analysis_command,
                "report_manifest": experiment.report_manifest,
                "allowed_next": sorted(EXPERIMENT_TRANSITIONS.get(experiment.status, ())),
                "structural_notes": structural,
            }
        )
    return entries


def _claim_entries(
    index: DocumentationIndex,
    repo_root: Path,
) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    for document in sorted(index.documents, key=lambda item: item.metadata.id):
        motivation = document.metadata
        if not isinstance(motivation, MethodMotivation):
            continue
        for item in motivation.items:
            entries.append(
                {
                    "id": item.id,
                    "method": motivation.method,
                    "status": item.status,
                    "evidence": item.evidence,
                    "path": relative_path(document.path, repo_root),
                }
            )
    return sorted(entries, key=lambda item: item["id"])


def _project_context_entry(
    index: DocumentationIndex,
    repo_root: Path,
) -> dict[str, Any] | None:
    for document in index.documents:
        if isinstance(document.metadata, ProjectContext):
            return {
                "id": document.metadata.id,
                "path": relative_path(document.path, repo_root),
            }
    return None


def _select(
    methods: list[dict[str, Any]],
    changes: list[dict[str, Any]],
    experiments: list[dict[str, Any]],
    claims: list[dict[str, Any]],
    *,
    method_id: str | None,
    change_id: str | None,
    experiment_id: str | None,
) -> tuple[
    list[dict[str, Any]],
    list[dict[str, Any]],
    list[dict[str, Any]],
    list[dict[str, Any]],
]:
    if method_id is not None:
        method = next((item for item in methods if item["id"] == method_id), None)
        if method is None:
            raise ValueError(f"unknown method {method_id!r}")
        change_ids = {
            change["id"]
            for change in changes
            if method_id in change["methods"]
        }
        return (
            [method],
            [change for change in changes if change["id"] in change_ids],
            [experiment for experiment in experiments if experiment["change"] in change_ids],
            [claim for claim in claims if claim["method"] == method_id],
        )
    if change_id is not None:
        change = next((item for item in changes if item["id"] == change_id), None)
        if change is None:
            raise ValueError(f"unknown change {change_id!r}")
        method_ids = set(change["methods"])
        return (
            [method for method in methods if method["id"] in method_ids],
            [change],
            [experiment for experiment in experiments if experiment["change"] == change_id],
            [claim for claim in claims if claim["method"] in method_ids],
        )
    if experiment_id is not None:
        experiment = next(
            (item for item in experiments if item["id"] == experiment_id),
            None,
        )
        if experiment is None:
            raise ValueError(f"unknown experiment {experiment_id!r}")
        change = next(
            (item for item in changes if item["id"] == experiment["change"]),
            None,
        )
        method_ids = set(change["methods"]) if change is not None else set()
        return (
            [method for method in methods if method["id"] in method_ids],
            [change] if change is not None else [],
            [experiment],
            [claim for claim in claims if claim["method"] in method_ids],
        )
    return methods, changes, experiments, claims


def build_context(
    index: DocumentationIndex,
    repo_root: Path,
    *,
    method_id: str | None = None,
    change_id: str | None = None,
    experiment_id: str | None = None,
) -> dict[str, Any]:
    methods = _method_entries(index, repo_root)
    changes = _change_entries(index, repo_root)
    experiments = _experiment_entries(index, repo_root)
    claims = _claim_entries(index, repo_root)
    methods, changes, experiments, claims = _select(
        methods,
        changes,
        experiments,
        claims,
        method_id=method_id,
        change_id=change_id,
        experiment_id=experiment_id,
    )
    wip_warnings = _wip_warnings(changes)
    return {
        "project_context": _project_context_entry(index, repo_root),
        "methods": methods,
        "changes": changes,
        "experiments": experiments,
        "claims": claims,
        "wip_warnings": wip_warnings,
    }


def _wip_warnings(changes: list[dict[str, Any]]) -> list[str]:
    active = {"proposed", "approved", "implemented"}
    by_method: dict[str, list[str]] = {}
    for change in changes:
        if change["status"] not in active:
            continue
        for method_id in change["methods"]:
            by_method.setdefault(method_id, []).append(change["id"])
    return [
        f"method {method_id!r} has {len(ids)} active changes: "
        + ", ".join(f"`{change_id}`" for change_id in ids)
        for method_id, ids in sorted(by_method.items())
        if len(ids) > 1
    ]


def render_context(data: dict[str, Any], *, json_output: bool = False) -> str:
    if json_output:
        return json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    lines = ["# Method documentation context"]
    project = data["project_context"]
    if project is not None:
        lines.append(f"Project context: `{project['id']}` at `{project['path']}`.")
    else:
        lines.append("Project context: not recorded.")
    if data["wip_warnings"]:
        lines.append("\n## WIP warnings")
        lines.extend(f"- {warning}" for warning in data["wip_warnings"])

    lines.append("\n## Methods")
    if not data["methods"]:
        lines.append("No methods in this view.")
    for method in data["methods"]:
        change = method["current_change"] or "provisional"
        lines.append(
            f"- `{method['id']}` ({method['kind']}) — current change: `{change}`; "
            f"version: `{method['current_version'] or 'not recorded'}`; "
            f"record: `{method['path']}`"
        )
        for path in method["current_view_paths"]:
            lines.append(f"  - `{path}`")

    lines.append("\n## Changes")
    if not data["changes"]:
        lines.append("No changes in this view.")
    for change in data["changes"]:
        primary = (
            f"claim `{change['primary_claim']}`"
            if change["primary_claim"] is not None
            else f"decision: {change['primary_decision']}"
        )
        lines.append(
            f"- `{change['id']}` — status `{change['status']}`; "
            f"methods: {', '.join(f'`{method}`' for method in change['methods'])}; "
            f"primary {primary}; record: `{change['path']}`"
        )
        lines.append(
            f"  - pre-approval review: {_present(change['pre_approval_review'])}; "
            f"report: `{change['report'] or 'not present'}`; "
            f"finalization review: {_present(change['finalization_review'])}"
        )
        lines.append(
            "  - allowed next statuses: "
            + (", ".join(f"`{status}`" for status in change["allowed_next"]) or "none")
        )
        lines.append(
            f"  - active version: `{change['active_version'] or 'not versioned'}`; "
            + (
                ", ".join(
                    f"`{version['id']}` ({version['state']})"
                    for version in change["versions"]
                )
                or "no versions recorded"
            )
        )
        for note in change["structural_notes"]:
            lines.append(f"  - {note}")

    lines.append("\n## Experiments")
    if not data["experiments"]:
        lines.append("No experiments in this view.")
    for experiment in data["experiments"]:
        lines.append(
            f"- `{experiment['id']}` — status `{experiment['status']}`; "
            f"change: `{experiment['change']}`; "
            f"version: `{experiment['change_version'] or 'not recorded'}`; "
            f"record: `{experiment['path']}`"
        )
        lines.append(
            f"  - design review: {_present(experiment['design_review'])}; "
            f"code review: {_present(experiment['code_review'])}; "
            f"run command: {_present(experiment['run_command'])}; "
            f"analysis command: {_present(experiment['analysis_command'])}"
        )
        lines.append(
            "  - allowed next statuses: "
            + (", ".join(f"`{status}`" for status in experiment["allowed_next"]) or "none")
        )
        if experiment["report_manifest"] is not None:
            lines.append(f"  - report manifest: `{experiment['report_manifest']}`")
        for note in experiment["structural_notes"]:
            lines.append(f"  - {note}")

    lines.append("\n## Claims")
    if not data["claims"]:
        lines.append("No claims in this view.")
    for claim in data["claims"]:
        lines.append(
            f"- `{claim['id']}` — method `{claim['method']}`; "
            f"status `{claim['status']}`; evidence `{claim['evidence']}`; "
            f"record: `{claim['path']}`"
        )
    return "\n".join(lines).rstrip() + "\n"


def _present(value: object) -> str:
    return "present" if value else "not recorded"
