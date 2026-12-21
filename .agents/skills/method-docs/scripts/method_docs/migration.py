"""One-time migration of legacy revision records to method change records.

The converter is deliberately separate from the current Pydantic loader: it
reads old frontmatter with PyYAML only, transforms the legacy document types and
field names, moves historical records into the canonical change layout, and
keeps local Markdown links valid.  It never runs automatically and never uses a
version manifest; historical changes remain unversioned.

Public workflow:

* :func:`plan_migration` inspects a documentation tree and returns a complete,
  non-destructive :class:`MigrationPlan`.
* :func:`apply_migration` applies such a plan and returns a
  :class:`MigrationResult`.
* :func:`migrate_method_docs` is the convenience entry point for a CLI: it is a
  dry run unless ``apply=True``.
* :func:`render_migration_report` renders the plan or outcome for humans.

Conversion rules:

* ``method_revision`` becomes ``method_change`` and ``revision_report`` becomes
  ``change_report``.
* ``current_revision`` becomes ``current_change``; the report and experiment
  ``revision`` reference becomes ``change``.
* Revision records move to ``docs/changes/<change-id>/change.md`` and reports
  to ``docs/changes/<change-id>/report.md``.  Both the top-level
  ``docs/revisions`` convention and nested ``.../revisions/<id>`` conventions
  are handled, and document ids are preserved.
* A change gets exactly one primary field.  When all old experiment briefs name
  one unique claim id, that claim becomes ``primary_claim`` and
  ``secondary_claims`` is empty.  Otherwise ``primary_decision`` is set to
  :data:`PRIMARY_DECISION_MARKER` and every old claim id is recorded in
  ``secondary_claims``.  A scientific primary claim is never invented.
* No ``summary`` field is added and no version manifest is created.
"""

from __future__ import annotations

import contextlib
import hashlib
import os
import re
import stat
import tempfile
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import cast
from urllib.parse import unquote

import yaml

PRIMARY_DECISION_MARKER = (
    "MIGRATION REQUIRED: choose the primary claim or decision for this change."
)

_LEGACY_TYPES = {
    "method_revision": "method_change",
    "revision_report": "change_report",
}
_CHANGE_TYPES = frozenset({"method_revision", "method_change"})
_REPORT_TYPES = frozenset({"revision_report", "change_report"})
_CURRENT_CHANGE_TYPES = frozenset({"method_change", "change_report"})
_KNOWN_TYPES = frozenset(
    {
        "project_context",
        "method_unit",
        "method_motivation",
        "literature_positioning",
        "method_results",
        "experiment",
        "method_change",
        "change_report",
        "method_revision",
        "revision_report",
    }
)

_SAFE_IDENTIFIER_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")
_LINK_PATTERN = re.compile(r"!?\[[^\]]*\]\(([^)\n]+)\)")
_SCHEME_PATTERN = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]*:")
_LINK_SEPARATOR_PATTERN = re.compile(r"[?#]")


class MigrationError(ValueError):
    """The migration could not be planned or applied safely."""

    def __init__(self, message: str, *, path: Path | None = None) -> None:
        self.path = path
        prefix = f"{path}: " if path is not None else ""
        super().__init__(f"{prefix}{message}")


@dataclass(frozen=True, kw_only=True, slots=True)
class FileMove:
    """A file written at a new path by the migration."""

    source: Path
    destination: Path
    content: str | None
    source_digest: str

    def __post_init__(self) -> None:
        if self.source == self.destination:
            raise ValueError("a file move needs distinct source and destination paths")


@dataclass(frozen=True, kw_only=True, slots=True)
class FileUpdate:
    """A file rewritten at its existing path by the migration."""

    path: Path
    content: str
    source_digest: str


@dataclass(frozen=True, kw_only=True, slots=True)
class MigrationPlan:
    """A complete, non-destructive migration plan."""

    repo_root: Path
    docs_root: Path
    moves: tuple[FileMove, ...]
    updates: tuple[FileUpdate, ...]
    directory_removals: tuple[Path, ...]
    already_converted: tuple[Path, ...]

    @property
    def has_changes(self) -> bool:
        """Return whether applying the plan writes or removes anything."""

        return bool(self.moves or self.updates or self.directory_removals)


@dataclass(frozen=True, kw_only=True, slots=True)
class MigrationResult:
    """The outcome of a dry run or an applied migration."""

    plan: MigrationPlan
    applied: bool
    moved: tuple[Path, ...]
    updated: tuple[Path, ...]
    removed_directories: tuple[Path, ...]
    leftover_directories: tuple[Path, ...]

    @property
    def changed(self) -> bool:
        """Return whether applying the plan changed the filesystem."""

        return bool(self.moved or self.updated or self.removed_directories)


@dataclass(frozen=True, kw_only=True, slots=True)
class _TextDocument:
    """One parsed Markdown file, with optional frontmatter."""

    path: Path
    text: str
    digest: str
    opening: str
    yaml_text: str
    closing: str
    body: str


@dataclass(frozen=True, kw_only=True, slots=True)
class _ParsedRecord:
    """One known-schema Markdown record found under the docs root."""

    document: _TextDocument
    metadata: dict[str, object]
    record_type: str

    @property
    def path(self) -> Path:
        return self.document.path


@dataclass(frozen=True, kw_only=True, slots=True)
class _MovePlan:
    """Intermediate path mapping for legacy records and their attachments."""

    path_map: dict[Path, Path]
    directory_moves: tuple[tuple[Path, Path], ...]
    removable_roots: frozenset[Path]


