"""Safe, section-addressed appends to Markdown workflow documents.

Only a section's own body is edited, before its first child heading; appending
after child subtrees is intentionally not supported.  Appended text is treated
as paragraphs, must not introduce ATX headings outside fenced code blocks, and
always has blank-line separation from the existing body and following content.

Every edit is guarded by an expected document fingerprint (``if_match``), written
atomically, and rolled back if docs-tree validation fails.  Only the working-tree
file is written: Git history and frozen version commits are never touched, and
frontmatter (statuses, reviews, and gates) is never changed.  Numeric and prefix
selectors are accepted because ``if_match`` pins the document state; receipts
always report the stable slug path.
"""

from __future__ import annotations

import contextlib
import os
import stat
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .errors import DocumentationError
from .frontmatter import has_frontmatter, parse_document, split_frontmatter
from .loader import load_documentation
from .models import DocumentMetadata
from .navigation import (
    DEFAULT_SUMMARY_LIMIT,
    Section,
    atx_headings,
    content_fingerprint,
    ends_inside_fenced_code,
    normalize_repo_path,
    parse_file,
    parse_sections,
    resolve_repo_path,
    resolve_section,
)


class EditError(ValueError):
    """A section append was rejected or failed safely."""


class FingerprintMismatchError(EditError):
    """The current document fingerprint differs from the required ``if_match``."""

    def __init__(self, *, path: Path, expected: str, actual: str) -> None:
        self.path = path
        self.expected = expected
        self.actual = actual
        super().__init__(
            f"fingerprint mismatch for {path}: expected {expected!r}, "
            f"current {actual!r}; re-read the document and retry"
        )


class InvalidAppendTextError(EditError):
    """Appended text is empty, introduces a heading, or unbalances fences."""


@dataclass(frozen=True, kw_only=True, slots=True)
class _AppendPlan:
    path: Path
    display_path: str
    section: Section
    previous_fingerprint: str
    new_fingerprint: str
    original_text: str
    new_text: str
    original_lines: tuple[str, ...]
    block_text: str
    heading_index: int
    insertion_line: int
    bytes_delta: int
    lines_delta: int


def _is_blank(line: str) -> bool:
    return not line.strip()


def _detect_newline(text: str) -> str:
    return "\r\n" if "\r\n" in text else "\n"


def _read_text(path: Path) -> str:
    try:
        with path.open("r", encoding="utf-8", newline="") as handle:
            return handle.read()
    except UnicodeDecodeError as error:
        raise EditError(f"file is not UTF-8 text: {path}") from error
    except OSError as error:
        raise EditError(f"could not read {path}: {error}") from error


def _normalize_appended_text(text: str) -> str:
    if not isinstance(text, str):
        raise InvalidAppendTextError("appended text must be a string")
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    lines = normalized.split("\n")
    while lines and not lines[0].strip():
        lines.pop(0)
    while lines and not lines[-1].strip():
        lines.pop()
    if not lines:
        raise InvalidAppendTextError(
            "appended text must contain at least one non-empty paragraph"
        )
    return "\n".join(lines) + "\n"


def _validate_appended_text(block: str) -> None:
    headings = atx_headings(block, minimum_level=1)
    if headings:
        first = headings[0]
        raise InvalidAppendTextError(
            "appended text must not contain ATX headings outside fenced code "
            f"blocks (line {first.line}: {first.title or '(empty heading)'!r})"
        )
    if ends_inside_fenced_code(block):
        raise InvalidAppendTextError(
            "appended text must close every fenced code block it opens"
        )


