"""Read-only workflow records for inspection by UI clients."""

from __future__ import annotations

import json
from collections.abc import Sequence
from pathlib import Path
from typing import Any, cast

from .context import build_context, report_for_change
from .loader import DocumentationIndex
from .models import (
    ChangeReport,
    ChangeStatusEvent,
    Experiment,
    ExperimentStatusEvent,
    MethodChange,
    MethodMotivation,
    MethodUnit,
    ReviewSummary,
)

WORKFLOW_VIEW_VERSION = 3
SOURCE_MAX_BYTES = 512 * 1024


def _review(review: ReviewSummary | None) -> dict[str, str] | None:
    if review is None:
        return None
    return {
        "reviewer": review.reviewer,
        "verdict": review.verdict,
        "reviewed_at": review.reviewed_at.isoformat(),
    }


def _history(
    history: Sequence[ChangeStatusEvent | ExperimentStatusEvent],
) -> list[dict[str, str | None]]:
    return [
        {
            "at": event.at.isoformat(),
            "status": event.status,
            "note": event.note,
        }
        for event in history
    ]


def _method_entries(
    context: dict[str, Any],
    methods: dict[str, MethodUnit],
) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    for entry in context["methods"]:
        method = methods[entry["id"]]
        entries.append(
            {
                **entry,
                "title": method.title,
                "created": method.created.isoformat(),
                "composed_of": list(method.composed_of),
                "implementation": [
                    {"path": reference.path, "symbols": list(reference.symbols)}
                    for reference in method.implementation
                ],
            }
        )
    return entries


def _change_entries(
    context: dict[str, Any],
    index: DocumentationIndex,
    changes: dict[str, MethodChange],
) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    for entry in context["changes"]:
        change = changes[entry["id"]]
        report_document = report_for_change(index, change.id)
        report = (
            cast(ChangeReport, report_document.metadata)
            if report_document is not None
            else None
        )
        manifest = index.version_manifests.get(change.id)
        version_entries = (
            {version.id: version for version in manifest.manifest.versions}
            if manifest is not None
            else {}
        )
        versions = []
        for version in entry["versions"]:
            version_entry = version_entries.get(version["id"])
            versions.append(
                {
                    **version,
                    "evidence": (
                        list(version_entry.evidence)
                        if version_entry is not None
                        else []
                    ),
                    "evidence_waiver": (
                        version_entry.evidence_waiver
                        if version_entry is not None
                        else None
                    ),
                }
            )
        entries.append(
            {
                **entry,
                "versions": versions,
                "report_version": report.version if report is not None else None,
                "title": change.title,
                "created": change.created.isoformat(),
                "status_history": _history(change.status_history),
                "pre_approval_review": _review(change.pre_approval_review),
                "finalization_review": _review(
                    report.finalization_review if report is not None else None
                ),
                "experiment_briefs": [
                    {
                        "id": brief.id,
                        "title": brief.title,
                        "claims": list(brief.claims),
                        "question": brief.question,
                        "expected_evidence": brief.expected_evidence,
                    }
                    for brief in change.experiment_briefs
                ],
                "report": entry["report"],
                "versions_path": entry["versions_path"],
            }
        )
    return entries


def _experiment_entries(
    context: dict[str, Any],
    experiments: dict[str, Experiment],
) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    for entry in context["experiments"]:
        experiment = experiments[entry["id"]]
        entries.append(
            {
                **entry,
                "title": experiment.title,
                "created": experiment.created.isoformat(),
                "status_history": _history(experiment.status_history),
                "design_review": _review(experiment.design_review),
                "code_review": _review(experiment.code_review),
                "claims": list(experiment.claims),
                "methods": list(experiment.methods),
            }
        )
    return entries


def _claim_entries(
    context: dict[str, Any],
    motivations: Sequence[MethodMotivation],
) -> list[dict[str, Any]]:
    statements = {
        (motivation.method, item.id): item.statement
        for motivation in motivations
        for item in motivation.items
    }
    return [
        {
            **entry,
            "statement": statements[(entry["method"], entry["id"])],
        }
        for entry in context["claims"]
    ]


def build_workflow_view(
    index: DocumentationIndex,
    repo_root: Path,
) -> dict[str, Any]:
    """Return the read-only workflow facts used by the DSH inspector.

    The existing context view owns record relationships, allowed transitions,
    and structural notes. This view adds the facts needed to inspect those
    records without duplicating the workflow rules.
    """

    context = build_context(index, repo_root)
    methods = {
        document.metadata.id: cast(MethodUnit, document.metadata)
        for document in index.documents
        if isinstance(document.metadata, MethodUnit)
    }
    changes = {
        document.metadata.id: cast(MethodChange, document.metadata)
        for document in index.documents
        if isinstance(document.metadata, MethodChange)
    }
    experiments = {
        document.metadata.id: cast(Experiment, document.metadata)
        for document in index.documents
        if isinstance(document.metadata, Experiment)
    }
    motivations = [
        cast(MethodMotivation, document.metadata)
        for document in index.documents
        if isinstance(document.metadata, MethodMotivation)
    ]
    view = {
        "schema_version": WORKFLOW_VIEW_VERSION,
        "project_context": context["project_context"],
        "wip_warnings": context["wip_warnings"],
        "methods": _method_entries(context, methods),
        "changes": _change_entries(context, index, changes),
        "experiments": _experiment_entries(context, experiments),
        "claims": _claim_entries(context, motivations),
    }
    view["source_paths"] = sorted(workflow_source_paths(view))
    return view


