"""Lazy, section-addressed views of Markdown workflow documents.

A section is an ATX heading of level 2 to 6 outside fenced code blocks; headings
nest by level.  Line numbers are 1-based and refer to the full file text,
including any leading YAML frontmatter block, which is skipped when looking for
sections.  The first paragraph of a section's own body, before any child
heading, is its summary; a section that starts with a list, table, code fence,
or other non-paragraph block has no summary.

Outlines and trees never include section bodies.  Use :func:`section_content`
to read one section, and :func:`folder_outline` to list files with file
summaries only.
"""

from __future__ import annotations

import hashlib
import re
import unicodedata
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field, replace
from pathlib import Path
from types import MappingProxyType
from typing import Any

from .errors import DocumentationError
from .frontmatter import has_frontmatter, parse_document, split_frontmatter
from .models import SUMMARY_MAX_LENGTH

DEFAULT_SUMMARY_LIMIT = SUMMARY_MAX_LENGTH
FINGERPRINT_LENGTH = 16
_FINGERPRINT_PREFIX = "sha256:"

_ATX_HEADING_RE = re.compile(r"^ {0,3}(#{1,6})(?:[ \t]+(.*))?$")
_CLOSING_HASHES_RE = re.compile(r"[ \t]+#+[ \t]*$")
_FENCE_OPEN_RE = re.compile(r"^ {0,3}(`{3,}|~{3,})(.*)$")
_FENCE_CLOSE_RE = re.compile(r"^ {0,3}(`{3,}|~{3,})[ \t]*$")
_LIST_ITEM_RE = re.compile(r"^ {0,3}(?:[-*+]|\d{1,9}[.)])(?:[ \t]+|$)")
_BLOCKQUOTE_RE = re.compile(r"^ {0,3}>")
_THEMATIC_BREAK_RE = re.compile(
    r"^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$"
)
_HTML_BLOCK_RE = re.compile(r"^ {0,3}<")
_LINK_DEFINITION_RE = re.compile(r"^ {0,3}\[[^\]]+\]:")
_TABLE_DELIMITER_RE = re.compile(
    r"^ {0,3}\|?[ \t]*:?-{3,}:?[ \t]*(?:\|[ \t]*:?-{3,}:?[ \t]*)+\|?[ \t]*$"
)
_NUMERIC_PATH_RE = re.compile(r"^[1-9]\d*(?:\.[1-9]\d*)*$")


class NavigationError(ValueError):
    """A Markdown document could not be navigated as requested."""


class PathOutsideRootError(NavigationError):
    """A path resolves outside the configured repository root."""


class SectionNotFoundError(NavigationError):
    """No section matches a selector."""


class AmbiguousSectionError(NavigationError):
    """A selector matches more than one section."""


@dataclass(frozen=True, kw_only=True, slots=True)
class AtxHeading:
    """One ATX heading outside fenced code, with its 1-based line number."""

    line: int
    level: int
    title: str


@dataclass(frozen=True, kw_only=True, slots=True)
class Section:
    """Metadata for one Markdown section; bodies are loaded separately."""

    title: str
    level: int
    index: int
    numeric_path: str
    slug: str
    slug_path: str
    prefix: str
    summary: str
    summary_truncated: bool
    summary_length: int
    start_line: int
    end_line: int
    own_body_end_line: int
    children: tuple[Section, ...] = ()

    @property
    def is_leaf(self) -> bool:
        return not self.children

    @property
    def child_count(self) -> int:
        return len(self.children)


@dataclass(frozen=True, kw_only=True, slots=True)
class SectionDocument:
    """Parsed section hierarchy, fingerprint, and file-level summary."""

    fingerprint: str
    summary_limit: int
    line_count: int
    lines: tuple[str, ...] = field(repr=False)
    roots: tuple[Section, ...]
    by_numeric: Mapping[str, Section] = field(repr=False)
    by_slug: Mapping[str, Section] = field(repr=False)
    file_title: str | None = None
    file_summary: str = ""
    file_summary_truncated: bool = False
    file_summary_length: int = 0
    path: Path | None = None
    repo_path: str | None = None

    @property
    def text(self) -> str:
        """The exact Markdown text this document was parsed from."""

        return "".join(self.lines)


@dataclass(frozen=True, kw_only=True, slots=True)
class _Fence:
    char: str
    length: int


