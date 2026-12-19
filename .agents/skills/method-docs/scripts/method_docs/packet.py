"""Build compact, temporary review packets from method records."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from .context import (
    find_document,
    method_view_documents,
    relative_path,
    report_for_revision,
)
from .loader import DocumentationIndex
from .models import (
    Experiment,
    MethodRevision,
    MethodUnit,
    RevisionReport,
)

_REVIEWS = {
    "pre-approval": ("Pre-approval review", "pre_approval_review"),
    "design": ("Design review", "design_review"),
    "code": ("Code review", "code_review"),
    "finalization": ("Finalization review", "finalization_review"),
}


@dataclass(frozen=True, kw_only=True, slots=True)
class PacketTarget:
    target: object
    target_document: object
    revision_document: object | None
    report_document: object | None
    status: str | None
    gate: str


def resolve_packet_target(
    index: DocumentationIndex,
    record_id: str,
    gate: str,
) -> PacketTarget:
    document = find_document(index, record_id)
    if document is None:
        raise ValueError(f"unknown record {record_id!r}")
    metadata = document.metadata
    if gate == "pre-approval":
        if not isinstance(metadata, MethodRevision):
            raise ValueError("pre-approval packets require a method revision")
        report = report_for_revision(index, metadata.id)
        return PacketTarget(
            target=metadata,
            target_document=document,
            revision_document=document,
            report_document=report,
            status=metadata.status,
            gate=gate,
        )
    if gate in {"design", "code"}:
        if not isinstance(metadata, Experiment):
            raise ValueError(f"{gate} packets require an experiment")
        revision = find_document(index, metadata.revision)
        return PacketTarget(
            target=metadata,
            target_document=document,
            revision_document=revision,
            report_document=None,
            status=metadata.status,
            gate=gate,
        )
    if gate == "finalization":
        if isinstance(metadata, RevisionReport):
            report = document
            revision = find_document(index, metadata.revision)
            if revision is None:
                raise ValueError(f"unknown revision {metadata.revision!r}")
            revision_status = (
                revision.metadata.status
                if isinstance(revision.metadata, MethodRevision)
                else None
            )
            return PacketTarget(
                target=metadata,
                target_document=document,
                revision_document=revision,
                report_document=report,
                status=revision_status,
                gate=gate,
            )
        if isinstance(metadata, MethodRevision):
            report = report_for_revision(index, metadata.id)
            if report is None:
                raise ValueError(f"revision {metadata.id!r} has no report")
            return PacketTarget(
                target=report.metadata,
                target_document=report,
                revision_document=document,
                report_document=report,
                status=metadata.status,
                gate=gate,
            )
        raise ValueError("finalization packets require a revision report or method revision")
    raise ValueError(f"unknown review gate {gate!r}")


def _target_id(target: PacketTarget) -> str:
    return target.target_document.metadata.id


def _link(document: object, repo_root: Path) -> str:
    metadata = document.metadata
    status = getattr(metadata, "status", "n/a")
    return (
        f"- `{metadata.id}` ({type(metadata).__name__}, status `{status}`) — "
        f"`{relative_path(document.path, repo_root)}`"
    )


def _unique_documents(documents: list[object]) -> list[object]:
    seen: set[str] = set()
    result: list[object] = []
    for document in documents:
        record_id = document.metadata.id
        if record_id in seen:
            continue
        seen.add(record_id)
        result.append(document)
    return result


def _code_reference_lines(documents: list[object]) -> list[str]:
    lines: list[str] = []
    for document in documents:
        metadata = document.metadata
        if not isinstance(metadata, MethodUnit):
            continue
        for reference in metadata.implementation:
            symbols = ", ".join(reference.symbols) if reference.symbols else "whole file"
            lines.append(f"- `{reference.path}` ({symbols})")
    return lines


def build_packet(
    index: DocumentationIndex,
    repo_root: Path,
    target: PacketTarget,
    *,
    request: str | None = None,
    include_linked: bool = False,
    diff_file: Path | None = None,
) -> str:
    gate_name = target.gate
    review_title, review_key = _REVIEWS[gate_name]

    methods: set[str] = set()
    revision = target.revision_document
    if revision is not None and isinstance(revision.metadata, MethodRevision):
        methods.update(revision.metadata.methods)
    target_metadata = target.target_document.metadata
    if isinstance(target_metadata, Experiment):
        methods.update(target_metadata.methods)

    view_documents = _unique_documents(
        [
            document
            for method_id in sorted(methods)
            for document in method_view_documents(index, method_id)
        ]
    )
    linked: list[object] = []
    if revision is not None and revision is not target.target_document:
        linked.append(revision)
    if target.report_document is not None and target.report_document is not target.target_document:
        linked.append(target.report_document)
    if gate_name == "finalization" and revision is not None:
        linked.extend(
            document
            for document in index.documents
            if isinstance(document.metadata, Experiment)
            and document.metadata.revision == revision.metadata.id
        )
    earlier: list[object] = []
    if revision is not None and isinstance(revision.metadata, MethodRevision):
        earlier = [
            document
            for document in index.documents
            if isinstance(document.metadata, MethodRevision)
            and document.metadata.id != revision.metadata.id
            and methods.intersection(document.metadata.methods)
        ]
    linked = _unique_documents(linked)
    earlier = _unique_documents(earlier)

    lines = [
        "# Independent review packet",
        "\n".join(
            [
                f"- Gate: `{gate_name}`",
                f"- Target: `{target.target_document.metadata.id}` "
                f"({type(target.target_document.metadata).__name__})",
                f"- Revision status: `{target.status or 'not applicable'}`",
                f"- Target path: `{relative_path(target.target_document.path, repo_root)}`",
                f"- Generated: {datetime.now(UTC).isoformat(timespec='seconds')}",
            ]
        ),
        "This packet is for an independent reviewer. The reviewer did not write the "
        "work, must not edit files, and must return findings and the structured "
        f"`{review_key}` summary. The user remains the approver.",
        "## User request and scope",
        request.strip()
        if request and request.strip()
        else "No user request or scope was supplied with this packet.",
        "## Target record",
        f"Path: `{relative_path(target.target_document.path, repo_root)}`",
        "````markdown\n"
        + target.target_document.path.read_text(encoding="utf-8").rstrip()
        + "\n````",
    ]

    lines.append("## Current method view")
    if not view_documents:
        lines.append("No method view records are linked to this target.")
    for document in view_documents:
        lines.append(
            f"### {type(document.metadata).__name__} `{document.metadata.id}`\n\n"
            f"Path: `{relative_path(document.path, repo_root)}`\n\n"
            "````markdown\n"
            + document.path.read_text(encoding="utf-8").rstrip()
            + "\n````"
        )

    code_lines = _code_reference_lines(view_documents)
    lines.append("## Code references")
    lines.extend(code_lines or ["- No implementation references are recorded."])

    lines.append("## Linked records")
    if not linked and not earlier:
        lines.append("No additional linked records.")
    if linked:
        lines.extend(_link(document, repo_root) for document in linked)
    if earlier:
        lines.append("Earlier revisions for these methods:")
        lines.extend(_link(document, repo_root) for document in earlier)
    if include_linked:
        for document in linked + earlier:
            lines.append(
                f"### {type(document.metadata).__name__} `{document.metadata.id}`\n\n"
                f"Path: `{relative_path(document.path, repo_root)}`\n\n"
                "````markdown\n"
                + document.path.read_text(encoding="utf-8").rstrip()
                + "\n````"
            )

    if diff_file is not None:
        lines.append("## Code diff")
        lines.append(
            "````diff\n"
            + Path(diff_file).read_text(encoding="utf-8").rstrip()
            + "\n````"
        )

    lines.append("## Required output")
    lines.append(
        f"Return the `{review_title}` section and the `{review_key}` summary. "
        "Leave the reviewer, verdict, and reviewed-at values explicit. Do not edit "
        "the record and do not make the user's approval decision."
    )
    return "\n\n".join(lines).rstrip() + "\n"


def packet_prompt(packet_path: Path, gate: str) -> str:
    return (
        "Review the attached packet as an independent reviewer. Load the "
        "method-review skill. Do not edit records. Return the required review "
        f"section and structured summary.\nPacket: {packet_path}\nGate: {gate}"
    )
