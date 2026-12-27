from __future__ import annotations

from pathlib import Path

import yaml

SKILLS_ROOT = Path(__file__).resolve().parents[1] / ".agents" / "skills"


def test_skill_frontmatter_is_valid_yaml() -> None:
    paths = sorted(SKILLS_ROOT.glob("*/SKILL.md"))
    assert paths
    for path in paths:
        text = path.read_text(encoding="utf-8")
        assert text.startswith("---\n"), path
        end = text.find("\n---\n", 4)
        assert end != -1, path
        metadata = yaml.safe_load(text[4:end])
        assert isinstance(metadata, dict), path
        assert metadata.get("name") == path.parent.name, path
        description = metadata.get("description")
        assert isinstance(description, str) and description.strip(), path