@dataclass(slots=True)
class _DraftSection:
    title: str
    level: int
    start_line: int
    end_line: int
    children: list[_DraftSection] = field(default_factory=list)


def content_fingerprint(text: str) -> str:
    """Return a deterministic short SHA-256 fingerprint of exact document text."""

    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
    return f"{_FINGERPRINT_PREFIX}{digest[:FINGERPRINT_LENGTH]}"


def resolve_repo_path(path: Path | str, repo_root: Path | str) -> Path:
    """Resolve ``path`` inside ``repo_root`` and reject escaping the root."""

    root = Path(repo_root).resolve()
    candidate = Path(path)
    if not candidate.is_absolute():
        candidate = root / candidate
    resolved = candidate.resolve()
    if not resolved.is_relative_to(root):
        raise PathOutsideRootError(
            f"path leaves the repository root: {path!r} (root: {root})"
        )
    return resolved


def normalize_repo_path(path: Path | str, repo_root: Path | str) -> str:
    """Return ``path`` as a forward-slash path relative to ``repo_root``."""

    root = Path(repo_root).resolve()
    resolved = resolve_repo_path(path, root)
    return resolved.relative_to(root).as_posix()


def _opening_fence(line: str) -> _Fence | None:
    match = _FENCE_OPEN_RE.match(line.rstrip("\r\n"))
    if match is None:
        return None
    marker = match.group(1)
    if marker[0] == "`" and "`" in match.group(2):
        return None
    return _Fence(char=marker[0], length=len(marker))


def _closes_fence(line: str, fence: _Fence) -> bool:
    match = _FENCE_CLOSE_RE.match(line.rstrip("\r\n"))
    if match is None:
        return False
    marker = match.group(1)
    return marker[0] == fence.char and len(marker) >= fence.length


def _parse_atx_heading(line: str) -> tuple[int, str] | None:
    match = _ATX_HEADING_RE.match(line.rstrip("\r\n"))
    if match is None:
        return None
    level = len(match.group(1))
    raw = match.group(2) or ""
    title = _CLOSING_HASHES_RE.sub("", raw).strip()
    return level, " ".join(title.split())


def _scan_headings(
    lines: Sequence[str],
    *,
    minimum_level: int = 1,
) -> tuple[tuple[int, int, str], ...]:
    found: list[tuple[int, int, str]] = []
    fence: _Fence | None = None
    for index, line in enumerate(lines):
        if fence is not None:
            if _closes_fence(line, fence):
                fence = None
            continue
        opened = _opening_fence(line)
        if opened is not None:
            fence = opened
            continue
        heading = _parse_atx_heading(line)
        if heading is None:
            continue
        level, title = heading
        if level >= minimum_level:
            found.append((index, level, title))
    return tuple(found)


def atx_headings(text: str, *, minimum_level: int = 1) -> tuple[AtxHeading, ...]:
    """Return ATX headings outside fenced code blocks.

    This is a low-level scanner over ``text`` exactly as given: it does not skip
    frontmatter.  ``minimum_level`` of 2 matches section headings.
    """

    if isinstance(minimum_level, bool) or not 1 <= minimum_level <= 6:
        raise ValueError("minimum_level must be an integer between 1 and 6")
    lines = text.splitlines(keepends=True)
    return tuple(
        AtxHeading(line=index + 1, level=level, title=title)
        for index, level, title in _scan_headings(lines, minimum_level=minimum_level)
    )


def ends_inside_fenced_code(text: str) -> bool:
    """Return whether ``text`` ends inside an open fenced code block."""

    fence: _Fence | None = None
    for line in text.splitlines(keepends=True):
        if fence is not None:
            if _closes_fence(line, fence):
                fence = None
            continue
        opened = _opening_fence(line)
        if opened is not None:
            fence = opened
    return fence is not None


def _check_summary_limit(summary_limit: int) -> None:
    if (
        isinstance(summary_limit, bool)
        or not isinstance(summary_limit, int)
        or summary_limit < 1
    ):
        raise ValueError("summary_limit must be a positive integer")


def _normalize_text(text: str) -> str:
    return " ".join(text.split())


def _cap_summary(normalized: str, limit: int) -> tuple[str, bool, int]:
    length = len(normalized)
    if length <= limit:
        return normalized, False, length
    return normalized[:limit], True, length