def workflow_source_paths(view: dict[str, Any]) -> set[str]:
    """Return the repository-relative files a workflow view may expose."""

    paths: set[str] = set()
    project = view["project_context"]
    if project is not None:
        paths.add(project["path"])
    for method in view["methods"]:
        paths.add(method["path"])
        paths.update(method["current_view_paths"])
        paths.update(reference["path"] for reference in method["implementation"])
    for change in view["changes"]:
        paths.add(change["path"])
        if change["report"] is not None:
            paths.add(change["report"])
        if change["versions_path"] is not None:
            paths.add(change["versions_path"])
    for experiment in view["experiments"]:
        paths.add(experiment["path"])
        if experiment["report_manifest"] is not None:
            paths.add(experiment["report_manifest"])
    paths.update(claim["path"] for claim in view["claims"])
    return paths


def read_workflow_source(
    view: dict[str, Any],
    repo_root: Path,
    requested_path: str,
) -> dict[str, str]:
    """Read one text file referenced by a validated workflow view."""

    if not requested_path.strip():
        raise ValueError("source path must not be empty")
    if "\\" in requested_path or ".." in requested_path.split("/"):
        raise ValueError(
            f"source path must be a repository-relative forward-slash path: {requested_path!r}"
        )
    if requested_path not in view["source_paths"]:
        raise ValueError(
            f"source path is not referenced by the workflow view: {requested_path!r}"
        )

    root = repo_root.resolve()
    candidate = root.joinpath(*requested_path.split("/")).resolve()
    if not candidate.is_relative_to(root):
        raise ValueError(f"source path leaves the repository: {requested_path!r}")
    if not candidate.is_file():
        raise ValueError(f"source file is not available: {requested_path!r}")
    if candidate.stat().st_size > SOURCE_MAX_BYTES:
        raise ValueError(
            f"source file exceeds the {SOURCE_MAX_BYTES}-byte inspection limit: "
            f"{requested_path!r}"
        )
    try:
        content = candidate.read_text(encoding="utf-8")
    except UnicodeDecodeError as error:
        raise ValueError(
            f"source file is not UTF-8 text: {requested_path!r}"
        ) from error
    except OSError as error:
        raise ValueError(
            f"source file could not be read: {requested_path!r}"
        ) from error
    return {"path": requested_path, "content": content}


def render_workflow_view(
    view: dict[str, Any],
    *,
    json_output: bool = False,
) -> str:
    """Render the read-only workflow view as JSON or compact text."""

    if json_output:
        return json.dumps(view, indent=2, ensure_ascii=False) + "\n"

    changes = view["changes"]
    experiments = view["experiments"]
    lines = [
        "# Method workflow view",
        (
            f"{len(view['methods'])} methods, {len(changes)} changes, "
            f"{len(experiments)} experiments, {len(view['claims'])} claims."
        ),
        "\n## Changes",
    ]
    if not changes:
        lines.append("No changes in this view.")
    for change in changes:
        lines.append(
            f"- `{change['id']}` — {change['title']}; "
            f"status `{change['status']}`; methods: "
            + ", ".join(f"`{method}`" for method in change["methods"])
        )
        if change["active_version"] is not None:
            lines.append(
                f"  - active version: `{change['active_version']}`"
            )
        lines.append(
            "  - experiments: "
            + (
                ", ".join(
                    f"`{item['id']}` ({item['status']})"
                    for item in experiments
                    if item["change"] == change["id"]
                )
                or "none recorded"
            )
        )
        lines.append(f"  - source: `{change['path']}`")
        for note in change["structural_notes"]:
            lines.append(f"  - {note}")

    lines.append("\n## Experiments")
    if not experiments:
        lines.append("No experiments in this view.")
    for experiment in experiments:
        lines.append(
            f"- `{experiment['id']}` — {experiment['title']}; "
            f"status `{experiment['status']}`; change `{experiment['change']}`"
        )
        lines.append(f"  - source: `{experiment['path']}`")
        for note in experiment["structural_notes"]:
            lines.append(f"  - {note}")

    if view["claims"]:
        lines.append("\n## Claims")
        for claim in view["claims"]:
            lines.append(
                f"- `{claim['id']}` — method `{claim['method']}`; "
                f"status `{claim['status']}`; evidence `{claim['evidence']}`"
            )
    return "\n".join(lines).rstrip() + "\n"
