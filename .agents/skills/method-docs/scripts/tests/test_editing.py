from __future__ import annotations

from pathlib import Path

import pytest

from method_docs.editing import (
    EditError,
    FingerprintMismatchError,
    InvalidAppendTextError,
    apply_append,
    preview_append,
)
from method_docs.errors import DocumentationError
from method_docs.frontmatter import split_frontmatter
from method_docs.loader import load_documentation
from method_docs.navigation import (
    PathOutsideRootError,
    content_fingerprint,
    parse_file,
    section_content,
)

PROJECT_TEXT = """---
id: project
type: project_context
title: Project context
created: 2026-01-01T10:00:00+01:00
aliases: [project]
summary: A short project summary.
---

# Project context

Preamble paragraph.

## Goals

The project aims to test things.

### In scope

- Thing one
- Thing two

### Out of scope

Paragraph under out of scope.

## Notes

First notes paragraph.

### Detail

Detail body.
"""

EMPTY_PARENT_TEXT = """---
id: project
type: project_context
title: Project context
created: 2026-01-01T10:00:00+01:00
aliases: [project]
---

## Empty parent

### Child

Child text.
"""

CODE_TEXT = """---
id: project
type: project_context
title: Project context
created: 2026-01-01T10:00:00+01:00
aliases: [project]
---

## Code

```text
## Not a heading
code body
```

Only paragraph after fence.

## Other

Other paragraph.
"""

FENCE_ONLY_TEXT = """---
id: project
type: project_context
title: Project context
created: 2026-01-01T10:00:00+01:00
aliases: [project]
---

## Fence

```text
fenced line
```

## Next

Next paragraph.
"""

SCRATCH_TEXT = """# Scratch

## Notes

Existing notes.
"""

RAW_FRONTMATTER_TEXT = """---
title: Scratch notes
summary: Scratch summary.
status: proposed
pre_approval_review:
  reviewer: someone
  verdict: ready
---

## Notes

Body text.
"""

BROKEN_LINK = "See [missing](missing.md)."


def _write(root: Path, relative: str, text: str) -> Path:
    path = root / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="")
    return path


def _setup_project(tmp_path: Path, text: str = PROJECT_TEXT) -> Path:
    _write(tmp_path, "docs/project_context.md", text)
    return tmp_path


def _fingerprint(tmp_path: Path, relative: str = "docs/project_context.md") -> str:
    return parse_file(relative, repo_root=tmp_path).fingerprint


def test_preview_append_leaf_and_apply(tmp_path: Path) -> None:
    root = _setup_project(tmp_path)
    target = "docs/project_context.md"
    before = _fingerprint(root)
    text = "A new paragraph."

    preview = preview_append(
        target,
        "goals/out-of-scope",
        text,
        if_match=before,
        repo_root=root,
    )
    assert set(preview) == {
        "path",
        "section",
        "numeric_path",
        "title",
        "insertion_line",
        "bytes_delta",
        "lines_delta",
        "previous_fingerprint",
        "new_fingerprint",
    }
    assert preview["path"] == target
    assert preview["section"] == "goals/out-of-scope"
    assert preview["numeric_path"] == "1.2"
    assert preview["title"] == "Out of scope"
    assert preview["previous_fingerprint"] == before
    assert preview["new_fingerprint"] != before
    assert preview["bytes_delta"] > 0
    assert preview["lines_delta"] == 2
    assert "content" not in preview and "body" not in preview
    assert text not in str(preview)
    assert (root / target).read_text(encoding="utf-8") == PROJECT_TEXT

    receipt = apply_append(
        target,
        "goals/out-of-scope",
        text,
        if_match=before,
        repo_root=root,
    )
    assert receipt["written"] is True
    assert receipt["validation"] == "docs-tree"
    assert {key: receipt[key] for key in preview} == preview
    after_text = (root / target).read_text(encoding="utf-8")
    assert content_fingerprint(after_text) == receipt["new_fingerprint"]
    assert (
        "### Out of scope\n\nParagraph under out of scope.\n\n"
        "A new paragraph.\n\n## Notes"
    ) in after_text
    assert [path.name for path in (root / "docs").iterdir()] == [
        "project_context.md"
    ]

    after = parse_file(target, repo_root=root)
    section = section_content(after, "goals/out-of-scope")
    assert section["summary"] == "Paragraph under out of scope."
    assert section["body"].rstrip().endswith("A new paragraph.")
    assert receipt["insertion_line"] == (
        after_text.splitlines().index("A new paragraph.") + 1
    )
    load_documentation(root / "docs", repo_root=root)


