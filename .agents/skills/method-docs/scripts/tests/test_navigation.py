from __future__ import annotations

import json
from pathlib import Path

import pytest

from method_docs.navigation import (
    DEFAULT_SUMMARY_LIMIT,
    AmbiguousSectionError,
    NavigationError,
    PathOutsideRootError,
    SectionNotFoundError,
    atx_headings,
    content_fingerprint,
    ends_inside_fenced_code,
    folder_outline,
    normalize_repo_path,
    outline,
    parse_file,
    parse_sections,
    render_tree,
    resolve_repo_path,
    resolve_section,
    section_content,
)

DOC_TEXT = """---
id: demo
type: project_context
title: Demo project
created: 2026-01-01T10:00:00+01:00
aliases: [demo]
summary: "  A demo   document with **summary**.  "
---

# Demo project

Preamble paragraph is not a section.

## Splitting and leakage controls

- Split strategy:
- Grouping:

## Preprocessing

This paragraph is the summary of preprocessing.
It spans two lines.

Body-only marker in the parent section.

### Pipeline composition and nested tuning

Child paragraph summary.

```markdown
## Not a heading

Fenced body-only marker.
```

#### Deep section

Deep paragraph summary.

### Second child

- list item only

## Preprocessing details

Details paragraph.

## Preprocessing extras

Extras paragraph.

## Table section

| Column | Value |
| --- | --- |
| a | b |

## Code section

```text
## also not a heading
```
"""

SIMPLE_TEXT = """## One

First summary.

### One child

Child summary.

## Two

Second summary.
"""

FIRST_BLOCK_TEXT = """## Paragraph

Paragraph summary.
Continues here.

## After blanks


Blank-line summary.

## List starts

- item one
- item two

## Table starts

| Metric | Value |
| --- | --- |
| a | 1 |

## Blockquote starts

> quoted

## Fence starts

```text
## not a heading
```

## Heading starts

# Inner H1

## Parent without body

### Child with body

Child summary.
"""

PREFIX_TEXT = """## Alpha

A.

## Alpha Beta

AB.

## Alpha Beta Gamma

ABG.

## Duplicate

D1.

## Duplicate

D2.
"""


def _long_doc_text(paragraph: str) -> str:
    return f"## Long\n\n{paragraph}\n"


def _write_repo(tmp_path: Path) -> Path:
    docs = tmp_path / "docs"
    docs.mkdir(parents=True, exist_ok=True)
    (docs / "README.md").write_text("# Docs\n\nNo frontmatter.\n", encoding="utf-8")
    (docs / "project_context.md").write_text(
        """---
id: project
type: project_context
title: Project context
created: 2026-01-01T10:00:00+01:00
aliases: [project]
summary: A short project summary.
---

## Goals

Goal paragraph.
""",
        encoding="utf-8",
    )
    (docs / "notes.md").write_text(
        """---
title: Scratch notes
summary: Raw note summary.
---

## Notes

Note body.
""",
        encoding="utf-8",
    )
    nested = docs / "methods" / "example"
    nested.mkdir(parents=True, exist_ok=True)
    (nested / "description.md").write_text(
        """---
id: method-example
type: method_unit
title: Example method
created: 2026-01-01T10:00:00+01:00
aliases: [method-example]
kind: method
summary: Nested method summary.
---

## Steps

Step paragraph.
""",
        encoding="utf-8",
    )
    (nested / ".hidden.md").write_text("## Hidden\n\nHidden.\n", encoding="utf-8")
    hidden_dir = docs / ".hidden"
    hidden_dir.mkdir(parents=True, exist_ok=True)
    (hidden_dir / "secret.md").write_text("## Secret\n\nSecret.\n", encoding="utf-8")
    (docs / "image.png").write_bytes(b"not markdown")
    return tmp_path


