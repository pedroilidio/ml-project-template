from __future__ import annotations

from pathlib import Path

import pytest

from method_docs import parse_document_file

_TEMPLATES = Path(__file__).resolve().parents[2] / "assets" / "templates"


@pytest.mark.parametrize(
    ("filename", "document_type"),
    [
        ("experiment.md", "experiment"),
        ("literature-positioning.md", "literature_positioning"),
        ("method-motivation.md", "method_motivation"),
        ("method-results.md", "method_results"),
        ("method-revision.md", "method_revision"),
        ("method-unit.md", "method_unit"),
        ("project-context.md", "project_context"),
        ("revision-report.md", "revision_report"),
    ],
)
def test_template_parses(filename: str, document_type: str) -> None:
    document = parse_document_file(_TEMPLATES / filename)

    assert document.metadata.type == document_type