def _starts_non_paragraph_block(line: str, following: str | None) -> bool:
    content = line.rstrip("\r\n")
    if not content.strip():
        return True
    if _ATX_HEADING_RE.match(content) is not None:
        return True
    if _opening_fence(content) is not None:
        return True
    if _LIST_ITEM_RE.match(content) is not None:
        return True
    if _BLOCKQUOTE_RE.match(content) is not None:
        return True
    if _THEMATIC_BREAK_RE.match(content) is not None:
        return True
    if content.startswith("    ") or content.startswith("\t"):
        return True
    if _HTML_BLOCK_RE.match(content) is not None:
        return True
    if _LINK_DEFINITION_RE.match(content) is not None:
        return True
    if content.lstrip(" ").startswith("|"):
        return True
    return (
        "|" in content
        and following is not None
        and _TABLE_DELIMITER_RE.match(following.rstrip("\r\n")) is not None
    )


def _interrupts_paragraph(line: str) -> bool:
    content = line.rstrip("\r\n")
    return bool(
        _ATX_HEADING_RE.match(content) is not None
        or _opening_fence(content) is not None
        or _LIST_ITEM_RE.match(content) is not None
        or _BLOCKQUOTE_RE.match(content) is not None
        or _THEMATIC_BREAK_RE.match(content) is not None
    )


def _first_paragraph_summary(raw_lines: Sequence[str]) -> str:
    lines = [line.rstrip("\r\n") for line in raw_lines]
    index = 0
    while index < len(lines) and not lines[index].strip():
        index += 1
    if index >= len(lines):
        return ""
    following = lines[index + 1] if index + 1 < len(lines) else None
    if _starts_non_paragraph_block(lines[index], following):
        return ""
    paragraph = [lines[index]]
    index += 1
    while index < len(lines):
        line = lines[index]
        if not line.strip() or _interrupts_paragraph(line):
            break
        paragraph.append(line)
        index += 1
    return _normalize_text(" ".join(paragraph))


def _slugify(title: str) -> str:
    normalized = unicodedata.normalize("NFKC", title).strip().lower()
    slug = re.sub(r"[\W_]+", "-", normalized).strip("-")
    return slug or "section"


def _unique_slug(base: str, used: set[str]) -> str:
    candidate = base
    suffix = 1
    while candidate in used:
        suffix += 1
        candidate = f"{base}-{suffix}"
    used.add(candidate)
    return candidate


def _shortest_unique_prefix(slug: str, siblings: Sequence[str]) -> str:
    for length in range(1, len(slug) + 1):
        prefix = slug[:length]
        if sum(other.startswith(prefix) for other in siblings) == 1:
            return prefix
    return slug


def _draft_sections(
    headings: Sequence[tuple[int, int, str]],
    *,
    line_count: int,
) -> list[_DraftSection]:
    roots: list[_DraftSection] = []
    stack: list[_DraftSection] = []
    for index, level, title in headings:
        while stack and stack[-1].level >= level:
            stack.pop().end_line = index
        draft = _DraftSection(
            title=title,
            level=level,
            start_line=index + 1,
            end_line=line_count,
        )
        if stack:
            stack[-1].children.append(draft)
        else:
            roots.append(draft)
        stack.append(draft)
    return roots


def _build_siblings(
    drafts: Sequence[_DraftSection],
    *,
    parent_numeric: str | None,
    parent_slug: str | None,
    lines: Sequence[str],
    summary_limit: int,
) -> tuple[Section, ...]:
    used_slugs: set[str] = set()
    slugs = [_unique_slug(_slugify(draft.title), used_slugs) for draft in drafts]
    prefixes = [_shortest_unique_prefix(slug, slugs) for slug in slugs]
    sections: list[Section] = []
    for index, (draft, slug, prefix) in enumerate(
        zip(drafts, slugs, prefixes, strict=True),
        start=1,
    ):
        numeric_path = (
            f"{parent_numeric}.{index}" if parent_numeric is not None else str(index)
        )
        slug_path = f"{parent_slug}/{slug}" if parent_slug is not None else slug
        own_body_end_line = (
            draft.children[0].start_line - 1 if draft.children else draft.end_line
        )
        summary, truncated, length = _cap_summary(
            _first_paragraph_summary(lines[draft.start_line : own_body_end_line]),
            summary_limit,
        )
        children = _build_siblings(
            draft.children,
            parent_numeric=numeric_path,
            parent_slug=slug_path,
            lines=lines,
            summary_limit=summary_limit,
        )
        sections.append(
            Section(
                title=draft.title,
                level=draft.level,
                index=index,
                numeric_path=numeric_path,
                slug=slug,
                slug_path=slug_path,
                prefix=prefix,
                summary=summary,
                summary_truncated=truncated,
                summary_length=length,
                start_line=draft.start_line,
                end_line=draft.end_line,
                own_body_end_line=own_body_end_line,
                children=children,
            )
        )
    return tuple(sections)