def test_parse_sections_hierarchy_summaries_and_fences() -> None:
    doc = parse_sections(DOC_TEXT)

    assert doc.fingerprint == content_fingerprint(DOC_TEXT)
    assert doc.line_count == len(DOC_TEXT.splitlines())
    assert doc.file_summary == ""
    assert doc.file_title is None
    assert [section.title for section in doc.roots] == [
        "Splitting and leakage controls",
        "Preprocessing",
        "Preprocessing details",
        "Preprocessing extras",
        "Table section",
        "Code section",
    ]
    assert [section.numeric_path for section in doc.roots] == [
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
    ]
    assert [section.prefix for section in doc.roots] == [
        "s",
        "preprocessing",
        "preprocessing-d",
        "preprocessing-e",
        "t",
        "c",
    ]
    splitting, preprocessing, details, extras, table, code = doc.roots

    assert splitting.slug_path == "splitting-and-leakage-controls"
    assert splitting.is_leaf and splitting.child_count == 0
    assert splitting.summary == ""
    assert preprocessing.slug_path == "preprocessing"
    assert preprocessing.summary == (
        "This paragraph is the summary of preprocessing. It spans two lines."
    )
    assert preprocessing.child_count == 2
    assert [child.numeric_path for child in preprocessing.children] == ["2.1", "2.2"]
    pipeline, second_child = preprocessing.children
    assert pipeline.slug_path == "preprocessing/pipeline-composition-and-nested-tuning"
    assert pipeline.prefix == "p"
    assert pipeline.summary == "Child paragraph summary."
    assert pipeline.child_count == 1
    deep = pipeline.children[0]
    assert deep.numeric_path == "2.1.1"
    assert deep.level == 4
    assert deep.slug == "deep-section"
    assert deep.slug_path == (
        "preprocessing/pipeline-composition-and-nested-tuning/deep-section"
    )
    assert deep.prefix == "d"
    assert deep.summary == "Deep paragraph summary."
    assert second_child.slug_path == "preprocessing/second-child"
    assert second_child.prefix == "s"
    assert second_child.summary == ""
    assert details.summary == "Details paragraph."
    assert extras.summary == "Extras paragraph."
    assert table.summary == ""
    assert code.summary == ""

    # Headings inside fenced code and the H1 title are not sections.
    assert "not-a-heading" not in doc.by_slug
    assert "also-not-a-heading" not in doc.by_slug
    assert "demo-project" not in doc.by_slug
    assert doc.by_numeric["2.1.1"] is deep
    assert (
        doc.by_slug["preprocessing/pipeline-composition-and-nested-tuning/deep-section"]
        is deep
    )


def test_line_spans_and_own_body_regions() -> None:
    doc = parse_sections(SIMPLE_TEXT)
    one, two = doc.roots
    child = one.children[0]

    assert (one.start_line, one.end_line, one.own_body_end_line) == (1, 8, 4)
    assert (child.start_line, child.end_line, child.own_body_end_line) == (5, 8, 8)
    assert (two.start_line, two.end_line, two.own_body_end_line) == (9, 11, 11)
    assert one.own_body_end_line == child.start_line - 1

    leaf = section_content(doc, "1.1")
    assert leaf["is_leaf"] is True
    assert leaf["content"] == "### One child\n\nChild summary.\n\n"
    assert leaf["body"] == "\nChild summary.\n\n"
    parent = section_content(doc, "1")
    assert parent["is_leaf"] is False
    assert parent["body"] == "\nFirst summary.\n\n"
    assert "### One child" not in parent["body"]
    assert "### One child" in parent["content"]
    assert [child["numeric_path"] for child in parent["children"]] == ["1.1"]


def test_first_paragraph_summary_rules() -> None:
    doc = parse_sections(FIRST_BLOCK_TEXT)
    sections = {section.slug_path: section for section in doc.by_numeric.values()}

    assert sections["paragraph"].summary == "Paragraph summary. Continues here."
    assert sections["after-blanks"].summary == "Blank-line summary."
    assert sections["list-starts"].summary == ""
    assert sections["table-starts"].summary == ""
    assert sections["blockquote-starts"].summary == ""
    assert sections["fence-starts"].summary == ""
    assert sections["heading-starts"].summary == ""
    assert sections["parent-without-body"].summary == ""
    assert sections["parent-without-body/child-with-body"].summary == "Child summary."
    # Lists and list items are not sections and get no per-item summaries.
    assert sections["list-starts"].is_leaf
    assert sections["parent-without-body"].child_count == 1
    # The H1 inside the own body is ignored as a section.
    assert not any(section.level == 1 for section in doc.by_numeric.values())


