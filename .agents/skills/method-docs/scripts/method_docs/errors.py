"""Errors raised while loading or validating documentation."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True, kw_only=True, slots=True)
class DocumentationIssue:
    """One problem found while loading documentation."""

    message: str
    path: Path | None = None

    def __str__(self) -> str:
        return f"{self.path}: {self.message}" if self.path is not None else self.message


class DocumentationError(ValueError):
    """A documentation file could not be parsed or validated."""

    def __init__(
        self,
        message: str = "",
        *,
        path: Path | None = None,
        issues: Sequence[DocumentationIssue] | None = None,
    ) -> None:
        self.path = path
        if issues is None:
            issue = DocumentationIssue(message=message, path=path)
            self.issues = (issue,)
            self.message = str(issue)
        else:
            self.issues = tuple(issues)
            self.message = message or "\n".join(str(issue) for issue in self.issues)
        super().__init__(self.message)