def _keep_timestamps_as_strings(
    resolvers: Mapping[str, list[tuple[str, re.Pattern[str]]]],
) -> dict[str, list[tuple[str, re.Pattern[str]]]]:
    return {
        key: [
            (tag, pattern)
            for tag, pattern in values
            if tag != "tag:yaml.org,2002:timestamp"
        ]
        for key, values in resolvers.items()
    }


class _MigrationLoader(yaml.SafeLoader):
    """Safe YAML loader that rejects duplicate keys and keeps dates as text."""


_MigrationLoader.yaml_implicit_resolvers = _keep_timestamps_as_strings(
    yaml.SafeLoader.yaml_implicit_resolvers
)


def _construct_unique_mapping(
    loader: _MigrationLoader,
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


_MigrationLoader.add_constructor(
    yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG,
    _construct_unique_mapping,
)


class _MigrationDumper(yaml.SafeDumper):
    """Safe dumper that indents block sequences consistently."""

    def increase_indent(self, flow: bool = False, indentless: bool = False) -> None:
        super().increase_indent(flow, False)


def _dump_yaml(metadata: Mapping[str, object]) -> str:
    return yaml.dump(
        dict(metadata),
        Dumper=_MigrationDumper,
        sort_keys=False,
        width=1000,
        allow_unicode=True,
        default_flow_style=False,
    )


def _load_yaml(yaml_text: str, *, path: Path) -> object:
    try:
        return yaml.load(yaml_text, Loader=_MigrationLoader)
    except yaml.YAMLError as error:
        raise MigrationError(f"invalid YAML frontmatter: {error}", path=path) from error


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _file_digest(path: Path) -> str:
    try:
        return _sha256(path.read_bytes())
    except OSError as error:
        raise MigrationError(f"cannot read file: {error}", path=path) from error


def _iter_visible_files(root: Path, *, suffix: str | None = None) -> tuple[Path, ...]:
    """Return visible files below ``root`` without descending into hidden dirs."""

    if not root.is_dir():
        return ()
    paths: list[Path] = []
    for directory, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(name for name in dirnames if not name.startswith("."))
        for filename in sorted(filenames):
            if filename.startswith("."):
                continue
            if suffix is not None and Path(filename).suffix != suffix:
                continue
            paths.append((Path(directory) / filename).resolve())
    return tuple(sorted(paths))


def _split_frontmatter(
    text: str,
    *,
    path: Path,
    strict: bool,
) -> tuple[str, str, str, str] | None:
    lines = text.splitlines(keepends=True)
    if not lines or lines[0].strip() != "---":
        return None
    for index, line in enumerate(lines[1:], start=1):
        if line.strip() == "---":
            return (
                lines[0],
                "".join(lines[1:index]),
                line,
                "".join(lines[index + 1 :]),
            )
    if strict:
        raise MigrationError("unterminated YAML frontmatter", path=path)
    return None


def _read_text_document(path: Path, *, strict_frontmatter: bool) -> _TextDocument:
    try:
        raw = path.read_bytes()
    except OSError as error:
        raise MigrationError(f"cannot read file: {error}", path=path) from error
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as error:
        raise MigrationError(f"file is not valid UTF-8: {error}", path=path) from error
    split = _split_frontmatter(text, path=path, strict=strict_frontmatter)
    if split is None:
        opening = yaml_text = closing = ""
        body = text
    else:
        opening, yaml_text, closing, body = split
    return _TextDocument(
        path=path,
        text=text,
        digest=_sha256(raw),
        opening=opening,
        yaml_text=yaml_text,
        closing=closing,
        body=body,
    )


def _render_document(document: _TextDocument, *, yaml_text: str, body: str) -> str:
    if not document.closing:
        return body
    if yaml_text and not yaml_text.endswith(("\n", "\r")):
        yaml_text += "\n"
    return document.opening + yaml_text + document.closing + body


def _read_markdown_documents(
    repo_root: Path,
    docs_root: Path,
) -> dict[Path, _TextDocument]:
    paths = set(_iter_visible_files(docs_root, suffix=".md"))
    paths.update(_iter_visible_files(repo_root, suffix=".md"))
    return {
        path: _read_text_document(
            path,
            strict_frontmatter=path.is_relative_to(docs_root),
        )
        for path in sorted(paths)
    }


def _record_metadata(document: _TextDocument) -> dict[str, object] | None:
    loaded = _load_yaml(document.yaml_text, path=document.path)
    if loaded is None:
        return None
    if not isinstance(loaded, dict):
        raise MigrationError("frontmatter must be a YAML mapping", path=document.path)
    if any(not isinstance(key, str) for key in loaded):
        raise MigrationError(
            "frontmatter keys must be strings",
            path=document.path,
        )
    return cast("dict[str, object]", loaded)


def _discover_records(
    markdown_documents: Mapping[Path, _TextDocument],
    *,
    docs_root: Path,
) -> dict[Path, _ParsedRecord]:
    records: dict[Path, _ParsedRecord] = {}
    for path, document in markdown_documents.items():
        if not path.is_relative_to(docs_root) or not document.closing:
            continue
        metadata = _record_metadata(document)
        if metadata is None:
            continue
        record_type = metadata.get("type")
        if not isinstance(record_type, str) or record_type not in _KNOWN_TYPES:
            continue
        records[path] = _ParsedRecord(
            document=document,
            metadata=metadata,
            record_type=record_type,
        )
    return records


def _safe_identifier(value: object, *, field_name: str, path: Path) -> str:
    if not isinstance(value, str) or not value.strip():
        raise MigrationError(
            f"{field_name} must be a non-empty string",
            path=path,
        )
    if not _SAFE_IDENTIFIER_PATTERN.match(value):
        raise MigrationError(
            f"{field_name} {value!r} is not a safe path identifier",
            path=path,
        )
    return value


def _required_identifier(record: _ParsedRecord, field_name: str) -> str:
    return _safe_identifier(
        record.metadata.get(field_name),
        field_name=field_name,
        path=record.path,
    )


def _report_reference(record: _ParsedRecord) -> str:
    revision = record.metadata.get("revision")
    change = record.metadata.get("change")
    if revision is not None and change is not None and revision != change:
        raise MigrationError(
            "report has conflicting 'revision' and 'change' references",
            path=record.path,
        )
    value = revision if revision is not None else change
    return _safe_identifier(
        value,
        field_name="revision/change",
        path=record.path,
    )


def _is_legacy_path(path: Path, docs_root: Path) -> bool:
    relative = path.relative_to(docs_root)
    if any(part == "revisions" for part in relative.parts[:-1]):
        return True
    return path.name in {"revision.md", "revision-report.md", "revision_report.md"}


def _is_dedicated_change_dir(
    path: Path,
    docs_root: Path,
    change_id: str,
) -> bool:
    parent = path.parent
    if parent == docs_root or parent.name in {"revisions", "changes"}:
        return False
    relative_parts = parent.relative_to(docs_root).parts
    if "revisions" in relative_parts:
        return parent.parent.name == "revisions" or parent.name == change_id
    return parent.name == change_id


def _plan_moves(
    records: Mapping[Path, _ParsedRecord],
    *,
    docs_root: Path,
) -> _MovePlan:
    change_records: dict[str, _ParsedRecord] = {}
    report_records: dict[Path, _ParsedRecord] = {}
    for path in sorted(records):
        record = records[path]
        if record.record_type in _CHANGE_TYPES:
            change_id = _required_identifier(record, "id")
            if change_id in change_records:
                raise MigrationError(
                    f"duplicate change id {change_id!r}",
                    path=record.path,
                )
            change_records[change_id] = record
        elif record.record_type in _REPORT_TYPES:
            report_records[path] = record

    report_change_ids: dict[Path, str] = {}

    def report_change_id(path: Path) -> str:
        cached = report_change_ids.get(path)
        if cached is not None:
            return cached
        resolved = _report_reference(report_records[path])
        report_change_ids[path] = resolved
        return resolved

    path_map: dict[Path, Path] = {}
    directory_moves: list[tuple[Path, Path]] = []
    removable_roots: set[Path] = set()

    for change_id, record in sorted(change_records.items()):
        needs_conversion = record.record_type == "method_revision"
        legacy_path = _is_legacy_path(record.path, docs_root)
        needs_move = needs_conversion or (
            record.record_type == "method_change" and legacy_path
        )
        if not needs_move:
            continue
        dest_dir = docs_root / "changes" / change_id
        dest_file = dest_dir / "change.md"
        if _is_dedicated_change_dir(record.path, docs_root, change_id):
            src_dir = record.path.parent
            if src_dir != dest_dir:
                directory_moves.append((src_dir, dest_dir))
                removable_roots.add(src_dir)
            for file in _iter_visible_files(src_dir):
                relative = file.relative_to(src_dir)
                if file == record.path:
                    target = dest_file
                elif file in report_records:
                    referenced = report_change_id(file)
                    if referenced != change_id:
                        raise MigrationError(
                            f"report references change {referenced!r}, "
                            f"not {change_id!r}",
                            path=file,
                        )
                    target = dest_dir / "report.md"
                elif file in records:
                    raise MigrationError(
                        f"unexpected record inside change directory {src_dir}",
                        path=file,
                    )
                else:
                    target = dest_dir / relative
                if target != file:
                    path_map[file] = target
        elif record.path != dest_file:
            path_map[record.path] = dest_file

    for path in sorted(report_records):
        record = report_records[path]
        needs_move = record.record_type == "revision_report" or _is_legacy_path(
            path,
            docs_root,
        )
        if not needs_move:
            continue
        change_reference = report_change_id(path)
        if change_reference not in change_records:
            raise MigrationError(
                f"report references unknown change {change_reference!r}",
                path=path,
            )
        dest_file = docs_root / "changes" / change_reference / "report.md"
        existing = path_map.get(path)
        if existing is not None:
            if existing != dest_file:
                raise MigrationError(
                    f"report would move to both {existing} and {dest_file}",
                    path=path,
                )
        elif path != dest_file:
            path_map[path] = dest_file

    return _MovePlan(
        path_map=path_map,
        directory_moves=tuple(directory_moves),
        removable_roots=frozenset(removable_roots),
    )


def _plan_directory_removals(
    *,
    docs_root: Path,
    path_map: Mapping[Path, Path],
    removable_roots: frozenset[Path],
) -> tuple[Path, ...]:
    moved_sources = set(path_map)
    destinations = set(path_map.values())
    candidates: set[Path] = set()
    for source in moved_sources:
        parent = source.parent
        while parent != docs_root and parent.is_relative_to(docs_root):
            relative_parts = parent.relative_to(docs_root).parts
            under_removable_root = any(
                parent == root or parent.is_relative_to(root)
                for root in removable_roots
            )
            if "revisions" in relative_parts or under_removable_root:
                candidates.add(parent)
            parent = parent.parent

    removals: list[Path] = []
    for directory in sorted(
        candidates,
        key=lambda path: (-len(path.parts), path.as_posix()),
    ):
        if not directory.is_dir():
            continue
        if any(
            destination == directory or destination.is_relative_to(directory)
            for destination in destinations
        ):
            continue
        if any(
            entry.is_file() and entry.resolve() not in moved_sources
            for entry in directory.rglob("*")
        ):
            continue
        removals.append(directory)
    return tuple(removals)


def _directory_map(
    *,
    move_plan: _MovePlan,
    removals: tuple[Path, ...],
    docs_root: Path,
) -> tuple[tuple[Path, Path], ...]:
    mappings = list(move_plan.directory_moves)
    mappings.extend(
        (directory, docs_root / "changes")
        for directory in removals
        if directory.name == "revisions"
    )
    return tuple(
        sorted(
            mappings,
            key=lambda pair: (-len(pair[0].parts), pair[0].as_posix()),
        )
    )


def _claim_ids_from_briefs(record: _ParsedRecord) -> tuple[str, ...]:
    raw_briefs = record.metadata.get("experiment_briefs")
    if raw_briefs is None:
        return ()
    if not isinstance(raw_briefs, list):
        raise MigrationError(
            "experiment_briefs must be a list",
            path=record.path,
        )
    claim_ids: list[str] = []
    seen: set[str] = set()
    for index, brief in enumerate(raw_briefs):
        if not isinstance(brief, Mapping):
            raise MigrationError(
                f"experiment_briefs[{index}] must be a mapping",
                path=record.path,
            )
        claims = brief.get("claims")
        if claims is None:
            continue
        if not isinstance(claims, list):
            raise MigrationError(
                f"experiment_briefs[{index}].claims must be a list",
                path=record.path,
            )
        for claim in claims:
            if not isinstance(claim, str) or not claim.strip():
                raise MigrationError(
                    f"experiment_briefs[{index}].claims must contain "
                    "non-empty strings",
                    path=record.path,
                )
            if claim not in seen:
                seen.add(claim)
                claim_ids.append(claim)
    return tuple(claim_ids)


def _transform_metadata(
    metadata: Mapping[str, object],
    *,
    new_type: str | None,
    key_renames: Mapping[str, str],
    fields_to_add: Mapping[str, object],
    path: Path,
) -> dict[str, object]:
    result = dict(metadata)
    if new_type is not None:
        result["type"] = new_type
    for old_key, new_key in key_renames.items():
        if old_key not in result:
            continue
        if new_key in result:
            if result[new_key] != result[old_key]:
                raise MigrationError(
                    f"both {old_key!r} and {new_key!r} are present with "
                    "different values",
                    path=path,
                )
            del result[old_key]
            continue
        reordered: dict[str, object] = {}
        for key, value in result.items():
            reordered[new_key if key == old_key else key] = value
        result = reordered
    for key, value in fields_to_add.items():
        if key in result:
            raise MigrationError(
                f"field {key!r} is already present",
                path=path,
            )
        result[key] = value
    return result


def _line_parts(line: str) -> tuple[str, str]:
    if line.endswith("\r\n"):
        return line[:-2], "\r\n"
    if line.endswith("\n"):
        return line[:-1], "\n"
    if line.endswith("\r"):
        return line[:-1], "\r"
    return line, ""


def _replace_type_line(
    lines: list[str],
    *,
    old_type: str,
    new_type: str,
) -> list[str] | None:
    pattern = re.compile(
        r"^(?P<prefix>type\s*:\s*)"
        r"(?P<quote>[\"']?)"
        + re.escape(old_type)
        + r"(?P=quote)"
        r"(?P<tail>\s*(?:#.*)?)$"
    )
    matches = 0
    updated = list(lines)
    for index, line in enumerate(lines):
        body, ending = _line_parts(line)
        match = pattern.match(body)
        if match is None:
            continue
        matches += 1
        updated[index] = (
            match.group("prefix")
            + match.group("quote")
            + new_type
            + match.group("quote")
            + match.group("tail")
            + ending
        )
    if matches != 1:
        return None
    return updated


def _rename_key_lines(
    lines: list[str],
    *,
    old_key: str,
    new_key: str,
    both_present: bool,
) -> list[str] | None:
    pattern = re.compile(r"^(?P<key>" + re.escape(old_key) + r")(?P<rest>\s*:.*)$")
    matches: list[int] = []
    for index, line in enumerate(lines):
        body, _ = _line_parts(line)
        if pattern.match(body) is not None:
            matches.append(index)
    if len(matches) != 1:
        return None
    index = matches[0]
    if both_present:
        return [line for position, line in enumerate(lines) if position != index]
    body, ending = _line_parts(lines[index])
    match = pattern.match(body)
    if match is None:
        return None
    updated = list(lines)
    updated[index] = new_key + match.group("rest") + ending
    return updated


def _try_text_frontmatter_edits(
    yaml_text: str,
    *,
    metadata: Mapping[str, object],
    expected: Mapping[str, object],
    old_type: str,
    new_type: str | None,
    key_renames: Mapping[str, str],
    fields_to_add: Mapping[str, object],
    path: Path,
) -> str | None:
    lines = yaml_text.splitlines(keepends=True)
    if new_type is not None and new_type != old_type:
        replaced = _replace_type_line(lines, old_type=old_type, new_type=new_type)
        if replaced is None:
            return None
        lines = replaced
    for old_key, new_key in key_renames.items():
        if old_key not in metadata:
            continue
        both_present = new_key in metadata
        renamed = _rename_key_lines(
            lines,
            old_key=old_key,
            new_key=new_key,
            both_present=both_present,
        )
        if renamed is None:
            return None
        lines = renamed
    candidate = "".join(lines)
    if fields_to_add:
        fragment = _dump_yaml(fields_to_add)
        if candidate and not candidate.endswith(("\n", "\r")):
            candidate += "\n"
        candidate += fragment
    try:
        reparsed = _load_yaml(candidate, path=path)
    except MigrationError:
        return None
    if reparsed != expected:
        return None
    return candidate


def _updated_frontmatter_text(
    record: _ParsedRecord,
    *,
    legacy_path: bool,
) -> str | None:
    record_type = record.record_type
    metadata = record.metadata
    new_type = _LEGACY_TYPES.get(record_type)

    key_renames: dict[str, str] = {}
    if "current_revision" in metadata:
        key_renames["current_revision"] = "current_change"
    if (
        record_type == "experiment" or record_type in _REPORT_TYPES
    ) and "revision" in metadata:
        key_renames["revision"] = "change"

    fields_to_add: dict[str, object] = {}
    if record_type == "method_revision" or (
        record_type == "method_change" and legacy_path
    ):
        has_primary_claim = "primary_claim" in metadata
        has_primary_decision = "primary_decision" in metadata
        if has_primary_claim and has_primary_decision:
            raise MigrationError(
                "record has both primary_claim and primary_decision",
                path=record.path,
            )
        if not has_primary_claim and not has_primary_decision:
            claim_ids = _claim_ids_from_briefs(record)
            if len(claim_ids) == 1:
                fields_to_add["primary_claim"] = claim_ids[0]
                other_claims: list[str] = []
            else:
                fields_to_add["primary_decision"] = PRIMARY_DECISION_MARKER
                other_claims = list(claim_ids)
            if "secondary_claims" not in metadata:
                fields_to_add["secondary_claims"] = other_claims

    if new_type is None and not key_renames and not fields_to_add:
        return None
    expected = _transform_metadata(
        metadata,
        new_type=new_type,
        key_renames=key_renames,
        fields_to_add=fields_to_add,
        path=record.path,
    )
    if expected == metadata:
        return None
    candidate = _try_text_frontmatter_edits(
        record.document.yaml_text,
        metadata=metadata,
        expected=expected,
        old_type=record_type,
        new_type=new_type,
        key_renames=key_renames,
        fields_to_add=fields_to_add,
        path=record.path,
    )
    if candidate is not None:
        return candidate
    return _dump_yaml(expected)


def _plan_frontmatter_updates(
    records: Mapping[Path, _ParsedRecord],
    *,
    docs_root: Path,
) -> dict[Path, str]:
    updates: dict[Path, str] = {}
    for path in sorted(records):
        record = records[path]
        updated = _updated_frontmatter_text(
            record,
            legacy_path=_is_legacy_path(path, docs_root),
        )
        if updated is not None:
            updates[path] = updated
    return updates


def _map_old_target(
    target: Path,
    *,
    path_map: Mapping[Path, Path],
    dir_map: tuple[tuple[Path, Path], ...],
) -> Path | None:
    direct = path_map.get(target)
    if direct is not None:
        return direct
    for old_dir, new_dir in dir_map:
        if target == old_dir or target.is_relative_to(old_dir):
            return new_dir / target.relative_to(old_dir)
    return None


def _rewrite_link_argument(
    raw: str,
    *,
    source_old: Path,
    source_new: Path,
    path_map: Mapping[Path, Path],
    dir_map: tuple[tuple[Path, Path], ...],
) -> str:
    stripped = raw.strip()
    if not stripped:
        return raw
    leading = raw[: len(raw) - len(raw.lstrip())]
    trailing = raw[len(raw.rstrip()) :]
    angle = stripped.startswith("<") and ">" in stripped
    if angle:
        closing = stripped.index(">")
        target = stripped[1:closing]
        tail = stripped[closing + 1 :]
    else:
        parts = stripped.split(maxsplit=1)
        target = parts[0]
        tail = stripped[len(target) :]

    if (
        not target
        or target.startswith("#")
        or target.startswith("/")
        or _SCHEME_PATTERN.match(target)
    ):
        return raw
    separator = _LINK_SEPARATOR_PATTERN.search(target)
    if separator is None:
        path_text = target
        suffix = ""
    else:
        path_text = target[: separator.start()]
        suffix = target[separator.start() :]
    if not path_text:
        return raw
    decoded_path = unquote(path_text)
    if not decoded_path:
        return raw

    old_base = source_old.parent
    new_base = source_new.parent
    target_abs = (old_base / decoded_path).resolve()
    mapped = _map_old_target(target_abs, path_map=path_map, dir_map=dir_map)
    if mapped is None and source_old == source_new:
        return raw
    resolved_new = mapped if mapped is not None else target_abs
    relative = Path(os.path.relpath(resolved_new, new_base)).as_posix()
    if path_text.endswith("/") and not relative.endswith("/"):
        relative += "/"
    target_text = relative + suffix
    use_angle = angle or any(character in relative for character in " \t()<>")
    rendered = f"<{target_text}>" if use_angle else target_text
    new_argument = leading + rendered + tail + trailing
    if new_argument == raw:
        return raw
    return new_argument


def _rewrite_links_in_text(
    text: str,
    *,
    source_old: Path,
    source_new: Path,
    path_map: Mapping[Path, Path],
    dir_map: tuple[tuple[Path, Path], ...],
) -> str:
    def rewrite_line(line: str) -> str:
        def replace(match: re.Match[str]) -> str:
            raw = match.group(1)
            rewritten = _rewrite_link_argument(
                raw,
                source_old=source_old,
                source_new=source_new,
                path_map=path_map,
                dir_map=dir_map,
            )
            if rewritten == raw:
                return match.group(0)
            start = match.start(1) - match.start(0)
            end = match.end(1) - match.start(0)
            whole = match.group(0)
            return whole[:start] + rewritten + whole[end:]

        return _LINK_PATTERN.sub(replace, line)

    lines = text.splitlines(keepends=True)
    output: list[str] = []
    fence: str | None = None
    for line in lines:
        stripped = line.lstrip()
        if fence is not None:
            output.append(line)
            if stripped.startswith(fence):
                fence = None
            continue
        if stripped.startswith("```") or stripped.startswith("~~~"):
            fence = stripped[:3]
            output.append(line)
            continue
        output.append(rewrite_line(line))
    return "".join(output)


def _validate_destination_parents(
    moves: tuple[FileMove, ...],
    *,
    docs_root: Path,
) -> None:
    changes_dir = docs_root / "changes"
    if changes_dir.exists() and not changes_dir.is_dir():
        raise MigrationError(
            "cannot create the change directory: path is not a directory",
            path=changes_dir,
        )
    for move in moves:
        parent = move.destination.parent
        while parent != docs_root and parent.is_relative_to(docs_root):
            if parent.exists() and not parent.is_dir():
                raise MigrationError(
                    "cannot create destination directory: path is not a directory",
                    path=parent,
                )
            parent = parent.parent


def _validate_actions(
    moves: tuple[FileMove, ...],
    updates: tuple[FileUpdate, ...],
    removals: tuple[Path, ...],
    *,
    docs_root: Path,
) -> None:
    sources = {move.source for move in moves}
    destinations: dict[Path, Path] = {}
    for move in moves:
        if move.destination in destinations:
            raise MigrationError(
                f"destination {move.destination} would be written by both "
                f"{destinations[move.destination]} and {move.source}",
                path=move.destination,
            )
        destinations[move.destination] = move.source
        if move.destination.exists():
            raise MigrationError(
                f"destination already exists: {move.destination}",
                path=move.destination,
            )
        if move.destination in sources:
            raise MigrationError(
                f"destination {move.destination} is also being migrated",
                path=move.destination,
            )
        if not move.source.is_file():
            raise MigrationError("migration source is not a file", path=move.source)

    update_paths: set[Path] = set()
    for update in updates:
        if update.path in update_paths:
            raise MigrationError("duplicate in-place update", path=update.path)
        update_paths.add(update.path)
        if update.path in sources:
            raise MigrationError(
                "file cannot be both moved and updated in place",
                path=update.path,
            )
        if update.path in destinations:
            raise MigrationError(
                "file cannot be both a move destination and an in-place update",
                path=update.path,
            )
        if not update.path.is_file():
            raise MigrationError(
                "in-place update target is not a file",
                path=update.path,
            )

    for directory in removals:
        if directory == docs_root or not directory.is_relative_to(docs_root):
            raise MigrationError(
                "refusing to remove a directory outside the documentation root",
                path=directory,
            )
        if any(
            destination == directory or destination.is_relative_to(directory)
            for destination in destinations
        ):
            raise MigrationError(
                "refusing to remove a directory that receives migrated files",
                path=directory,
            )
    _validate_destination_parents(moves, docs_root=docs_root)


def _build_plan(repo_root: Path, docs_root: Path) -> MigrationPlan:
    if not docs_root.is_dir():
        raise MigrationError(
            f"documentation root does not exist: {docs_root}",
            path=docs_root,
        )
    markdown_documents = _read_markdown_documents(repo_root, docs_root)
    records = _discover_records(markdown_documents, docs_root=docs_root)
    move_plan = _plan_moves(records, docs_root=docs_root)
    removals = _plan_directory_removals(
        docs_root=docs_root,
        path_map=move_plan.path_map,
        removable_roots=move_plan.removable_roots,
    )
    directory_map = _directory_map(
        move_plan=move_plan,
        removals=removals,
        docs_root=docs_root,
    )
    frontmatter_updates = _plan_frontmatter_updates(records, docs_root=docs_root)

    moves: list[FileMove] = []
    updates: list[FileUpdate] = []
    updated_paths: set[Path] = set()
    moved_markdown_sources: set[Path] = set()
    for path, document in sorted(markdown_documents.items()):
        new_path = move_plan.path_map.get(path, path)
        updated_yaml = frontmatter_updates.get(path)
        yaml_text = updated_yaml if updated_yaml is not None else document.yaml_text
        new_body = _rewrite_links_in_text(
            document.body,
            source_old=path,
            source_new=new_path,
            path_map=move_plan.path_map,
            dir_map=directory_map,
        )
        if updated_yaml is None and new_body == document.body:
            new_text = document.text
        else:
            new_text = _render_document(document, yaml_text=yaml_text, body=new_body)
        changed = new_text != document.text
        if new_path != path:
            moved_markdown_sources.add(path)
            moves.append(
                FileMove(
                    source=path,
                    destination=new_path,
                    content=new_text if changed else None,
                    source_digest=document.digest,
                )
            )
        elif changed:
            updated_paths.add(path)
            updates.append(
                FileUpdate(
                    path=path,
                    content=new_text,
                    source_digest=document.digest,
                )
            )

    for source, destination in sorted(move_plan.path_map.items()):
        if source in moved_markdown_sources:
            continue
        moves.append(
            FileMove(
                source=source,
                destination=destination,
                content=None,
                source_digest=_file_digest(source),
            )
        )

    already_converted = tuple(
        sorted(
            path
            for path, record in records.items()
            if record.record_type in _CURRENT_CHANGE_TYPES
            and path not in move_plan.path_map
            and path not in updated_paths
        )
    )

    ordered_moves = tuple(sorted(moves, key=lambda move: move.source.as_posix()))
    ordered_updates = tuple(sorted(updates, key=lambda update: update.path.as_posix()))
    _validate_actions(ordered_moves, ordered_updates, removals, docs_root=docs_root)
    return MigrationPlan(
        repo_root=repo_root,
        docs_root=docs_root,
        moves=ordered_moves,
        updates=ordered_updates,
        directory_removals=removals,
        already_converted=already_converted,
    )


def plan_migration(
    repo_root: Path,
    *,
    docs_root: Path | None = None,
) -> MigrationPlan:
    """Inspect a repository and return the migration plan without writing files.

    ``docs_root`` defaults to ``<repo_root>/docs``.  A relative ``docs_root`` is
    resolved against ``repo_root``.
    """

    resolved_repo_root = Path(repo_root).resolve()
    if docs_root is None:
        resolved_docs_root = resolved_repo_root / "docs"
    else:
        resolved_docs_root = Path(docs_root)
        if not resolved_docs_root.is_absolute():
            resolved_docs_root = resolved_repo_root / resolved_docs_root
        resolved_docs_root = resolved_docs_root.resolve()
    return _build_plan(resolved_repo_root, resolved_docs_root)


def _verify_plan_preconditions(
    plan: MigrationPlan,
) -> tuple[dict[Path, bytes], dict[Path, bytes]]:
    source_bytes: dict[Path, bytes] = {}
    destinations: set[Path] = set()
    for move in plan.moves:
        if move.source == move.destination:
            raise MigrationError(
                "file move source and destination are identical",
                path=move.source,
            )
        if move.destination in destinations:
            raise MigrationError(
                f"duplicate destination {move.destination}",
                path=move.destination,
            )
        destinations.add(move.destination)
        if not move.source.is_file():
            raise MigrationError("migration source is not a file", path=move.source)
        if move.destination.exists():
            raise MigrationError(
                f"destination already exists: {move.destination}",
                path=move.destination,
            )
        try:
            data = move.source.read_bytes()
        except OSError as error:
            raise MigrationError(f"cannot read file: {error}", path=move.source) from error
        if _sha256(data) != move.source_digest:
            raise MigrationError(
                "source file changed since the migration plan was built",
                path=move.source,
            )
        source_bytes[move.source] = data

    for move in plan.moves:
        if move.destination in source_bytes:
            raise MigrationError(
                f"destination {move.destination} is also a migration source",
                path=move.destination,
            )

    update_bytes: dict[Path, bytes] = {}
    for update in plan.updates:
        if update.path in source_bytes:
            raise MigrationError(
                "file cannot be both moved and updated in place",
                path=update.path,
            )
        if update.path in destinations:
            raise MigrationError(
                "file cannot be both a move destination and an in-place update",
                path=update.path,
            )
        if not update.path.is_file():
            raise MigrationError(
                "in-place update target is not a file",
                path=update.path,
            )
        try:
            data = update.path.read_bytes()
        except OSError as error:
            raise MigrationError(
                f"cannot read file: {error}",
                path=update.path,
            ) from error
        if _sha256(data) != update.source_digest:
            raise MigrationError(
                "source file changed since the migration plan was built",
                path=update.path,
            )
        update_bytes[update.path] = data
    return source_bytes, update_bytes


def _file_mode(path: Path) -> int | None:
    try:
        return stat.S_IMODE(path.stat().st_mode)
    except OSError:
        return None


def _write_bytes_atomic(path: Path, data: bytes, *, mode: int | None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temp_name = tempfile.mkstemp(
        prefix=f".{path.name}.",
        suffix=".tmp",
        dir=path.parent,
    )
    temp_path = Path(temp_name)
    try:
        with os.fdopen(descriptor, "wb") as handle:
            handle.write(data)
        if mode is not None:
            os.chmod(temp_path, mode)
        os.replace(temp_path, path)
    except BaseException:
        temp_path.unlink(missing_ok=True)
        raise


def _rollback_writes(
    plan: MigrationPlan,
    written_moves: list[Path],
    original_updates: Mapping[Path, bytes],
    written_updates: list[Path],
) -> None:
    for path in reversed(written_moves):
        with contextlib.suppress(OSError):
            path.unlink(missing_ok=True)
    for path in reversed(written_updates):
        with contextlib.suppress(OSError):
            _write_bytes_atomic(path, original_updates[path], mode=None)


def _remove_empty_directories(
    directories: tuple[Path, ...],
) -> tuple[tuple[Path, ...], tuple[Path, ...]]:
    ordered = sorted(
        directories,
        key=lambda path: (-len(path.parts), path.as_posix()),
    )
    removed: list[Path] = []
    leftover: list[Path] = []
    for directory in ordered:
        if not directory.exists():
            continue
        try:
            directory.rmdir()
        except OSError:
            leftover.append(directory)
        else:
            removed.append(directory)
    return tuple(removed), tuple(leftover)


def apply_migration(plan: MigrationPlan) -> MigrationResult:
    """Apply a plan produced by :func:`plan_migration`.

    Preconditions are verified before any write, and sources are removed only
    after every destination and in-place update has been written.  A dry-run
    plan is never modified by this call.
    """

    if not plan.has_changes:
        return MigrationResult(
            plan=plan,
            applied=True,
            moved=(),
            updated=(),
            removed_directories=(),
            leftover_directories=(),
        )
    source_bytes, update_bytes = _verify_plan_preconditions(plan)
    original_updates = {update.path: update_bytes[update.path] for update in plan.updates}
    written_moves: list[Path] = []
    written_updates: list[Path] = []
    try:
        for move in plan.moves:
            data = (
                source_bytes[move.source]
                if move.content is None
                else move.content.encode("utf-8")
            )
            _write_bytes_atomic(
                move.destination,
                data,
                mode=_file_mode(move.source),
            )
            written_moves.append(move.destination)
        for update in plan.updates:
            _write_bytes_atomic(
                update.path,
                update.content.encode("utf-8"),
                mode=_file_mode(update.path),
            )
            written_updates.append(update.path)
    except OSError as error:
        _rollback_writes(plan, written_moves, original_updates, written_updates)
        raise MigrationError(f"failed to write migrated files: {error}") from error

    for move in plan.moves:
        try:
            move.source.unlink()
        except OSError as error:
            raise MigrationError(
                f"migrated file was written to {move.destination}, but the "
                f"source could not be removed: {error}",
                path=move.source,
            ) from error

    removed, leftover = _remove_empty_directories(plan.directory_removals)
    return MigrationResult(
        plan=plan,
        applied=True,
        moved=tuple(written_moves),
        updated=tuple(written_updates),
        removed_directories=removed,
        leftover_directories=leftover,
    )


def migrate_method_docs(
    repo_root: Path,
    *,
    docs_root: Path | None = None,
    apply: bool = False,
) -> MigrationResult:
    """Plan and optionally apply the migration; dry run by default.

    This function has no side effects unless ``apply=True`` is passed.  Calling
    it on an already-migrated tree is a no-op and reports the current change
    records as already converted.
    """

    plan = plan_migration(repo_root, docs_root=docs_root)
    if not apply:
        return MigrationResult(
            plan=plan,
            applied=False,
            moved=(),
            updated=(),
            removed_directories=(),
            leftover_directories=(),
        )
    return apply_migration(plan)


def _display_path(path: Path, repo_root: Path) -> str:
    try:
        relative = path.relative_to(repo_root)
    except ValueError:
        return path.as_posix()
    return relative.as_posix() if relative.parts else "."


def _render_list(
    lines: list[str],
    *,
    title: str,
    entries: list[str],
) -> None:
    lines.append(f"{title}: {len(entries)}")
    lines.extend(entries or ["  (none)"])


def render_migration_report(result: MigrationResult) -> str:
    """Render a dry-run plan or an applied migration as readable text."""

    plan = result.plan
    repo_root = plan.repo_root
    lines: list[str] = [
        "Method-docs migration: applied"
        if result.applied
        else "Method-docs migration: dry run (no files written)"
    ]
    move_lines = [
        f"  {_display_path(move.source, repo_root)} -> "
        f"{_display_path(move.destination, repo_root)}"
        for move in plan.moves
    ]
    update_lines = [
        f"  {_display_path(update.path, repo_root)}" for update in plan.updates
    ]
    already_lines = [
        f"  {_display_path(path, repo_root)}" for path in plan.already_converted
    ]
    if result.applied:
        _render_list(lines, title="Moves", entries=move_lines)
        _render_list(lines, title="Updates in place", entries=update_lines)
        _render_list(
            lines,
            title="Directories removed",
            entries=[
                f"  {_display_path(path, repo_root)}"
                for path in result.removed_directories
            ],
        )
        if result.leftover_directories:
            _render_list(
                lines,
                title="Directories left in place",
                entries=[
                    f"  {_display_path(path, repo_root)}"
                    for path in result.leftover_directories
                ],
            )
    else:
        _render_list(lines, title="Moves", entries=move_lines)
        _render_list(lines, title="Updates in place", entries=update_lines)
        _render_list(
            lines,
            title="Directories to remove",
            entries=[
                f"  {_display_path(path, repo_root)}"
                for path in plan.directory_removals
            ],
        )
    _render_list(lines, title="Already converted", entries=already_lines)
    if result.applied:
        if not plan.has_changes:
            lines.append("No changes were necessary.")
    elif plan.has_changes:
        lines.append(
            "Dry run only: re-run with apply enabled to write these changes."
        )
    else:
        lines.append("No legacy revision records found; nothing to migrate.")
    return "\n".join(lines) + "\n"


__all__ = [
    "PRIMARY_DECISION_MARKER",
    "FileMove",
    "FileUpdate",
    "MigrationError",
    "MigrationPlan",
    "MigrationResult",
    "apply_migration",
    "migrate_method_docs",
    "plan_migration",
    "render_migration_report",
]
