"""Structural checks for the shared BibTeX bibliography and citations."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path

_ENTRY = re.compile(r"@(\w+)\s*\{\s*([^,\s]+)\s*,")
_FIELD = re.compile(r"^\s*(\w+)\s*=", flags=re.MULTILINE)
_CITATION_GROUP = re.compile(r"\[([^\]]*@[^\]]*)\]")
_CITATION_KEY = re.compile(r"@([A-Za-z0-9_-]+)")
_FENCE = re.compile(r"^```.*?^```\s*$", flags=re.MULTILINE | re.DOTALL)

_REQUIRED_FIELDS: dict[str, set[str]] = {
    "article": {"author", "title", "journal", "year"},
    "inproceedings": {"author", "title", "booktitle", "year"},
    "incollection": {"author", "title", "booktitle", "year"},
    "book": {"title", "publisher", "year"},
    "phdthesis": {"author", "title", "school", "year"},
    "misc": {"title", "year"},
}


@dataclass(frozen=True, kw_only=True, slots=True)
class BibEntry:
    key: str
    entry_type: str
    fields: frozenset[str]


@dataclass(frozen=True, kw_only=True, slots=True)
class BibReport:
    entries: tuple[BibEntry, ...]
    citations: frozenset[str]
    errors: tuple[str, ...] = ()
    warnings: tuple[str, ...] = ()


def _entry_blocks(text: str) -> list[tuple[str, str, str]]:
    blocks: list[tuple[str, str, str]] = []
    for match in _ENTRY.finditer(text):
        open_brace = text.find("{", match.start())
        if open_brace < 0:
            continue
        depth = 0
        end = len(text)
        for index in range(open_brace, len(text)):
            character = text[index]
            if character == "{":
                depth += 1
            elif character == "}":
                depth -= 1
                if depth == 0:
                    end = index + 1
                    break
        blocks.append((match.group(2), match.group(1), text[match.start() : end]))
    return blocks


def _parse_bibliography(text: str) -> tuple[list[BibEntry], list[str]]:
    entries: list[BibEntry] = []
    errors: list[str] = []
    seen: set[str] = set()
    for key, entry_type, block in _entry_blocks(text):
        if key in seen:
            errors.append(f"duplicate bibliography key {key!r}")
        seen.add(key)
        fields = frozenset(_FIELD.findall(block))
        entries.append(BibEntry(key=key, entry_type=entry_type.lower(), fields=fields))
        required = _REQUIRED_FIELDS.get(entry_type.lower())
        if required is None:
            continue
        missing = sorted(required - fields)
        if missing:
            errors.append(
                f"bibliography entry {key!r} is missing required fields: "
                + ", ".join(missing)
            )
        if entry_type.lower() == "book" and not ({"author", "editor"} & fields):
            errors.append(
                f"bibliography entry {key!r} needs an author or editor field"
            )
    return entries, errors


def _citations(repo_root: Path) -> tuple[set[str], list[str]]:
    cited: set[str] = set()
    errors: list[str] = []
    docs = repo_root / "docs"
    if not docs.is_dir():
        return cited, [f"docs directory not found: {docs}"]
    for path in sorted(docs.rglob("*.md")):
        text = _FENCE.sub("", path.read_text(encoding="utf-8"))
        for group in _CITATION_GROUP.findall(text):
            for key in _CITATION_KEY.findall(group):
                cited.add(key)
    return cited, errors


def check_bibliography(repo_root: Path, *, strict: bool = False) -> BibReport:
    bib_path = repo_root / "docs/bibliography.bib"
    if not bib_path.is_file():
        return BibReport(
            entries=(),
            citations=frozenset(),
            errors=(f"bibliography not found: {bib_path}",),
        )
    entries, errors = _parse_bibliography(bib_path.read_text(encoding="utf-8"))
    cited, citation_errors = _citations(repo_root)
    errors.extend(citation_errors)
    keys = {entry.key for entry in entries}
    unknown = sorted(cited - keys)
    for key in unknown:
        errors.append(f"citation key not found in bibliography: {key!r}")
    uncited = sorted(keys - cited)
    warnings = [f"bibliography entry is never cited: {key!r}" for key in uncited]
    if strict:
        errors.extend(warnings)
        warnings = []
    return BibReport(
        entries=tuple(entries),
        citations=frozenset(cited),
        errors=tuple(errors),
        warnings=tuple(warnings),
    )


def render_bibliography(report: BibReport, *, json_output: bool = False) -> str:
    if json_output:
        return (
            json.dumps(
                {
                    "entries": [
                        {
                            "key": entry.key,
                            "type": entry.entry_type,
                            "fields": sorted(entry.fields),
                        }
                        for entry in report.entries
                    ],
                    "citations": sorted(report.citations),
                    "errors": list(report.errors),
                    "warnings": list(report.warnings),
                },
                indent=2,
                ensure_ascii=False,
            )
            + "\n"
        )
    lines = [
        "# Bibliography check",
        f"Bibliography entries: {len(report.entries)}. "
        f"Cited keys: {len(report.citations)}.",
    ]
    if report.errors:
        lines.append("\n## Errors")
        lines.extend(f"- {message}" for message in report.errors)
    if report.warnings:
        lines.append("\n## Warnings")
        lines.extend(f"- {message}" for message in report.warnings)
    if not report.errors and not report.warnings:
        lines.append("No structural citation problems found.")
    return "\n".join(lines).rstrip() + "\n"
