"""Load and validate a method documentation tree."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from pathlib import Path
from types import MappingProxyType

from .errors import DocumentationError, DocumentationIssue
from .frontmatter import MarkdownDocument, has_frontmatter, parse_document
from .validation import validate_documents


@dataclass(frozen=True, kw_only=True, slots=True)
class DocumentationIndex:
    """Loaded documentation and its identifier indexes."""

    documents: tuple[MarkdownDocument, ...]
    by_id: Mapping[str, MarkdownDocument]
    by_alias: Mapping[str, MarkdownDocument]


def load_documentation(
    root: Path,
    *,
    repo_root: Path | None = None,
) -> DocumentationIndex:
    """Parse and validate every documentation record below ``root``."""

    documents, issues = _load_documents(root)
    issues.extend(validate_documents(documents, repo_root=repo_root))
    if not documents:
        issues.append(
            DocumentationIssue(
                message=f"no documentation records found under {root}",
                path=root,
            )
        )
    if issues:
        raise DocumentationError(issues=issues)
    return _index(documents)


def _load_documents(
    root: Path,
) -> tuple[tuple[MarkdownDocument, ...], list[DocumentationIssue]]:
    if root.is_file():
        paths = (root,)
    elif root.is_dir():
        paths = tuple(
            path
            for path in sorted(root.rglob("*.md"))
            if not any(part.startswith(".") for part in path.relative_to(root).parts)
        )
    else:
        raise DocumentationError(f"documentation root does not exist: {root}", path=root)

    documents: list[MarkdownDocument] = []
    issues: list[DocumentationIssue] = []
    for path in paths:
        try:
            text = path.read_text(encoding="utf-8")
        except OSError as error:
            issues.append(DocumentationIssue(message=str(error), path=path))
            continue
        if not has_frontmatter(text):
            continue
        try:
            documents.append(parse_document(text, path=path))
        except DocumentationError as error:
            issues.extend(error.issues)
    return tuple(documents), issues


def _index(documents: Sequence[MarkdownDocument]) -> DocumentationIndex:
    by_id = {document.metadata.id: document for document in documents}
    by_alias = {
        alias: document
        for document in documents
        for alias in document.metadata.aliases
    }
    return DocumentationIndex(
        documents=tuple(documents),
        by_id=MappingProxyType(by_id),
        by_alias=MappingProxyType(by_alias),
    )