def test_append_to_parent_goes_before_first_child_heading(tmp_path: Path) -> None:
    root = _setup_project(tmp_path)
    target = "docs/project_context.md"
    before = parse_file(target, repo_root=root)
    in_scope_before = section_content(before, "goals/in-scope")["content"]
    out_scope_before = section_content(before, "goals/out-of-scope")["content"]

    receipt = apply_append(
        target,
        "goals",
        "Additional goal.",
        if_match=before.fingerprint,
        repo_root=root,
    )
    assert receipt["section"] == "goals"
    assert receipt["validation"] == "docs-tree"
    after_text = (root / target).read_text(encoding="utf-8")
    assert (
        "The project aims to test things.\n\nAdditional goal.\n\n### In scope"
    ) in after_text
    assert after_text.index("Additional goal.") < after_text.index("### In scope")
    assert "Additional goal." not in in_scope_before
    assert "Additional goal." not in out_scope_before

    after = parse_file(target, repo_root=root)
    goals = section_content(after, "goals")
    assert goals["summary"] == "The project aims to test things."
    assert [child["numeric_path"] for child in goals["children"]] == ["1.1", "1.2"]
    assert section_content(after, "goals/in-scope")["content"] == in_scope_before
    assert section_content(after, "goals/out-of-scope")["content"] == out_scope_before


def test_append_to_parent_without_own_body(tmp_path: Path) -> None:
    root = _setup_project(tmp_path, EMPTY_PARENT_TEXT)
    target = "docs/project_context.md"
    before = parse_file(target, repo_root=root)
    assert section_content(before, "empty-parent")["summary"] == ""
    child_before = section_content(before, "empty-parent/child")["content"]

    receipt = apply_append(
        target,
        "empty-parent",
        "Inserted paragraph.",
        if_match=before.fingerprint,
        repo_root=root,
    )
    assert receipt["validation"] == "docs-tree"
    after_text = (root / target).read_text(encoding="utf-8")
    assert (
        "## Empty parent\n\nInserted paragraph.\n\n### Child\n\nChild text.\n"
    ) in after_text
    assert "Child text.\n\nInserted paragraph." not in after_text

    after = parse_file(target, repo_root=root)
    assert section_content(after, "empty-parent")["summary"] == "Inserted paragraph."
    assert section_content(after, "empty-parent/child")["content"] == child_before


def test_append_after_list_preserves_first_paragraph_summaries(
    tmp_path: Path,
) -> None:
    root = _setup_project(tmp_path)
    target = "docs/project_context.md"
    before = parse_file(target, repo_root=root)
    assert section_content(before, "goals/in-scope")["summary"] == ""
    assert section_content(before, "notes")["summary"] == "First notes paragraph."

    first = apply_append(
        target,
        "goals/in-scope",
        "After list paragraph.",
        if_match=before.fingerprint,
        repo_root=root,
    )
    assert first["validation"] == "docs-tree"
    after_first = parse_file(target, repo_root=root)
    second = apply_append(
        target,
        "notes",
        "Follow-up notes.",
        if_match=after_first.fingerprint,
        repo_root=root,
    )
    assert second["validation"] == "docs-tree"
    after_text = (root / target).read_text(encoding="utf-8")
    assert "- Thing two\n\nAfter list paragraph.\n\n### Out of scope" in after_text
    assert "First notes paragraph.\n\nFollow-up notes.\n\n### Detail" in after_text

    after = parse_file(target, repo_root=root)
    in_scope = section_content(after, "goals/in-scope")
    assert in_scope["summary"] == ""
    assert "After list paragraph." in in_scope["body"]
    assert "- Thing one\n- Thing two" in in_scope["body"]
    notes = section_content(after, "notes")
    assert notes["summary"] == "First notes paragraph."
    assert "Follow-up notes." in notes["body"]
    assert "Follow-up notes." not in notes["children"][0]["summary"]


