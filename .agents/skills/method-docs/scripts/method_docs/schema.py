"""Read-only schema views over the typed method records."""

from __future__ import annotations

import json
import re
from typing import Any, get_args

from pydantic import TypeAdapter

from .models import (
    AdvisoryCheck,
    ChangeReport,
    ChangeStatusEvent,
    ClaimItem,
    ClaimStatusEvent,
    CodeReference,
    DocumentHeader,
    DocumentMetadata,
    Experiment,
    ExperimentBrief,
    ExperimentStatusEvent,
    LiteraturePositioning,
    MethodChange,
    MethodMotivation,
    MethodNote,
    MethodResults,
    MethodUnit,
    ProjectContext,
    ReviewSummary,
    VersionEntry,
    VersionManifest,
    VersionReview,
)

_PUBLIC_TYPES = (
    AdvisoryCheck,
    DocumentHeader,
    ProjectContext,
    MethodUnit,
    MethodNote,
    MethodMotivation,
    LiteraturePositioning,
    MethodResults,
    MethodChange,
    ChangeReport,
    Experiment,
    ExperimentBrief,
    ClaimItem,
    ReviewSummary,
    CodeReference,
    ClaimStatusEvent,
    ExperimentStatusEvent,
    ChangeStatusEvent,
    VersionEntry,
    VersionManifest,
    VersionReview,
)


def record_types() -> list[type[Any]]:
    union = get_args(DocumentMetadata)[0]
    return [arg for arg in get_args(union) if isinstance(arg, type)]


def embedded_names() -> list[str]:
    schema = TypeAdapter(DocumentMetadata).json_schema()
    records = {item.__name__ for item in record_types()}
    return sorted(name for name in schema.get("$defs", {}) if name not in records)


def _snake_case(name: str) -> str:
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


def type_text(schema: dict[str, Any]) -> str:
    if "$ref" in schema:
        return schema["$ref"].rsplit("/", 1)[-1]
    if "const" in schema:
        return f"literal `{schema['const']}`"
    if "enum" in schema:
        return "enum"
    if "anyOf" in schema:
        return " \\| ".join(type_text(item) for item in schema["anyOf"])
    if schema.get("type") == "array":
        items = schema.get("items", {})
        return f"{type_text(items)}[]"
    if schema.get("type") == "string" and schema.get("format") == "date-time":
        return "datetime"
    return schema.get("type", "object")


def notes(schema: dict[str, Any]) -> str:
    result: list[str] = []
    if "enum" in schema:
        result.append("Enum: " + ", ".join(f"`{value}`" for value in schema["enum"]))
    if "const" in schema:
        result.append(f"Literal: `{schema['const']}`")
    if "pattern" in schema:
        result.append(f"Pattern: `{schema['pattern']}`")
    if "default" in schema:
        result.append("Default: `" + json.dumps(schema["default"]) + "`")
    if "format" in schema and schema.get("type") == "string":
        result.append(f"Format: `{schema['format']}`")
    if "description" in schema:
        result.append(schema["description"])
    if "anyOf" in schema:
        for item in schema["anyOf"]:
            if item.get("type") != "null":
                result.extend(part for part in notes(item).split("; ") if part)
    return "; ".join(dict.fromkeys(part for part in result if part))


def field_table(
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
            f"| `{name}` | {type_text(field)} | {requirement} | {notes(field)} |"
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


def section(
    name: str,
    schema: dict[str, Any],
    *,
    exclude: set[str] = frozenset(),
) -> str:
    parts = [f"### {name}"]
    description = schema.get("description")
    if description:
        parts.append(description.strip())
    else:
        parts.append(f"This table lists the fields of `{name}`.")
    parts.append(field_table(schema, exclude=exclude))
    return "\n\n".join(parts)


def _available() -> dict[str, tuple[str, type[Any]]]:
    available: dict[str, tuple[str, type[Any]]] = {}
    for cls in _PUBLIC_TYPES:
        available[cls.__name__] = (cls.__name__, cls)
        available[_snake_case(cls.__name__)] = (cls.__name__, cls)
    for cls in record_types():
        schema = TypeAdapter(cls).json_schema()
        discriminator = schema.get("properties", {}).get("type", {}).get("const")
        if isinstance(discriminator, str):
            available[discriminator] = (cls.__name__, cls)
    return available


def resolve_type(name: str) -> tuple[str, dict[str, Any]]:
    available = _available()
    key = name.strip().lower()
    match = available.get(name) or available.get(key)
    if match is None:
        choices = ", ".join(sorted(available))
        raise ValueError(f"unknown schema type {name!r}; choose one of: {choices}")
    display_name, cls = match
    return display_name, TypeAdapter(cls).json_schema()


def render_schema(name: str) -> str:
    display_name, schema = resolve_type(name)
    parts = [f"# {display_name}"]
    description = schema.get("description")
    if description:
        parts.append(description.strip())
    parts.append(field_table(schema))
    parts.append(
        "Field shapes come from the Pydantic models. Custom cross-field checks, "
        "review-body requirements, and lifecycle transitions are enforced by the "
        "method-docs loader and the workflow skills."
    )
    return "\n\n".join(parts).rstrip() + "\n"


def render_schema_json(name: str) -> str:
    _, schema = resolve_type(name)
    return json.dumps(schema, indent=2, ensure_ascii=False) + "\n"