def _build_sections(
    drafts: Sequence[_DraftSection],
    *,
    lines: Sequence[str],
    summary_limit: int,
) -> tuple[tuple[Section, ...], Mapping[str, Section], Mapping[str, Section]]:
    roots = _build_siblings(
        drafts,
        parent_numeric=None,
        parent_slug=None,
        lines=lines,
        summary_limit=summary_limit,
    )
    by_numeric: dict[str, Section] = {}
    by_slug: dict[str, Section] = {}

    def register(section: Section) -> None:
        by_numeric[section.numeric_path] = section
        by_slug[section.slug_path] = section
        for child in section.children:
            register(child)

    for root in roots:
        register(root)
    return roots, MappingProxyType(by_numeric), MappingProxyType(by_slug)


def _frontmatter_end_index(lines: Sequence[str]) -> int:
    if not lines or lines[0].strip() != "---":
        return 0
    for index in range(1, len(lines)):
        if lines[index].strip() == "---":
            return index + 1
    return 0


def _read_file_text(path: Path) -> str:
    try:
        with path.open("r", encoding="utf-8", newline="") as handle:
            return handle.read()
    except UnicodeDecodeError as error:
        raise NavigationError(f"file is not UTF-8 text: {path}") from error
    except OSError as error:
        raise NavigationError(f"could not read {path}: {error}") from error


def _frontmatter_title_summary(
    text: str,
    *,
    path: Path,
) -> tuple[str | None, str | None]:
    """Return frontmatter title and summary, preferring the typed parser.

    Recognized records are parsed with :func:`parse_document`.  If frontmatter is
    present but is not a valid record, the raw string ``title`` and ``summary``
    fields are used when available; validation errors are not navigation errors.
    """

    if not has_frontmatter(text):
        return None, None
    try:
        metadata = parse_document(text, path=path).metadata
    except DocumentationError:
        metadata = None
    if metadata is not None:
        return metadata.title, metadata.summary
    try:
        fields, _ = split_frontmatter(text, path=path)
    except DocumentationError:
        return None, None
    title = fields.get("title")
    summary = fields.get("summary")
    return (
        title.strip() if isinstance(title, str) and title.strip() else None,
        summary if isinstance(summary, str) else None,
    )


def parse_sections(
    text: str,
    *,
    summary_limit: int = DEFAULT_SUMMARY_LIMIT,
) -> SectionDocument:
    """Parse section metadata from Markdown text.

    A leading frontmatter block is skipped structurally so YAML content is not
    mistaken for headings; it is not parsed here, so file summaries are empty.
    Use :func:`parse_file` to read frontmatter summaries.
    """

    _check_summary_limit(summary_limit)
    lines = tuple(text.splitlines(keepends=True))
    body_start_index = _frontmatter_end_index(lines)
    headings = _scan_headings(lines[body_start_index:], minimum_level=2)
    shifted = tuple(
        (body_start_index + index, level, title)
        for index, level, title in headings
    )
    drafts = _draft_sections(shifted, line_count=len(lines))
    roots, by_numeric, by_slug = _build_sections(
        drafts,
        lines=lines,
        summary_limit=summary_limit,
    )
    return SectionDocument(
        fingerprint=content_fingerprint(text),
        summary_limit=summary_limit,
        line_count=len(lines),
        lines=lines,
        roots=roots,
        by_numeric=by_numeric,
        by_slug=by_slug,
    )