def test_append_after_code_fences_and_inside_appended_fences(tmp_path: Path) -> None:
    root = _setup_project(tmp_path, CODE_TEXT)
    target = "docs/project_context.md"
    before = parse_file(target, repo_root=root)

    receipt = apply_append(
        target,
        "code",
        "Tail paragraph.",
        if_match=before.fingerprint,
        repo_root=root,
    )
    assert receipt["validation"] == "docs-tree"
    after_text = (root / target).read_text(encoding="utf-8")
    assert (
        "## Code\n\n```text\n## Not a heading\ncode body\n```\n\n"
        "Only paragraph after fence.\n\nTail paragraph.\n\n## Other"
    ) in after_text
    after = parse_file(target, repo_root=root)
    assert [section.title for section in after.roots] == ["Code", "Other"]
    assert section_content(after, "code")["summary"] == ""
    assert "## Not a heading" in section_content(after, "code")["body"]

    root2 = _setup_project(tmp_path / "fence-only", FENCE_ONLY_TEXT)
    before2 = parse_file(target, repo_root=root2)
    apply_append(
        target,
        "fence",
        "After fence.",
        if_match=before2.fingerprint,
        repo_root=root2,
    )
    fence_text = (root2 / target).read_text(encoding="utf-8")
    assert (
        "## Fence\n\n```text\nfenced line\n```\n\nAfter fence.\n\n## Next"
    ) in fence_text
    after2 = parse_file(target, repo_root=root2)
    assert [section.title for section in after2.roots] == ["Fence", "Next"]
    assert section_content(after2, "fence")["summary"] == ""

    root3 = _setup_project(tmp_path / "appended-fence", CODE_TEXT)
    before3 = parse_file(target, repo_root=root3)
    block = "Before fence.\n\n```text\n## not a heading\n```\n\nAfter fence."
    receipt3 = apply_append(
        target,
        "other",
        block,
        if_match=before3.fingerprint,
        repo_root=root3,
    )
    assert receipt3["validation"] == "docs-tree"
    after3 = parse_file(target, repo_root=root3)
    assert [section.title for section in after3.roots] == ["Code", "Other"]
    other = section_content(after3, "other")
    assert other["summary"] == "Other paragraph."
    assert "## not a heading" in other["body"]
    assert "After fence." in other["body"]


def test_rejects_headings_empty_text_and_unbalanced_fences(tmp_path: Path) -> None:
    root = _setup_project(tmp_path, CODE_TEXT)
    target = "docs/project_context.md"
    before = _fingerprint(root)

    for bad_text in (
        "A paragraph.\n\n## Sneaky section\n\nText.",
        "# Sneaky H1",
        "## Empty heading",
    ):
        with pytest.raises(InvalidAppendTextError, match="ATX headings"):
            preview_append(
                target,
                "code",
                bad_text,
                if_match=before,
                repo_root=root,
            )
    for bad_text in ("", "   \n\n  ", "\n"):
        with pytest.raises(InvalidAppendTextError, match="non-empty paragraph"):
            preview_append(
                target,
                "code",
                bad_text,
                if_match=before,
                repo_root=root,
            )
    with pytest.raises(InvalidAppendTextError, match="fenced code block"):
        preview_append(
            target,
            "code",
            "```text\nunclosed",
            if_match=before,
            repo_root=root,
        )
    assert (root / target).read_text(encoding="utf-8") == CODE_TEXT

    broken_root = _setup_project(
        tmp_path / "broken",
        CODE_TEXT + "\n## Broken\n\n```text\nunclosed fence\n",
    )
    broken_before = _fingerprint(broken_root)
    with pytest.raises(InvalidAppendTextError, match="unclosed fenced code"):
        preview_append(
            target,
            "broken",
            "Cannot append inside code.",
            if_match=broken_before,
            repo_root=broken_root,
        )
    with pytest.raises(InvalidAppendTextError, match="unclosed fenced code"):
        apply_append(
            target,
            "broken",
            "Cannot append inside code.",
            if_match=broken_before,
            repo_root=broken_root,
        )


