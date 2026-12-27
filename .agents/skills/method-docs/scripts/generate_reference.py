#!/usr/bin/env python3
"""Generate the record field catalogue and JSON Schema from the typed models."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import get_args

from pydantic import TypeAdapter

from method_docs.models import (
    AdvisoryCheck,
    ChangeClass,
    ChangeStatus,
    ClaimKind,
    ClaimStatus,
    DocumentHeader,
    DocumentMetadata,
    EvidenceOutcome,
    ExperimentStatus,
    MethodKind,
    ReviewGate,
    ReviewVerdict,
    VersionEntry,
    VersionManifest,
    VersionReview,
    VersionState,
)
from method_docs.schema import embedded_names, field_table, record_types, section

DEFAULT_REPO_ROOT = Path(__file__).resolve().parents[4]
FIELD_REFERENCE = "docs/reference/record-fields.md"
JSON_SCHEMA = "docs/reference/record-schema.json"
STATUS_VALUES = "docs/reference/status-values.md"


def _render_markdown() -> str:
    common_schema = TypeAdapter(DocumentHeader).json_schema()
    common_fields = set(common_schema["properties"])
    record_names = record_types()
    embedded = embedded_names()

    parts = [
        "# Record field reference",
        "\n".join(
            [
                "> Generated from the Pydantic record models by `generate_reference.py`.",
                "> Do not edit by hand. From the repository root, regenerate with:",
                ">",
                "> `python .agents/skills/method-docs/scripts/generate_reference.py`",
                ">",
                "> Check with `--check`.",
            ]
        ),
        "This page lists the field shapes of the record types and their embedded "
        "objects. For the conceptual model and relationships, see "
        "[records.md](records.md). The generated JSON Schema is "
        "[record-schema.json](record-schema.json). The tables reflect Pydantic "
        "types, defaults, and field constraints; cross-field rules such as status "
        "history ordering, required review sections, lifecycle transitions, and "
        "referential checks are additional validation in the method-docs loader. See the "
        "[validation reference](../../.agents/skills/method-docs/references/validation.md).",
        "## Shared document header",
        "Every Markdown-backed record also has these fields. The individual record "
        "tables below list only the additional fields.",
        field_table(common_schema),
        "## Record types",
        "The record types below define the validated frontmatter of each workflow document.",
    ]

    record_schemas = {cls.__name__: TypeAdapter(cls).json_schema() for cls in record_names}
    for cls in record_names:
        parts.append(section(cls.__name__, record_schemas[cls.__name__], exclude=common_fields))

    parts.append("## Version sidecar types")
    parts.append(
        "The version sidecar types define the entries in a change's versions.yaml manifest."
    )
    for cls in (VersionManifest, VersionEntry, VersionReview, AdvisoryCheck):
        parts.append(section(cls.__name__, TypeAdapter(cls).json_schema()))

    parts.append("## Embedded object types")
    parts.append("The embedded types define nested field shapes used inside the records above.")
    union_schema = TypeAdapter(DocumentMetadata).json_schema()
    for name in embedded:
        parts.append(section(name, union_schema["$defs"][name]))

    return "\n\n".join(parts).rstrip() + "\n"


def _render_schema() -> str:
    schema = TypeAdapter(DocumentMetadata).json_schema()
    document = {"$schema": "https://json-schema.org/draft/2020-12/schema", **schema}
    return json.dumps(document, indent=2, ensure_ascii=False) + "\n"


def _render_status_values() -> str:
    rows = [
        ("MethodKind", MethodKind, "MethodUnit.kind"),
        ("ClaimKind", ClaimKind, "ClaimItem.kind"),
        ("ClaimStatus", ClaimStatus, "ClaimItem.status and claim status events"),
        ("EvidenceOutcome", EvidenceOutcome, "ClaimItem.evidence and claim status events"),
        ("ExperimentStatus", ExperimentStatus, "Experiment.status and experiment status events"),
        ("ChangeStatus", ChangeStatus, "MethodChange.status and change status events"),
        ("ReviewVerdict", ReviewVerdict, "ReviewSummary.verdict"),
        ("ChangeClass", ChangeClass, "VersionEntry.change_class"),
        ("VersionState", VersionState, "VersionEntry.state"),
        ("ReviewGate", ReviewGate, "VersionReview.gate"),
    ]
    table = [
        "| Type | Values | Used by |",
        "| --- | --- | --- |",
    ]
    for name, alias, used_by in rows:
        values = ", ".join(f"`{value}`" for value in get_args(alias))
        table.append(f"| `{name}` | {values} | {used_by} |")
    return "\n\n".join(
        [
            "# Status values",
            "\n".join(
                [
                    "> Generated from the Pydantic literal types by `generate_reference.py`.",
                    "> Do not edit by hand. Regenerate with the script and `--check`.",
                ]
            ),
            "The allowed lifecycle transitions are hand-written in "
            "[glossary.md](glossary.md). The values here are the model values.",
            "\n".join(table),
        ]
    ).rstrip() + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=DEFAULT_REPO_ROOT,
        help="Repository root that contains docs/reference/.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Fail when the checked-in generated files differ.",
    )
    args = parser.parse_args(argv)
    root = args.repo_root.resolve()
    outputs = {
        root / FIELD_REFERENCE: _render_markdown(),
        root / JSON_SCHEMA: _render_schema(),
        root / STATUS_VALUES: _render_status_values(),
    }

    stale: list[Path] = []
    for path, content in outputs.items():
        current = path.read_text() if path.exists() else None
        if current != content:
            stale.append(path)
            if not args.check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content)

    if args.check:
        if stale:
            for path in stale:
                print(f"stale: {path}")
            return 1
        print("generated reference is current")
        return 0

    for path in outputs:
        state = "updated" if path in stale else "unchanged"
        print(f"{state}: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
