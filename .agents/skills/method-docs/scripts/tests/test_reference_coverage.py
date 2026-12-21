from __future__ import annotations

import re
from dataclasses import fields, is_dataclass
from pathlib import Path

import method_docs.models as models

_REFERENCES = {
    "DocumentHeader": "common-fields.md",
    "ProjectContext": "common-fields.md",
    "MethodNote": "method-motivation.md",
    "MethodUnit": "method-unit.md",
    "MethodMotivation": "method-motivation.md",
    "LiteraturePositioning": "literature-positioning.md",
    "MethodResults": "method-results.md",
    "MethodChange": "method-change.md",
    "ChangeReport": "change-report.md",
    "Experiment": "experiment.md",
    "ExperimentBrief": "method-change.md",
    "ClaimItem": "method-motivation.md",
    "ReviewSummary": "review-sections.md",
    "CodeReference": "method-unit.md",
    "ClaimStatusEvent": "common-fields.md",
    "ExperimentStatusEvent": "common-fields.md",
    "ChangeStatusEvent": "common-fields.md",
    "VersionManifest": "versions.md",
    "VersionEntry": "versions.md",
    "VersionReview": "versions.md",
    "AdvisoryCheck": "versions.md",
}


def _dataclass_fields(name: str) -> set[str]:
    return {field.name for field in fields(getattr(models, name))}


def test_model_fields_are_named_in_reference_pages() -> None:
    references_dir = Path(__file__).resolve().parents[2] / "references"
    common = _dataclass_fields("DocumentHeader")
    for name, filename in _REFERENCES.items():
        assert name in models.__all__
        cls = getattr(models, name)
        assert is_dataclass(cls)
        text = (references_dir / filename).read_text(encoding="utf-8")
        for field_name in _dataclass_fields(name):
            if field_name in common and name != "DocumentHeader":
                text_to_check = (references_dir / "common-fields.md").read_text(
                    encoding="utf-8"
                )
            else:
                text_to_check = text
            assert re.search(rf"\b{re.escape(field_name)}\b", text_to_check), (
                f"{name}.{field_name} is not named in {filename}"
            )