def test_fingerprint_is_required_and_mismatch_writes_nothing(
    tmp_path: Path,
) -> None:
    root = _setup_project(tmp_path)
    target = "docs/project_context.md"
    actual = _fingerprint(root)
    wrong = "sha256:" + "0" * 16

    with pytest.raises(FingerprintMismatchError, match="fingerprint mismatch") as info:
        preview_append(
            target,
            "1.2",
            "Stale numeric handle.",
            if_match=wrong,
            repo_root=root,
        )
    assert info.value.expected == wrong
    assert info.value.actual == actual
    with pytest.raises(FingerprintMismatchError, match="fingerprint mismatch"):
        apply_append(
            target,
            "goals/out-of-scope",
            "Stale apply.",
            if_match=wrong,
            repo_root=root,
        )
    with pytest.raises(EditError, match="non-empty document fingerprint"):
        preview_append(
            target,
            "goals/out-of-scope",
            "No fingerprint.",
            if_match="  ",
            repo_root=root,
        )
    assert (root / target).read_text(encoding="utf-8") == PROJECT_TEXT

    apply_append(
        target,
        "goals/out-of-scope",
        "First edit.",
        if_match=actual,
        repo_root=root,
    )
    with pytest.raises(FingerprintMismatchError, match="fingerprint mismatch"):
        apply_append(
            target,
            "goals/out-of-scope",
            "Second edit with stale handle.",
            if_match=actual,
            repo_root=root,
        )
    assert "Second edit with stale handle." not in (root / target).read_text(
        encoding="utf-8"
    )


def test_apply_rolls_back_on_tree_validation_failure(tmp_path: Path) -> None:
    root = _setup_project(tmp_path)
    target = "docs/project_context.md"
    before = parse_file(target, repo_root=root)
    preview = preview_append(
        target,
        "notes/detail",
        BROKEN_LINK,
        if_match=before.fingerprint,
        repo_root=root,
    )
    assert preview["new_fingerprint"] != before.fingerprint

    with pytest.raises(DocumentationError, match="link target not found"):
        apply_append(
            target,
            "notes/detail",
            BROKEN_LINK,
            if_match=before.fingerprint,
            repo_root=root,
        )
    after_text = (root / target).read_text(encoding="utf-8")
    assert after_text == PROJECT_TEXT
    assert parse_file(target, repo_root=root).fingerprint == before.fingerprint
    assert [path.name for path in (root / "docs").iterdir()] == [
        "project_context.md"
    ]
    load_documentation(root / "docs", repo_root=root)


