#!/usr/bin/env python3
"""Generate the record field catalogue and JSON Schema from the typed models."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any, get_args

from pydantic import TypeAdapter

from method_docs.models import (
    ClaimKind,
    ClaimStatus,
    DocumentHeader,
    DocumentMetadata,
    EvidenceOutcome,
    ExperimentStatus,
    MethodKind,
    ReviewVerdict,
    RevisionStatus,
)

DEFAULT_REPO_ROOT = Path(__file__).resolve().parents[4]
FIELD_REFERENCE = "docs/reference/record-fields.md"
JSON_SCHEMA = "docs/reference/record-schema.json"
STATUS_VALUES = "docs/reference/status-values.md"


def _record_types() -> list[type[Any]]:
    union = get_args(DocumentMetadata)[0]
    return [arg for arg in get_args(union) if isinstance(arg, type)]


def _embedded_names() -> list[str]:
    schema = TypeAdapter(DocumentMetadata).json_schema()
    records = {item.__name__ for item in _record_types()}
    return sorted(name for name in schema.get("$defs", {}) if name not in records)


def _type_text(schema: dict[str, Any]) -> str:
    if "$ref" in schema:
        return schema["$ref"].rsplit("/", 1)[-1]
    if "const" in schema:
        return f"literal `{schema['const']}`"
    if "enum" in schema:
        return "enum"
    if "anyOf" in schema:
        return " \\| ".join(_type_text(item) for item in schema["anyOf"])
    if schema.get("type") == "array":
        items = schema.get("items", {})
        return f"{_type_text(items)}[]"
    if schema.get("type") == "string" and schema.get("format") == "date-time":
        return "datetime"
    return schema.get("type", "object")


def _notes(schema: dict[str, Any]) -> str:
    notes: list[str] = []
    if "enum" in schema:
        notes.append("Enum: " + ", ".join(f"`{value}`" for value in schema["enum"]))
    if "const" in schema:
        notes.append(f"Literal: `{schema['const']}`")
    if "pattern" in schema:
        notes.append(f"Pattern: `{schema['pattern']}`")
    if "default" in schema:
        notes.append("Default: `" + json.dumps(schema["default"]) + "`")
    if "format" in schema and schema.get("type") == "string":
        notes.append(f"Format: `{schema['format']}`")
    if "description" in schema:
        notes.append(schema["description"])
    if "anyOf" in schema:
        for item in schema["anyOf"]:
            if item.get("type") != "null":
                notes.extend(part for part in _notes(item).split("; ") if part)
    return "; ".join(dict.fromkeys(part for part in notes if part))


def _field_table(
    schema: dict[str, Any],
    *,
    exclude: set[str] = frozenset(),
) -> str:
    required = set(schema.get("required", []))
    rows: list[str] = []
    for name, field in schema.get("properties", {}).items():
        if name in exclude:
            continue
        requirement = "yes" if name in required else "no"
        rows.append(
            f"| `{name}` | {_type_text(field)} | {requirement} | {_notes(field)} |"
        )
    if not rows:
        return "_No additional fields._"
    return "\n".join(
        [
            "| Field | Type | Required | Notes |",
            "| --- | --- | --- | --- |",
            *rows,
        ]
    )


def _section(name: str, schema: dict[str, Any], *, exclude: set[str] = frozenset()) -> str:
    parts = [f"### {name}"]
    description = schema.get("description")
    if description:
        parts.append(description.strip())
    parts.append(_field_table(schema, exclude=exclude))
    return "\n\n".join(parts)


def _render_markdown() -> str:
    common_schema = TypeAdapter(DocumentHeader).json_schema()
    common_fields = set(common_schema["properties"])
    record_names = _record_types()
    embedded_names = _embedded_names()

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
        _field_table(common_schema),
        "## Record types",
    ]

    record_schemas = {cls.__name__: TypeAdapter(cls).json_schema() for cls in record_names}
    for cls in record_names:
        parts.append(_section(cls.__name__, record_schemas[cls.__name__], exclude=common_fields))

    parts.append("## Embedded object types")
    union_schema = TypeAdapter(DocumentMetadata).json_schema()
    for name in embedded_names:
        parts.append(_section(name, union_schema["$defs"][name]))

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
        ("RevisionStatus", RevisionStatus, "MethodRevision.status and revision status events"),
        ("ReviewVerdict", ReviewVerdict, "ReviewSummary.verdict"),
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