def parse_file(
    path: Path | str,
    *,
    repo_root: Path | str | None = None,
    summary_limit: int = DEFAULT_SUMMARY_LIMIT,
) -> SectionDocument:
    """Read a Markdown file and parse its file summary and sections."""

    _check_summary_limit(summary_limit)
    root = Path(repo_root).resolve() if repo_root is not None else None
    if root is not None:
        resolved = resolve_repo_path(path, root)
        display = resolved.relative_to(root).as_posix()
    else:
        resolved = Path(path).resolve()
        display = None
    if not resolved.is_file():
        raise NavigationError(f"file not found: {path!r}")
    text = _read_file_text(resolved)
    document = parse_sections(text, summary_limit=summary_limit)
    title, raw_summary = _frontmatter_title_summary(text, path=resolved)
    normalized = _normalize_text(raw_summary) if raw_summary is not None else ""
    summary, truncated, length = _cap_summary(normalized, summary_limit)
    return replace(
        document,
        path=resolved,
        repo_path=display,
        file_title=title,
        file_summary=summary,
        file_summary_truncated=truncated,
        file_summary_length=length,
    )


def _resolve_parent(
    document: SectionDocument,
    parent: Section | str | None,
) -> Section | None:
    if parent is None:
        return None
    if isinstance(parent, Section):
        existing = document.by_slug.get(parent.slug_path)
        if existing is None or existing.numeric_path != parent.numeric_path:
            raise NavigationError(
                f"parent section {parent.slug_path!r} does not belong to this document"
            )
        return existing
    return resolve_section(document, parent)


def _match_children(candidates: Sequence[Section], selector: str) -> Section | None:
    if not candidates:
        return None
    exact = [section for section in candidates if section.slug == selector]
    if exact:
        return exact[0]
    matches = [section for section in candidates if section.slug.startswith(selector)]
    if len(matches) == 1:
        return matches[0]
    if len(matches) > 1:
        names = ", ".join(repr(section.slug_path) for section in matches)
        raise AmbiguousSectionError(
            f"section selector {selector!r} is ambiguous; matches: {names}"
        )
    return None


def _walk_path(candidates: Sequence[Section], selector: str) -> Section | None:
    segments = selector.split("/")
    if any(not segment for segment in segments):
        raise NavigationError(
            f"section selector must not contain empty path segments: {selector!r}"
        )
    current: Section | None = None
    available: Sequence[Section] = candidates
    for segment in segments:
        current = _match_children(available, segment)
        if current is None:
            return None
        available = current.children
    return current


def _match_document_wide(document: SectionDocument, selector: str) -> Section | None:
    sections = tuple(document.by_slug.values())
    exact = [section for section in sections if section.slug == selector]
    if len(exact) == 1:
        return exact[0]
    if len(exact) > 1:
        names = ", ".join(repr(section.slug_path) for section in exact)
        raise AmbiguousSectionError(
            f"section selector {selector!r} is ambiguous; matches: {names}"
        )
    matches = [section for section in sections if section.slug.startswith(selector)]
    if len(matches) == 1:
        return matches[0]
    if len(matches) > 1:
        names = ", ".join(repr(section.slug_path) for section in matches)
        raise AmbiguousSectionError(
            f"section selector {selector!r} is ambiguous; matches: {names}"
        )
    return None


def _not_found_message(
    document: SectionDocument,
    selector: str,
    scope: Section | None,
) -> str:
    candidates = document.roots if scope is None else scope.children
    if not candidates:
        return f"section not found: {selector!r}"
    handles = ", ".join(
        f"{section.numeric_path} ({section.slug_path})" for section in candidates
    )
    return f"section not found: {selector!r}; available: {handles}"


def resolve_section(
    document: SectionDocument,
    selector: str,
    *,
    parent: Section | str | None = None,
) -> Section:
    """Resolve a numeric path, slug path, slug, or prefix to a section.

    Numeric paths (``1.3.2``) and full slug paths (``parent/child``) are
    document-absolute.  With ``parent``, bare selectors and relative slug paths
    resolve among that section's children.  Without ``parent``, bare selectors
    first resolve among root sections and then fall back to a unique
    document-wide slug or prefix match.  An exact slug match takes precedence
    over a prefix match; ambiguous prefixes raise :class:`AmbiguousSectionError`.
    """

    scope = _resolve_parent(document, parent)
    if not isinstance(selector, str):
        raise NavigationError("section selector must be a string")
    cleaned = selector.strip()
    if not cleaned:
        raise NavigationError("section selector must not be empty")
    if _NUMERIC_PATH_RE.fullmatch(cleaned):
        section = document.by_numeric.get(cleaned)
        if section is not None:
            return section
    if "/" in cleaned:
        section = document.by_slug.get(cleaned)
        if section is not None:
            return section
        section = _walk_path(
            document.roots if scope is None else scope.children,
            cleaned,
        )
        if section is not None:
            return section
        raise SectionNotFoundError(_not_found_message(document, cleaned, scope))
    candidates = document.roots if scope is None else scope.children
    section = _match_children(candidates, cleaned)
    if section is not None:
        return section
    if scope is None:
        section = _match_document_wide(document, cleaned)
        if section is not None:
            return section
    raise SectionNotFoundError(_not_found_message(document, cleaned, scope))


