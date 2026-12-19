from __future__ import annotations

import re
from pathlib import Path

_LINK = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")
_FENCE = re.compile(r"^```.*?^```\s*$", flags=re.MULTILINE | re.DOTALL)


def test_local_markdown_links_resolve() -> None:
    repo = Path(__file__).resolve().parents[5]
    paths = [
        repo / "README.md",
        repo / "AGENTS.md",
        *sorted((repo / "docs").rglob("*.md")),
        *sorted((repo / ".agents/skills").rglob("*.md")),
    ]
    missing: list[tuple[Path, str]] = []
    for path in paths:
        text = _FENCE.sub("", path.read_text(encoding="utf-8"))
        for match in _LINK.finditer(text):
            target = match.group(1).split("#", 1)[0].strip()
            if not target or "://" in target or target.startswith("mailto:"):
                continue
            if not (path.parent / target).resolve().exists():
                missing.append((path, target))
    assert not missing, "\n".join(f"{path}: {target}" for path, target in missing)