def test_slug_prefixes_and_exact_match_precedence() -> None:
    doc = parse_sections(PREFIX_TEXT)
    sections = {section.slug_path: section for section in doc.by_numeric.values()}

    assert list(sections) == [
        "alpha",
        "alpha-beta",
        "alpha-beta-gamma",
        "duplicate",
        "duplicate-2",
    ]
    assert [section.prefix for section in doc.roots] == [
        "alpha",
        "alpha-beta",
        "alpha-beta-",
        "duplicate",
        "duplicate-",
    ]
    assert resolve_section(doc, "alpha").slug_path == "alpha"
    # An exact slug wins over the longer sibling that also starts with it.
    assert resolve_section(doc, "alpha-beta").slug_path == "alpha-beta"
    assert resolve_section(doc, "alpha-beta-").slug_path == "alpha-beta-gamma"
    assert resolve_section(doc, "duplicate").slug_path == "duplicate"
    assert resolve_section(doc, "duplicate-").slug_path == "duplicate-2"
    with pytest.raises(AmbiguousSectionError, match="ambiguous"):
        resolve_section(doc, "alpha-b")
    with pytest.raises(AmbiguousSectionError, match="ambiguous"):
        resolve_section(doc, "dupli")


def test_resolution_forms_scoping_and_errors() -> None:
    doc = parse_sections(DOC_TEXT)

    assert resolve_section(doc, "2.1.1").slug_path == (
        "preprocessing/pipeline-composition-and-nested-tuning/deep-section"
    )
    assert resolve_section(
        doc, "preprocessing/pipeline-composition-and-nested-tuning"
    ).numeric_path == "2.1"
    assert resolve_section(doc, "s").slug_path == "splitting-and-leakage-controls"
    assert resolve_section(doc, "preprocessing").numeric_path == "2"
    assert resolve_section(doc, "p", parent="2").numeric_path == "2.1"
    assert resolve_section(doc, "second-child", parent="2").numeric_path == "2.2"
    assert resolve_section(doc, "2.1", parent="s").numeric_path == "2.1"
    assert resolve_section(doc, "deep-section").numeric_path == "2.1.1"
    assert resolve_section(doc, "pipeline").numeric_path == "2.1"

    with pytest.raises(AmbiguousSectionError, match="ambiguous"):
        resolve_section(doc, "preprocessing-")
    with pytest.raises(AmbiguousSectionError, match="ambiguous"):
        resolve_section(doc, "p")
    with pytest.raises(SectionNotFoundError, match="section not found"):
        resolve_section(doc, "1.9")
    with pytest.raises(SectionNotFoundError, match="section not found"):
        resolve_section(doc, "preprocessing", parent="2")
    with pytest.raises(NavigationError, match="must not be empty"):
        resolve_section(doc, "  ")
    with pytest.raises(NavigationError, match="empty path segments"):
        resolve_section(doc, "preprocessing/")


def test_summary_cap_is_configurable_and_marks_truncation() -> None:
    paragraph = " ".join(f"word{index:03d}" for index in range(50))
    text = _long_doc_text(paragraph)

    doc = parse_sections(text)
    section = doc.roots[0]
    assert len(paragraph) > DEFAULT_SUMMARY_LIMIT
    assert section.summary == paragraph[:DEFAULT_SUMMARY_LIMIT]
    assert len(section.summary) == DEFAULT_SUMMARY_LIMIT
    assert section.summary_truncated is True
    assert section.summary_length == len(paragraph)

    short = parse_sections(text, summary_limit=40).roots[0]
    assert short.summary == paragraph[:40]
    assert len(short.summary) == 40
    assert short.summary_truncated is True
    assert short.summary_length == len(paragraph)

    full = parse_sections(text, summary_limit=500).roots[0]
    assert full.summary == paragraph
    assert full.summary_truncated is False
    assert full.summary_length == len(paragraph)

    payload = outline(doc)
    child = payload["children"][0]
    assert child["summary"] == paragraph[:DEFAULT_SUMMARY_LIMIT]
    assert child["summary_truncated"] is True
    assert child["full_section_path"] == "long"
    assert payload["summary_limit"] == DEFAULT_SUMMARY_LIMIT
    assert len(child["summary"]) <= DEFAULT_SUMMARY_LIMIT

    tree = render_tree(doc)
    assert "truncated at 200 chars" in tree
    assert "read section `long` for full text" in tree
    assert paragraph not in tree

    with pytest.raises(ValueError, match="summary_limit"):
        parse_sections(text, summary_limit=0)