def _document_path(document: SectionDocument) -> str | None:
    if document.repo_path is not None:
        return document.repo_path
    if document.path is not None:
        return document.path.as_posix()
    return None


def _section_dict(section: Section, fingerprint: str) -> dict[str, Any]:
    return {
        "index": section.index,
        "numeric_path": section.numeric_path,
        "title": section.title,
        "level": section.level,
        "slug": section.slug,
        "slug_path": section.slug_path,
        "prefix": section.prefix,
        "summary": section.summary,
        "summary_truncated": section.summary_truncated,
        "summary_length": section.summary_length,
        "full_section_path": section.slug_path,
        "child_count": section.child_count,
        "has_children": not section.is_leaf,
        "start_line": section.start_line,
        "end_line": section.end_line,
        "own_body_end_line": section.own_body_end_line,
        "fingerprint": fingerprint,
    }


def _document_dict(document: SectionDocument) -> dict[str, Any]:
    return {
        "path": _document_path(document),
        "file_title": document.file_title,
        "file_summary": document.file_summary,
        "file_summary_truncated": document.file_summary_truncated,
        "file_summary_length": document.file_summary_length,
        "summary_limit": document.summary_limit,
        "line_count": document.line_count,
        "fingerprint": document.fingerprint,
    }


def outline(
    document: SectionDocument,
    *,
    parent: Section | str | None = None,
) -> dict[str, Any]:
    """Return JSON-serializable metadata for immediate children (no bodies).

    ``parent`` selects a section whose children are listed; without it, the
    document's root sections are listed.  Every child carries the document
    fingerprint, and ``full_section_path`` is the stable slug path to follow for
    the full section when a summary is truncated.
    """

    scope = _resolve_parent(document, parent)
    children = document.roots if scope is None else scope.children
    payload = _document_dict(document)
    payload["parent"] = (
        _section_dict(scope, document.fingerprint) if scope is not None else None
    )
    payload["children"] = [
        _section_dict(child, document.fingerprint) for child in children
    ]
    return payload


def _slice_lines(lines: Sequence[str], start_line: int, end_line: int) -> str:
    if end_line < start_line:
        return ""
    return "".join(lines[start_line - 1 : end_line])


def section_content(
    document: SectionDocument,
    selector: str,
    *,
    parent: Section | str | None = None,
) -> dict[str, Any]:
    """Return one section with its own body and full Markdown content.

    ``content`` is the exact Markdown line span from the section heading through
    its subtree; ``body`` is the own body only (heading and child headings
    excluded).  For a leaf, ``content`` is the heading plus its body.  Requesting
    a parent returns its whole subtree in ``content``; use :func:`outline` to
    enumerate children without loading bodies.
    """

    section = resolve_section(document, selector, parent=parent)
    payload = _section_dict(section, document.fingerprint)
    payload["path"] = _document_path(document)
    payload["is_leaf"] = section.is_leaf
    payload["content"] = _slice_lines(
        document.lines,
        section.start_line,
        section.end_line,
    )
    payload["body"] = _slice_lines(
        document.lines,
        section.start_line + 1,
        section.own_body_end_line,
    )
    payload["children"] = [
        _section_dict(child, document.fingerprint) for child in section.children
    ]
    return payload


def _render_sections(
    sections: Sequence[Section],
    document: SectionDocument,
    *,
    indent: int,
    lines: list[str],
) -> None:
    pad = "  " * indent
    for section in sections:
        details = [
            f"`{section.numeric_path}`",
            f"`{section.slug_path}`",
            f"prefix `{section.prefix}`",
            f"lines {section.start_line}-{section.end_line}",
            "leaf" if section.is_leaf else f"{section.child_count} children",
        ]
        title = section.title or "(untitled)"
        lines.append(f"{pad}- **{title}** (" + ", ".join(details) + ")")
        if section.summary:
            follow = ""
            if section.summary_truncated:
                follow = (
                    f" [truncated at {document.summary_limit} chars; read section "
                    f"`{section.slug_path}` for full text]"
                )
            lines.append(f"{pad}  - summary: {section.summary}{follow}")
        _render_sections(
            section.children,
            document,
            indent=indent + 1,
            lines=lines,
        )