def _build_plan(
    path: Path | str,
    selector: str,
    text: str,
    *,
    if_match: str,
    repo_root: Path | str,
    parent: Section | str | None,
    summary_limit: int,
) -> _AppendPlan:
    root = Path(repo_root).resolve()
    if not root.is_dir():
        raise EditError(f"repository root is not a directory: {repo_root!r}")
    display = normalize_repo_path(path, root)
    resolved = resolve_repo_path(path, root)
    if ".git" in display.split("/"):
        raise EditError(f"refusing to edit a Git metadata path: {display!r}")
    if not resolved.is_file():
        raise EditError(f"target file does not exist: {display!r}")
    if not isinstance(if_match, str) or not if_match.strip():
        raise EditError("if_match must be a non-empty document fingerprint")
    document = parse_file(resolved, repo_root=root, summary_limit=summary_limit)
    if document.fingerprint != if_match:
        raise FingerprintMismatchError(
            path=resolved,
            expected=if_match,
            actual=document.fingerprint,
        )
    section = resolve_section(document, selector, parent=parent)
    block = _normalize_appended_text(text)
    _validate_appended_text(block)
    newline = _detect_newline(document.text)
    block_lines = tuple(line + newline for line in block.splitlines())
    original_lines = document.lines
    heading_index = section.start_line - 1
    own_end_index = (
        section.children[0].start_line - 1 if section.children else section.end_line
    )
    insertion_after = heading_index
    for index in range(heading_index + 1, own_end_index):
        if not _is_blank(original_lines[index]):
            insertion_after = index
    insert_index = insertion_after + 1
    prefix_text = "".join(original_lines[heading_index + 1 : insert_index])
    if ends_inside_fenced_code(prefix_text):
        raise InvalidAppendTextError(
            f"section {section.slug_path!r} has an unclosed fenced code block "
            "at the append point; appending would write inside code"
        )
    before = list(original_lines[:insert_index])
    if before and not before[-1].endswith(("\n", "\r")):
        before[-1] += newline
    following = original_lines[insert_index:]
    has_following_content = any(not _is_blank(line) for line in following)
    needs_trailing_blank = has_following_content and not _is_blank(following[0])
    separator = (newline,)
    suffix = (newline,) if needs_trailing_blank else ()
    new_lines = tuple(before) + separator + block_lines + suffix + tuple(following)
    new_text = "".join(new_lines)
    insertion_line = len(before) + len(separator) + 1
    return _AppendPlan(
        path=resolved,
        display_path=display,
        section=section,
        previous_fingerprint=document.fingerprint,
        new_fingerprint=content_fingerprint(new_text),
        original_text=document.text,
        new_text=new_text,
        original_lines=original_lines,
        block_text="".join(block_lines),
        heading_index=heading_index,
        insertion_line=insertion_line,
        bytes_delta=len(new_text.encode("utf-8"))
        - len(document.text.encode("utf-8")),
        lines_delta=len(new_lines) - len(original_lines),
    )


def _receipt(plan: _AppendPlan) -> dict[str, Any]:
    return {
        "path": plan.display_path,
        "section": plan.section.slug_path,
        "numeric_path": plan.section.numeric_path,
        "title": plan.section.title,
        "insertion_line": plan.insertion_line,
        "bytes_delta": plan.bytes_delta,
        "lines_delta": plan.lines_delta,
        "previous_fingerprint": plan.previous_fingerprint,
        "new_fingerprint": plan.new_fingerprint,
    }


def preview_append(
    path: Path | str,
    selector: str,
    text: str,
    *,
    if_match: str,
    repo_root: Path | str,
    parent: Section | str | None = None,
    summary_limit: int = DEFAULT_SUMMARY_LIMIT,
) -> dict[str, Any]:
    """Preview an own-body append without writing anything.

    The receipt contains only the target section, the 1-based line in the
    updated file where the appended paragraph begins, byte/line deltas, and the
    previous and new fingerprints.  No section or file content is returned.
    """

    plan = _build_plan(
        path,
        selector,
        text,
        if_match=if_match,
        repo_root=repo_root,
        parent=parent,
        summary_limit=summary_limit,
    )
    return _receipt(plan)


def _resolve_docs_root(repo_root: Path, docs_root: Path | str | None) -> Path:
    candidate = repo_root / "docs" if docs_root is None else Path(docs_root)
    if not candidate.is_absolute():
        candidate = repo_root / candidate
    resolved = candidate.resolve()
    if not resolved.is_relative_to(repo_root):
        raise EditError(f"docs_root leaves the repository root: {docs_root!r}")
    return resolved


def _recognized_metadata(
    text: str,
    *,
    path: Path,
) -> DocumentMetadata | None:
    if not has_frontmatter(text):
        return None
    try:
        return parse_document(text, path=path).metadata
    except DocumentationError:
        return None


def _validate_frontmatter_preserved(plan: _AppendPlan, written: str) -> None:
    try:
        before, _ = split_frontmatter(plan.original_text, path=plan.path)
    except DocumentationError:
        return
    try:
        after, _ = split_frontmatter(written, path=plan.path)
    except DocumentationError as error:
        raise EditError(
            f"frontmatter became unreadable in {plan.display_path!r}: {error}"
        ) from error
    if after != before:
        raise EditError(
            f"frontmatter changed unexpectedly in {plan.display_path!r}"
        )