def test_outline_lists_immediate_children_without_bodies() -> None:
    doc = parse_sections(DOC_TEXT)
    payload = outline(doc)

    assert payload["parent"] is None
    assert payload["fingerprint"] == doc.fingerprint
    assert payload["summary_limit"] == DEFAULT_SUMMARY_LIMIT
    assert payload["path"] is None
    assert [child["title"] for child in payload["children"]] == [
        "Splitting and leakage controls",
        "Preprocessing",
        "Preprocessing details",
        "Preprocessing extras",
        "Table section",
        "Code section",
    ]
    required = {
        "index",
        "numeric_path",
        "title",
        "level",
        "slug",
        "slug_path",
        "prefix",
        "summary",
        "summary_truncated",
        "summary_length",
        "full_section_path",
        "child_count",
        "has_children",
        "start_line",
        "end_line",
        "own_body_end_line",
        "fingerprint",
    }
    assert required <= set(payload["children"][0])
    assert all(child["fingerprint"] == doc.fingerprint for child in payload["children"])
    assert all("body" not in child and "content" not in child for child in payload["children"])
    assert "Body-only marker" not in json.dumps(payload)
    json.dumps(payload)

    scoped = outline(doc, parent="2")
    assert scoped["parent"]["numeric_path"] == "2"
    assert scoped["parent"]["slug_path"] == "preprocessing"
    assert [child["numeric_path"] for child in scoped["children"]] == ["2.1", "2.2"]
    nested = outline(doc, parent=doc.roots[1])
    assert [child["numeric_path"] for child in nested["children"]] == ["2.1", "2.2"]
    assert outline(doc, parent="1")["children"] == []


def test_section_content_leaf_and_parent_and_errors() -> None:
    doc = parse_sections(SIMPLE_TEXT)
    leaf = section_content(doc, "1.1")
    assert leaf["path"] is None
    assert leaf["slug_path"] == "one/one-child"
    assert leaf["content"] == "### One child\n\nChild summary.\n\n"
    assert leaf["body"] == "\nChild summary.\n\n"
    assert leaf["is_leaf"] is True
    assert leaf["children"] == []

    parent = section_content(doc, "1")
    assert parent["body"] == "\nFirst summary.\n\n"
    assert "### One child" in parent["content"]
    assert "### One child" not in parent["body"]
    assert [child["numeric_path"] for child in parent["children"]] == ["1.1"]

    resolved = section_content(doc, "one/one-child")
    assert resolved["numeric_path"] == "1.1"
    with pytest.raises(SectionNotFoundError):
        section_content(doc, "missing")


def test_atx_heading_scanner_and_fence_balance() -> None:
    text = (
        "# Title\n\n"
        "## One\n\n"
        "```text\n## hidden\n```\n\n"
        "~~~\n### hidden too\n~~~\n\n"
        "## Two ##\n\n"
        "####### seven hashes\n\n"
        "##no space\n\n"
        "    ## indented code\n"
    )
    headings = atx_headings(text, minimum_level=2)
    assert [(heading.level, heading.title) for heading in headings] == [
        (2, "One"),
        (2, "Two"),
    ]
    assert [heading.line for heading in headings] == [3, 13]
    assert [(heading.level, heading.title) for heading in atx_headings(text)] == [
        (1, "Title"),
        (2, "One"),
        (2, "Two"),
    ]
    with pytest.raises(ValueError, match="minimum_level"):
        atx_headings(text, minimum_level=7)

    assert ends_inside_fenced_code("```text\ncode\n") is True
    assert ends_inside_fenced_code("```text\ncode\n```\n") is False
    assert ends_inside_fenced_code("~~~\ncode\n") is True
    assert ends_inside_fenced_code("~~~~\ncode\n~~~\n") is True
    assert ends_inside_fenced_code("~~~~\ncode\n~~~~\n") is False

    unclosed = parse_sections("## A\n\n```\n## hidden\n")
    assert [section.title for section in unclosed.roots] == ["A"]
    assert unclosed.roots[0].summary == ""


def test_render_tree_is_markdown_and_omits_bodies() -> None:
    doc = parse_sections(DOC_TEXT)
    tree = render_tree(doc)

    assert tree.startswith("# Section tree: Markdown document\n")
    assert f"Fingerprint: `{doc.fingerprint}`" in tree
    assert "**Preprocessing**" in tree
    assert "`preprocessing/pipeline-composition-and-nested-tuning`" in tree
    assert "summary: Child paragraph summary." in tree
    assert "Body-only marker" not in tree
    assert "Fenced body-only marker" not in tree
    assert "Deep paragraph summary." in tree
    assert "leaf" in tree

    scoped = render_tree(doc, parent="2")
    assert "**Preprocessing**" in scoped
    assert "**Pipeline composition and nested tuning**" in scoped
    assert "**Preprocessing details**" not in scoped
    assert "**Splitting and leakage controls**" not in scoped

    empty = render_tree(parse_sections("# Only a title\n\nText.\n"))
    assert "No sections." in empty