def render_tree(
    document: SectionDocument,
    *,
    parent: Section | str | None = None,
) -> str:
    """Render a human-readable Markdown bullet tree of sections (no bodies)."""

    scope = _resolve_parent(document, parent)
    lines: list[str] = []
    path = _document_path(document)
    lines.append(f"# Section tree: {path if path is not None else 'Markdown document'}")
    lines.append("")
    lines.append(f"Fingerprint: `{document.fingerprint}`")
    if document.file_title:
        lines.append(f"File title: {document.file_title}")
    if document.file_summary:
        marker = ""
        if document.file_summary_truncated:
            marker = (
                f" [truncated at {document.summary_limit} chars; read the file "
                "for the full summary]"
            )
        lines.append(f"File summary: {document.file_summary}{marker}")
    lines.append("")
    sections = [scope] if scope is not None else list(document.roots)
    if not sections:
        lines.append("No sections.")
    else:
        _render_sections(sections, document, indent=0, lines=lines)
    return "\n".join(lines).rstrip() + "\n"


def folder_outline(
    directory: Path | str,
    *,
    repo_root: Path | str | None = None,
    recursive: bool = False,
    summary_limit: int = DEFAULT_SUMMARY_LIMIT,
) -> dict[str, Any]:
    """List Markdown files in a directory with file summaries, never bodies.

    File summaries come from frontmatter ``summary`` when available and are
    empty otherwise.  Hidden files and directories are skipped.  Each entry's
    path is the follow-up path for its file-level summary.
    """

    _check_summary_limit(summary_limit)
    root = Path(repo_root).resolve() if repo_root is not None else None
    if root is not None:
        resolved_directory = resolve_repo_path(directory, root)
        directory_display = resolved_directory.relative_to(root).as_posix()
    else:
        resolved_directory = Path(directory).resolve()
        directory_display = resolved_directory.as_posix()
    if not resolved_directory.exists():
        raise NavigationError(f"directory not found: {directory!r}")
    if not resolved_directory.is_dir():
        raise NavigationError(f"not a directory: {directory!r}")
    if recursive:
        candidates = sorted(resolved_directory.rglob("*.md"))
    else:
        candidates = sorted(resolved_directory.iterdir())
    entries: list[dict[str, Any]] = []
    for candidate in candidates:
        if candidate.suffix != ".md" or not candidate.is_file():
            continue
        relative = candidate.relative_to(resolved_directory)
        if any(part.startswith(".") for part in relative.parts):
            continue
        resolved_file = candidate.resolve()
        if root is not None:
            if not resolved_file.is_relative_to(root):
                raise PathOutsideRootError(
                    f"file leaves the repository root: {candidate}"
                )
            display = resolved_file.relative_to(root).as_posix()
        else:
            display = resolved_file.as_posix()
        text = _read_file_text(resolved_file)
        title, raw_summary = _frontmatter_title_summary(text, path=resolved_file)
        normalized = _normalize_text(raw_summary) if raw_summary is not None else ""
        summary, truncated, length = _cap_summary(normalized, summary_limit)
        entries.append(
            {
                "path": display,
                "title": title,
                "summary": summary,
                "summary_truncated": truncated,
                "summary_length": length,
                "fingerprint": content_fingerprint(text),
            }
        )
    entries.sort(key=lambda entry: entry["path"])
    return {
        "directory": directory_display,
        "recursive": recursive,
        "summary_limit": summary_limit,
        "files": entries,
    }


__all__ = [
    "DEFAULT_SUMMARY_LIMIT",
    "FINGERPRINT_LENGTH",
    "AmbiguousSectionError",
    "AtxHeading",
    "NavigationError",
    "PathOutsideRootError",
    "Section",
    "SectionDocument",
    "SectionNotFoundError",
    "atx_headings",
    "content_fingerprint",
    "ends_inside_fenced_code",
    "folder_outline",
    "normalize_repo_path",
    "outline",
    "parse_file",
    "parse_sections",
    "render_tree",
    "resolve_repo_path",
    "resolve_section",
    "section_content",
]
