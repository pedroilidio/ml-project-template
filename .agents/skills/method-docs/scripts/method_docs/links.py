"""Resolve local Markdown links in documentation records."""

from __future__ import annotations

import re
from urllib.parse import unquote

from .errors import DocumentationIssue
from .frontmatter import MarkdownDocument

_LINK_PATTERN = re.compile(r"!?\[[^\]]*\]\(([^)\n]+)\)")
_SCHEME_PATTERN = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]*:")


def local_link_targets(body: str) -> tuple[str, ...]:
    """Return local Markdown link targets, excluding URLs and fragments."""

    targets: list[str] = []
    for match in _LINK_PATTERN.finditer(_strip_fenced_code(body)):
        raw = match.group(1).strip()
        if raw.startswith("<") and ">" in raw:
            target = raw[1 : raw.index(">")]
        else:
            target = raw.split()[0] if raw.split() else ""
        if not target or target.startswith("#") or _SCHEME_PATTERN.match(target):
            continue
        target = unquote(target.split("#", 1)[0].split("?", 1)[0])
        if target:
            targets.append(target)
    return tuple(targets)


def validate_markdown_links(document: MarkdownDocument) -> tuple[DocumentationIssue, ...]:
    """Report local Markdown links whose targets do not exist."""

    issues: list[DocumentationIssue] = []
    for target in local_link_targets(document.body):
        if target.startswith("/"):
            issues.append(
                DocumentationIssue(
                    message=f"link target must be relative: {target}",
                    path=document.path,
                )
            )
            continue
        if not (document.path.parent / target).resolve().exists():
            issues.append(
                DocumentationIssue(
                    message=f"link target not found: {target}",
                    path=document.path,
                )
            )
    return tuple(issues)


def _strip_fenced_code(body: str) -> str:
    lines: list[str] = []
    fence: str | None = None
    for line in body.splitlines(keepends=True):
        stripped = line.lstrip()
        if fence is None:
            if stripped.startswith("```") or stripped.startswith("~~~"):
                fence = stripped[:3]
                continue
            lines.append(line)
        elif stripped.startswith(fence):
            fence = None
    return "".join(lines)
