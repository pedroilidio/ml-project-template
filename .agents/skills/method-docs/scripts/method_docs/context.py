"""Compact views of the current method-documentation state."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .frontmatter import MarkdownDocument
from .lifecycle import EXPERIMENT_TRANSITIONS, REVISION_TRANSITIONS
from .loader import DocumentationIndex
from .models import (
    Experiment,
    LiteraturePositioning,
    MethodMotivation,
    MethodResults,
    MethodRevision,
    MethodUnit,
    ProjectContext,
    RevisionReport,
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


def report_for_revision(
    index: DocumentationIndex,
    revision_id: str,
) -> MarkdownDocument | None:
    for document in index.documents:
        metadata = document.metadata
        if isinstance(metadata, RevisionReport) and metadata.revision == revision_id:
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
                "current_revision": method.current_revision,
                "path": relative_path(document.path, repo_root),
                "current_view_paths": view_paths,
            }
        )
    return entries


def _revision_entries(
    index: DocumentationIndex,
    repo_root: Path,
) -> list[dict[str, Any]]:
    reports = {
        document.metadata.revision: document
        for document in index.documents
        if isinstance(document.metadata, RevisionReport)
    }
    entries: list[dict[str, Any]] = []
    for document in sorted(index.documents, key=lambda item: item.metadata.id):
        revision = document.metadata
        if not isinstance(revision, MethodRevision):
            continue
        report = reports.get(revision.id)
        report_metadata = (
            report.metadata if report is not None and isinstance(report.metadata, RevisionReport)
            else None
        )
        structural: list[str] = []
        if revision.status == "proposed" and revision.pre_approval_review is None:
            structural.append("pre-approval review not yet recorded")
        if revision.status == "implemented":
            if report is None:
                structural.append("revision report not yet present")
            elif report_metadata is not None and report_metadata.finalization_review is None:
                structural.append("finalization review not yet recorded")
        entries.append(
            {
                "id": revision.id,
                "status": revision.status,
                "methods": list(revision.methods),
                "path": relative_path(document.path, repo_root),
                "report": (
                    relative_path(report.path, repo_root) if report is not None else None
                ),
                "pre_approval_review": revision.pre_approval_review is not None,
                "finalization_review": (
                    report_metadata.finalization_review is not None
                    if report_metadata is not None
                    else False
                ),
                "allowed_next": sorted(REVISION_TRANSITIONS.get(revision.status, ())),
                "structural_notes": structural,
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
                "status": experiment.status,
                "revision": experiment.revision,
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
    revisions: list[dict[str, Any]],
    experiments: list[dict[str, Any]],
    claims: list[dict[str, Any]],
    *,
    method_id: str | None,
    revision_id: str | None,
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
        revision_ids = {
            revision["id"]
            for revision in revisions
            if method_id in revision["methods"]
        }
        return (
            [method],
            [revision for revision in revisions if revision["id"] in revision_ids],
            [experiment for experiment in experiments if experiment["revision"] in revision_ids],
            [claim for claim in claims if claim["method"] == method_id],
        )
    if revision_id is not None:
        revision = next((item for item in revisions if item["id"] == revision_id), None)
        if revision is None:
            raise ValueError(f"unknown revision {revision_id!r}")
        method_ids = set(revision["methods"])
        return (
            [method for method in methods if method["id"] in method_ids],
            [revision],
            [experiment for experiment in experiments if experiment["revision"] == revision_id],
            [claim for claim in claims if claim["method"] in method_ids],
        )
    if experiment_id is not None:
        experiment = next(
            (item for item in experiments if item["id"] == experiment_id),
            None,
        )
        if experiment is None:
            raise ValueError(f"unknown experiment {experiment_id!r}")
        revision = next(
            (item for item in revisions if item["id"] == experiment["revision"]),
            None,
        )
        method_ids = set(revision["methods"]) if revision is not None else set()
        return (
            [method for method in methods if method["id"] in method_ids],
            [revision] if revision is not None else [],
            [experiment],
            [claim for claim in claims if claim["method"] in method_ids],
        )
    return methods, revisions, experiments, claims


def build_context(
    index: DocumentationIndex,
    repo_root: Path,
    *,
    method_id: str | None = None,
    revision_id: str | None = None,
    experiment_id: str | None = None,
) -> dict[str, Any]:
    methods = _method_entries(index, repo_root)
    revisions = _revision_entries(index, repo_root)
    experiments = _experiment_entries(index, repo_root)
    claims = _claim_entries(index, repo_root)
    methods, revisions, experiments, claims = _select(
        methods,
        revisions,
        experiments,
        claims,
        method_id=method_id,
        revision_id=revision_id,
        experiment_id=experiment_id,
    )
    return {
        "project_context": _project_context_entry(index, repo_root),
        "methods": methods,
        "revisions": revisions,
        "experiments": experiments,
        "claims": claims,
    }


def render_context(data: dict[str, Any], *, json_output: bool = False) -> str:
    if json_output:
        return json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    lines = ["# Method documentation context"]
    project = data["project_context"]
    if project is not None:
        lines.append(f"Project context: `{project['id']}` at `{project['path']}`.")
    else:
        lines.append("Project context: not recorded.")

    lines.append("\n## Methods")
    if not data["methods"]:
        lines.append("No methods in this view.")
    for method in data["methods"]:
        revision = method["current_revision"] or "provisional"
        lines.append(
            f"- `{method['id']}` ({method['kind']}) — current revision: `{revision}`; "
            f"record: `{method['path']}`"
        )
        for path in method["current_view_paths"]:
            lines.append(f"  - `{path}`")

    lines.append("\n## Revisions")
    if not data["revisions"]:
        lines.append("No revisions in this view.")
    for revision in data["revisions"]:
        lines.append(
            f"- `{revision['id']}` — status `{revision['status']}`; "
            f"methods: {', '.join(f'`{method}`' for method in revision['methods'])}; "
            f"record: `{revision['path']}`"
        )
        lines.append(
            f"  - pre-approval review: {_present(revision['pre_approval_review'])}; "
            f"report: `{revision['report'] or 'not present'}`; "
            f"finalization review: {_present(revision['finalization_review'])}"
        )
        lines.append(
            "  - allowed next statuses: "
            + (", ".join(f"`{status}`" for status in revision["allowed_next"]) or "none")
        )
        for note in revision["structural_notes"]:
            lines.append(f"  - {note}")

    lines.append("\n## Experiments")
    if not data["experiments"]:
        lines.append("No experiments in this view.")
    for experiment in data["experiments"]:
        lines.append(
            f"- `{experiment['id']}` — status `{experiment['status']}`; "
            f"revision: `{experiment['revision']}`; record: `{experiment['path']}`"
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