def test_parse_file_frontmatter_summary_and_paths(tmp_path: Path) -> None:
    root = _write_repo(tmp_path)
    record = parse_file("docs/project_context.md", repo_root=root)

    assert record.path == (root / "docs/project_context.md").resolve()
    assert record.repo_path == "docs/project_context.md"
    assert record.file_title == "Project context"
    assert record.file_summary == "A short project summary."
    assert record.file_summary_truncated is False
    assert record.file_summary_length == len("A short project summary.")
    assert parse_file(root / "docs/project_context.md", repo_root=root).fingerprint == (
        record.fingerprint
    )

    plain = parse_file("docs/README.md", repo_root=root)
    assert plain.file_title is None
    assert plain.file_summary == ""
    assert plain.file_summary_truncated is False

    raw = parse_file("docs/notes.md", repo_root=root)
    assert raw.file_title == "Scratch notes"
    assert raw.file_summary == "Raw note summary."

    capped = parse_file("docs/project_context.md", repo_root=root, summary_limit=10)
    assert capped.file_summary == "A short pr"
    assert capped.file_summary_truncated is True
    assert capped.file_summary_length == len("A short project summary.")
    payload = outline(capped)
    assert payload["file_summary"] == "A short pr"
    assert payload["file_summary_truncated"] is True
    assert payload["path"] == "docs/project_context.md"

    assert normalize_repo_path("docs/../docs/README.md", root) == "docs/README.md"
    assert normalize_repo_path(
        root / "docs" / "README.md", root
    ) == "docs/README.md"
    assert resolve_repo_path("docs", root) == (root / "docs").resolve()
    with pytest.raises(PathOutsideRootError, match="leaves the repository root"):
        parse_file("../outside.md", repo_root=root)
    with pytest.raises(PathOutsideRootError, match="leaves the repository root"):
        normalize_repo_path("docs/../../outside.md", root)


def test_folder_outline_lists_markdown_with_summaries_only(tmp_path: Path) -> None:
    root = _write_repo(tmp_path)
    payload = folder_outline("docs", repo_root=root)

    assert payload["directory"] == "docs"
    assert payload["recursive"] is False
    assert payload["summary_limit"] == DEFAULT_SUMMARY_LIMIT
    assert [entry["path"] for entry in payload["files"]] == [
        "docs/README.md",
        "docs/notes.md",
        "docs/project_context.md",
    ]
    entries = {entry["path"]: entry for entry in payload["files"]}
    assert entries["docs/README.md"]["title"] is None
    assert entries["docs/README.md"]["summary"] == ""
    assert entries["docs/notes.md"]["title"] == "Scratch notes"
    assert entries["docs/notes.md"]["summary"] == "Raw note summary."
    assert entries["docs/project_context.md"]["title"] == "Project context"
    assert entries["docs/project_context.md"]["summary"] == "A short project summary."
    assert all("content" not in entry and "body" not in entry for entry in payload["files"])
    assert all(
        entry["fingerprint"].startswith("sha256:") for entry in payload["files"]
    )
    json.dumps(payload)

    recursive = folder_outline("docs", repo_root=root, recursive=True)
    recursive_paths = [entry["path"] for entry in recursive["files"]]
    assert "docs/methods/example/description.md" in recursive_paths
    assert not any(".hidden" in path for path in recursive_paths)
    nested = next(
        entry
        for entry in recursive["files"]
        if entry["path"] == "docs/methods/example/description.md"
    )
    assert nested["summary"] == "Nested method summary."

    capped = folder_outline("docs", repo_root=root, summary_limit=5)
    capped_entries = {entry["path"]: entry for entry in capped["files"]}
    project = capped_entries["docs/project_context.md"]
    assert project["summary"] == "A sho"
    assert project["summary_truncated"] is True
    assert project["summary_length"] == len("A short project summary.")
    assert project["path"] == "docs/project_context.md"

    absolute = folder_outline(root / "docs")
    assert all(Path(entry["path"]).is_absolute() for entry in absolute["files"])

    with pytest.raises(PathOutsideRootError):
        folder_outline("..", repo_root=root)
    with pytest.raises(NavigationError, match="directory not found"):
        folder_outline("docs/missing", repo_root=root)
    with pytest.raises(NavigationError, match="not a directory"):
        folder_outline("docs/README.md", repo_root=root)
