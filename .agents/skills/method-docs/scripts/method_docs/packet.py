"""Build compact, temporary review packets from method records."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

import yaml

from .context import (
    find_document,
    method_view_documents,
    relative_path,
    report_for_change,
)
from .frontmatter import split_frontmatter
from .loader import DocumentationIndex
from .models import (
    ChangeReport,
    Experiment,
    MethodChange,
    MethodUnit,
    VersionEntry,
    VersionManifest,
)
from .navigation import outline, parse_file, render_tree, section_content

_REVIEWS = {
    "pre-approval": ("Pre-approval review", "pre_approval_review"),
    "design": ("Design review", "design_review"),
    "code": ("Code review", "code_review"),
    "finalization": ("Finalization review", "finalization_review"),
}

_TARGET_SECTIONS = {
    "pre-approval": (
        "Contribution and novelty",
        "Literature rationale",
        "Pre-approval review",
    ),
    "design": ("Design", "Design review"),
    "code": ("Design", "Code review"),
    "finalization": ("Evidence", "Decision", "Finalization review"),
}


@dataclass(frozen=True, kw_only=True, slots=True)
class PacketTarget:
    target: object
    target_document: object
    change_document: object | None
    report_document: object | None
    status: str | None
    gate: str
    version: VersionEntry | None = None
    version_manifest: VersionManifest | None = None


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
        if not isinstance(metadata, MethodChange):
            raise ValueError("pre-approval packets require a method change")
        report = report_for_change(index, metadata.id)
        return PacketTarget(
            target=metadata,
            target_document=document,
            change_document=document,
            report_document=report,
            status=metadata.status,
            gate=gate,
        )
    if gate in {"design", "code"}:
        if not isinstance(metadata, Experiment):
            raise ValueError(f"{gate} packets require an experiment")
        change = find_document(index, metadata.change)
        return PacketTarget(
            target=metadata,
            target_document=document,
            change_document=change,
            report_document=None,
            status=metadata.status,
            gate=gate,
        )
    if gate == "finalization":
        if isinstance(metadata, ChangeReport):
            report = document
            change = find_document(index, metadata.change)
            if change is None:
                raise ValueError(f"unknown change {metadata.change!r}")
            change_status = (
                change.metadata.status
                if isinstance(change.metadata, MethodChange)
                else None
            )
            return PacketTarget(
                target=metadata,
                target_document=document,
                change_document=change,
                report_document=report,
                status=change_status,
                gate=gate,
            )
        if isinstance(metadata, MethodChange):
            report = report_for_change(index, metadata.id)
            if report is None:
                raise ValueError(f"change {metadata.id!r} has no report")
            return PacketTarget(
                target=report.metadata,
                target_document=report,
                change_document=document,
                report_document=report,
                status=metadata.status,
                gate=gate,
            )
        raise ValueError("finalization packets require a change report or method change")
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


def _target_frontmatter(document: object) -> str:
    text = document.path.read_text(encoding="utf-8")
    frontmatter, _ = split_frontmatter(text, path=document.path)
    return yaml.safe_dump(
        frontmatter,
        sort_keys=False,
        allow_unicode=True,
        width=1000,
    ).rstrip()


def _target_sections(
    document: object,
    headings: tuple[str, ...],
    repo_root: Path,
) -> list[str]:
    sections = parse_file(document.path, repo_root=repo_root)
    children = {child["title"]: child for child in outline(sections)["children"]}
    blocks: list[str] = []
    for heading in headings:
        child = children.get(heading)
        if child is None:
            continue
        content = section_content(sections, child["numeric_path"])
        blocks.append(
            f"### {heading}\n\n"
            "````markdown\n"
            + content["content"].rstrip()
            + "\n````"
        )
    return blocks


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
    change = target.change_document
    if change is not None and isinstance(change.metadata, MethodChange):
        methods.update(change.metadata.methods)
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
    if change is not None and change is not target.target_document:
        linked.append(change)
    if target.report_document is not None and target.report_document is not target.target_document:
        linked.append(target.report_document)
    if gate_name == "finalization" and change is not None:
        linked.extend(
            document
            for document in index.documents
            if isinstance(document.metadata, Experiment)
            and document.metadata.change == change.metadata.id
        )
    earlier: list[object] = []
    if change is not None and isinstance(change.metadata, MethodChange):
        earlier = [
            document
            for document in index.documents
            if isinstance(document.metadata, MethodChange)
            and document.metadata.id != change.metadata.id
            and methods.intersection(document.metadata.methods)
        ]
    linked = _unique_documents(linked)
    earlier = _unique_documents(earlier)

    target_path = relative_path(target.target_document.path, repo_root)
    lines = [
        "# Independent review packet",
        "\n".join(
            [
                f"- Gate: `{gate_name}`",
                f"- Target: `{target.target_document.metadata.id}` "
                f"({type(target.target_document.metadata).__name__})",
                f"- Change status: `{target.status or 'not applicable'}`",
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
        f"Path: `{target_path}`",
        "### Target frontmatter",
        "````yaml\n" + _target_frontmatter(target.target_document) + "\n````",
        "### Target section outline",
        "````markdown\n"
        + render_tree(
            parse_file(target.target_document.path, repo_root=repo_root)
        ).rstrip()
        + "\n````",
        "### Gate-relevant sections",
        *(
            _target_sections(
                target.target_document,
                _TARGET_SECTIONS[gate_name],
                repo_root,
            )
            or ["No gate-relevant sections were found; use the outline and commands below."]
        ),
        "### Read more",
        f"Use `method-docs show {target_path} --section <selector> --content` "
        "for another section. The packet is a navigation aid; the committed "
        "version remains the review input.",
    ]

    if target.version is not None:
        version = target.version
        lines.append(
            "\n".join(
                [
                    "## Frozen version",
                    f"- Version: `{version.id}`",
                    f"- Commit: `{version.commit}`",
                    f"- State: `{version.state}`",
                    f"- Change class: `{version.change_class}`",
                    f"- Summary: {version.summary}",
                    "- Evidence: "
                    + (
                        ", ".join(f"`{item}`" for item in version.evidence)
                        or "none recorded"
                    ),
                    f"- Advisory checks: {len(version.advisory_checks)} recorded "
                    "(not gates)",
                    f"- Independent reviews: {len(version.reviews)} recorded",
                ]
            )
        )
        if version.advisory_checks:
            lines.append(
                "\n".join(
                    f"- Peer `{check.reviewer}` at "
                    f"{check.checked_at.isoformat()}: {check.summary}"
                    for check in version.advisory_checks
                )
            )
        if version.reviews:
            lines.append(
                "\n".join(
                    f"- Independent `{review.gate}` round {review.round}: "
                    f"{review.reviewer} -> {review.verdict} "
                    f"({review.reviewed_at.isoformat()})"
                    for review in version.reviews
                )
            )

    lines.append("## Current method view")
    if not view_documents:
        lines.append("No method view records are linked to this target.")
    for document in view_documents:
        lines.append(
            f"### {type(document.metadata).__name__} `{document.metadata.id}`\n\n"
            f"Path: `{relative_path(document.path, repo_root)}`\n\n"
            "````markdown\n"
            + render_tree(
                parse_file(document.path, repo_root=repo_root)
            ).rstrip()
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
        lines.append("Earlier changes for these methods:")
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
