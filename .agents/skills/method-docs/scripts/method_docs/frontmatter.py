"""Read typed documentation objects from Markdown files."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import cast

import yaml
from pydantic import TypeAdapter, ValidationError

from .errors import DocumentationError
from .models import DocumentMetadata

_DOCUMENT_ADAPTER = TypeAdapter(DocumentMetadata)


class _UniqueKeyLoader(yaml.SafeLoader):
    """Safe YAML loader that rejects duplicate mapping keys."""


def _construct_mapping(
    loader: _UniqueKeyLoader,
    node: yaml.MappingNode,
    deep: bool = False,
) -> dict[object, object]:
    mapping: dict[object, object] = {}
    for key_node, value_node in node.value:
        key = loader.construct_object(key_node, deep=deep)
        if key in mapping:
            raise yaml.constructor.ConstructorError(
                "while constructing a mapping",
                node.start_mark,
                f"found duplicate key {key!r}",
                key_node.start_mark,
            )
        mapping[key] = loader.construct_object(value_node, deep=deep)
    return mapping


_UniqueKeyLoader.add_constructor(
    yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG,
    _construct_mapping,
)


@dataclass(frozen=True, kw_only=True, slots=True)
class MarkdownDocument:
    """One parsed Markdown file and its typed frontmatter."""

    path: Path
    metadata: DocumentMetadata
    body: str


def has_frontmatter(text: str) -> bool:
    """Return whether the leading line opens a YAML frontmatter block."""

    lines = text.splitlines()
    return bool(lines) and lines[0].strip() == "---"


def split_frontmatter(
    text: str,
    *,
    path: Path,
) -> tuple[dict[str, object], str]:
    """Split a Markdown file into its YAML mapping and body."""

    lines = text.splitlines(keepends=True)
    if not lines or lines[0].strip() != "---":
        raise DocumentationError("missing YAML frontmatter", path=path)
    for index, line in enumerate(lines[1:], start=1):
        if line.strip() == "---":
            yaml_text = "".join(lines[1:index])
            body = "".join(lines[index + 1 :])
            return _load_yaml(yaml_text, path=path), body
    raise DocumentationError("unterminated YAML frontmatter", path=path)


def parse_document(text: str, *, path: Path) -> MarkdownDocument:
    """Parse one Markdown object, raising on invalid frontmatter."""

    frontmatter, body = split_frontmatter(text, path=path)
    document_type = frontmatter.get("type")
    if not isinstance(document_type, str):
        raise DocumentationError("frontmatter must contain a string 'type'", path=path)
    try:
        metadata = _DOCUMENT_ADAPTER.validate_python(frontmatter)
    except ValidationError as error:
        raise DocumentationError(
            _format_validation_error(error),
            path=path,
        ) from error
    return MarkdownDocument(path=path, metadata=metadata, body=body)


def parse_document_file(path: Path) -> MarkdownDocument:
    """Read and parse one Markdown file as UTF-8."""

    return parse_document(path.read_text(encoding="utf-8"), path=path)


def _load_yaml(source: str, *, path: Path) -> dict[str, object]:
    return load_yaml_mapping(source, path=path, label="YAML frontmatter")


def load_yaml_mapping(
    source: str,
    *,
    path: Path,
    label: str = "YAML",
) -> dict[str, object]:
    """Load one YAML mapping without accepting duplicate keys or non-mappings."""

    try:
        loaded = yaml.load(source, Loader=_UniqueKeyLoader)
    except yaml.YAMLError as error:
        raise DocumentationError(f"invalid {label}: {error}", path=path) from error
    if loaded is None:
        raise DocumentationError(f"{label} is empty", path=path)
    if not isinstance(loaded, dict):
        raise DocumentationError(f"{label} must be a mapping", path=path)
    if any(not isinstance(key, str) for key in loaded):
        raise DocumentationError(f"{label} keys must be strings", path=path)
    return cast("dict[str, object]", loaded)


def _format_validation_error(error: ValidationError) -> str:
    details: list[str] = []
    for item in error.errors():
        location = ".".join(str(part) for part in item["loc"]) or "<root>"
        details.append(f"{location}: {item['msg']}")
    return "invalid frontmatter: " + "; ".join(details)