def _validate_after_write(
    plan: _AppendPlan,
    *,
    metadata_before: DocumentMetadata | None,
) -> None:
    written = _read_text(plan.path)
    if written != plan.new_text or content_fingerprint(written) != plan.new_fingerprint:
        raise EditError(
            f"file {plan.display_path!r} changed unexpectedly while applying the append"
        )
    written_lines = tuple(written.splitlines(keepends=True))
    if (
        written_lines[: plan.heading_index]
        != plan.original_lines[: plan.heading_index]
    ):
        raise EditError(
            f"content before section {plan.section.slug_path!r} in "
            f"{plan.display_path!r} changed unexpectedly"
        )
    new_document = parse_sections(written)
    updated = new_document.by_slug.get(plan.section.slug_path)
    if updated is None:
        raise EditError(
            "appended text changed the section structure: "
            f"{plan.section.slug_path!r} is missing"
        )
    own_body = "".join(
        new_document.lines[updated.start_line : updated.own_body_end_line]
    )
    if plan.block_text not in own_body:
        raise EditError(
            "appended text was not found in the own body of section "
            f"{plan.section.slug_path!r}"
        )
    if metadata_before is not None:
        try:
            metadata_after = parse_document(written, path=plan.path).metadata
        except DocumentationError as error:
            raise EditError(
                f"appended text made frontmatter unreadable in "
                f"{plan.display_path!r}: {error}"
            ) from error
        if metadata_after != metadata_before:
            raise EditError(
                f"frontmatter metadata changed unexpectedly in {plan.display_path!r}"
            )
    elif has_frontmatter(plan.original_text):
        _validate_frontmatter_preserved(plan, written)


def _atomic_write(path: Path, text: str, *, mode: int) -> None:
    temp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            newline="",
            dir=path.parent,
            prefix=f".{path.name}.",
            suffix=".tmp",
            delete=False,
        ) as handle:
            temp_path = Path(handle.name)
            handle.write(text)
            handle.flush()
            os.fsync(handle.fileno())
        os.chmod(temp_path, mode)
        os.replace(temp_path, path)
    except BaseException:
        if temp_path is not None:
            with contextlib.suppress(OSError):
                temp_path.unlink()
        raise


def _restore(plan: _AppendPlan, *, mode: int) -> None:
    try:
        _atomic_write(plan.path, plan.original_text, mode=mode)
        restored = _read_text(plan.path)
    except (OSError, EditError) as error:
        raise EditError(
            f"validation failed and rollback of {plan.display_path!r} failed: {error}"
        ) from error
    if restored != plan.original_text:
        raise EditError(
            f"rollback of {plan.display_path!r} did not restore the original content"
        )


def apply_append(
    path: Path | str,
    selector: str,
    text: str,
    *,
    if_match: str,
    repo_root: Path | str,
    docs_root: Path | str | None = None,
    parent: Section | str | None = None,
    summary_limit: int = DEFAULT_SUMMARY_LIMIT,
) -> dict[str, Any]:
    """Append paragraphs to a section's own body and write the working tree.

    Recognized documentation records inside the docs tree are validated with
    :func:`load_documentation` after the atomic write; any validation failure
    restores the original file and re-raises.  Other targets (non-records, or
    records outside the docs tree) receive structural validation only: the
    frontmatter, metadata, section structure, and inserted paragraph are
    checked and rolled back if they do not match the plan.  The receipt adds
    ``written`` and ``validation`` (``"docs-tree"`` or ``"structural"``).
    """

    plan = _build_plan(
        path,
        selector,
        text,
        if_match=if_match,
        repo_root=repo_root,
        parent=parent,
        summary_limit=summary_limit,
    )
    root = Path(repo_root).resolve()
    resolved_docs_root = _resolve_docs_root(root, docs_root)
    metadata_before = _recognized_metadata(plan.original_text, path=plan.path)
    validate_tree = (
        metadata_before is not None
        and resolved_docs_root.is_dir()
        and plan.path.is_relative_to(resolved_docs_root)
    )
    mode = stat.S_IMODE(plan.path.stat().st_mode)
    written = False
    validation = "structural"
    try:
        _atomic_write(plan.path, plan.new_text, mode=mode)
        written = True
        _validate_after_write(plan, metadata_before=metadata_before)
        if validate_tree:
            load_documentation(resolved_docs_root, repo_root=root)
            validation = "docs-tree"
    except BaseException as error:
        if written:
            try:
                _restore(plan, mode=mode)
            except EditError as rollback_error:
                raise rollback_error from error
        raise
    receipt = _receipt(plan)
    receipt["written"] = True
    receipt["validation"] = validation
    return receipt


__all__ = [
    "EditError",
    "FingerprintMismatchError",
    "InvalidAppendTextError",
    "apply_append",
    "preview_append",
]