def test_non_record_targets_append_safely_and_preserve_frontmatter(
    tmp_path: Path,
) -> None:
    root = tmp_path
    scratch = _write(root, "docs/scratch.md", SCRATCH_TEXT)
    before = parse_file("docs/scratch.md", repo_root=root)
    receipt = apply_append(
        "docs/scratch.md",
        "notes",
        "Appended note.",
        if_match=before.fingerprint,
        repo_root=root,
    )
    assert receipt["validation"] == "structural"
    assert receipt["written"] is True
    scratch_after = scratch.read_text(encoding="utf-8")
    assert scratch_after == SCRATCH_TEXT + "\nAppended note.\n"
    assert parse_file("docs/scratch.md", repo_root=root).file_summary == ""

    raw = _write(root, "docs/raw.md", RAW_FRONTMATTER_TEXT)
    before_raw = parse_file("docs/raw.md", repo_root=root)
    receipt_raw = apply_append(
        "docs/raw.md",
        "notes",
        "Second note.",
        if_match=before_raw.fingerprint,
        repo_root=root,
    )
    assert receipt_raw["validation"] == "structural"
    raw_after = raw.read_text(encoding="utf-8")
    assert raw_after.startswith(RAW_FRONTMATTER_TEXT.split("\n---\n")[0] + "\n---\n")
    assert split_frontmatter(raw_after, path=raw)[0] == split_frontmatter(
        RAW_FRONTMATTER_TEXT, path=raw
    )[0]
    assert "Body text.\n\nSecond note.\n" in raw_after

    outside_text = (
        PROJECT_TEXT.replace("id: project", "id: outside-record")
        .replace("aliases: [project]", "aliases: [outside-record]")
        .replace("## Notes", "## Notes\n\nExtra.")
    )
    recognized_outside = _write(root, "notes/record.md", outside_text)
    before_outside = parse_file("notes/record.md", repo_root=root)
    receipt_outside = apply_append(
        "notes/record.md",
        "notes",
        "Outside docs tree.",
        if_match=before_outside.fingerprint,
        repo_root=root,
    )
    assert receipt_outside["validation"] == "structural"
    outside_after = recognized_outside.read_text(encoding="utf-8")
    assert "Outside docs tree." in outside_after
    assert outside_after.startswith(outside_text.split("\n---\n")[0] + "\n---\n")


def test_numeric_and_prefix_handles_report_stable_slug_paths(tmp_path: Path) -> None:
    root = _setup_project(tmp_path)
    target = "docs/project_context.md"
    before = _fingerprint(root)

    numeric = preview_append(
        target,
        "1.2",
        "Via handle.",
        if_match=before,
        repo_root=root,
    )
    prefix = preview_append(
        target,
        "o",
        "Via handle.",
        if_match=before,
        repo_root=root,
        parent="g",
    )
    for receipt in (numeric, prefix):
        assert receipt["section"] == "goals/out-of-scope"
        assert receipt["numeric_path"] == "1.2"
        assert receipt["title"] == "Out of scope"
    assert numeric["new_fingerprint"] == prefix["new_fingerprint"]
    assert numeric["insertion_line"] == prefix["insertion_line"]

    applied = apply_append(
        target,
        "1.2",
        "Via handle.",
        if_match=before,
        repo_root=root,
    )
    assert applied["section"] == "goals/out-of-scope"


def test_escaping_git_paths_and_missing_targets_are_rejected(
    tmp_path: Path,
) -> None:
    root = tmp_path / "repo"
    _write(root, "docs/project_context.md", PROJECT_TEXT)
    outside = _write(tmp_path, "outside.md", "## Notes\n\nOutside.\n")
    before = _fingerprint(root)

    with pytest.raises(PathOutsideRootError, match="leaves the repository root"):
        preview_append(
            "../outside.md",
            "notes",
            "Nope.",
            if_match=before,
            repo_root=root,
        )
    assert outside.read_text(encoding="utf-8") == "## Notes\n\nOutside.\n"

    git_note = _write(root, ".git/notes.md", "## Notes\n\nBody.\n")
    git_before = parse_file(".git/notes.md", repo_root=root)
    with pytest.raises(EditError, match="Git metadata"):
        preview_append(
            ".git/notes.md",
            "notes",
            "Nope.",
            if_match=git_before.fingerprint,
            repo_root=root,
        )
    with pytest.raises(EditError, match="Git metadata"):
        apply_append(
            ".git/notes.md",
            "notes",
            "Nope.",
            if_match=git_before.fingerprint,
            repo_root=root,
        )
    assert git_note.read_text(encoding="utf-8") == "## Notes\n\nBody.\n"

    with pytest.raises(EditError, match="target file does not exist"):
        preview_append(
            "docs/missing.md",
            "notes",
            "Nope.",
            if_match=before,
            repo_root=root,
        )
    with pytest.raises(EditError, match="docs_root leaves the repository root"):
        apply_append(
            "docs/project_context.md",
            "notes",
            "Nope.",
            if_match=before,
            repo_root=root,
            docs_root="../elsewhere",
        )
