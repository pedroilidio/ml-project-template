from __future__ import annotations

import re
from pathlib import Path
from urllib.parse import unquote

import pytest
import yaml

from method_docs.migration import (
    PRIMARY_DECISION_MARKER,
    MigrationError,
    apply_migration,
    migrate_method_docs,
    plan_migration,
    render_migration_report,
)


def _write(root: Path, relative: str, frontmatter: str, body: str) -> Path:
    path = root / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        f"---\n{frontmatter.strip()}\n---\n{body}",
        encoding="utf-8",
    )
    return path


def _parse(path: Path) -> tuple[dict[str, object], str]:
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines(keepends=True)
    assert lines[0].strip() == "---"
    closing = next(index for index in range(1, len(lines)) if lines[index].strip() == "---")
    metadata = yaml.safe_load("".join(lines[1:closing]))
    assert isinstance(metadata, dict)
    return metadata, "".join(lines[closing + 1 :])


def _raw_frontmatter(path: Path) -> str:
    lines = path.read_text(encoding="utf-8").splitlines(keepends=True)
    closing = next(index for index in range(1, len(lines)) if lines[index].strip() == "---")
    return "".join(lines[1:closing])


def _link_targets(text: str) -> list[str]:
    targets: list[str] = []
    for match in re.finditer(r"!?\[[^\]]*\]\(([^)\n]+)\)", text):
        raw = match.group(1).strip()
        if raw.startswith("<") and ">" in raw:
            target = raw[1 : raw.index(">")]
        else:
            target = raw.split()[0] if raw.split() else ""
        if not target or target.startswith("#") or target.startswith("/"):
            continue
        if re.match(r"^[A-Za-z][A-Za-z0-9+.-]*:", target):
            continue
        targets.append(unquote(target.split("#", 1)[0].split("?", 1)[0]))
    return targets


def _assert_links_resolve(path: Path) -> None:
    for target in _link_targets(path.read_text(encoding="utf-8")):
        assert (path.parent / target).resolve().exists(), (
            f"broken link {target!r} in {path}"
        )


def _snapshot(root: Path) -> dict[str, bytes]:
    return {
        path.relative_to(root).as_posix(): path.read_bytes()
        for path in sorted(root.rglob("*"))
        if path.is_file()
    }


def _top_level_tree(root: Path) -> None:
    _write(
        root,
        "docs/methods/example/description.md",
        """
id: method-example
type: method_unit
title: Example method
created: 2026-01-01T00:00:00+00:00
aliases: [method-example]
kind: method
current_revision: revision-example
""",
        "# Example method\n\n"
        "Read the [revision](../../revisions/revision-example/revision.md) and the\n"
        "[experiment notes](../../experiments/exp-example.md).\n",
    )
    _write(
        root,
        "docs/revisions/revision-example/revision.md",
        """
id: revision-example
type: method_revision
title: Example revision
created: 2026-01-01T00:00:00+00:00
aliases: [revision-example]
methods: [method-example]
status: proposed
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: proposed
experiment_briefs:
  - id: exp-example
    title: Example experiment
    claims: [claim-example]
    question: Does the example work?
    expected_evidence: A comparison against the baseline.
# pre_approval_review:
#   reviewer: independent-subagent
#   verdict: ready | revise
#   reviewed_at: 2026-01-01T00:00:00+00:00
""",
        "# Method revision\n\n"
        "Body prose for [report](report.md), "
        "[experiment](../../experiments/exp-example.md),\n"
        "and [method](../../methods/example/description.md).\n",
    )
    _write(
        root,
        "docs/revisions/revision-example/report.md",
        """
id: revision-report-example
type: revision_report
title: Example revision report
created: 2026-01-02T00:00:00+00:00
aliases: [revision-report-example]
revision: revision-example
# finalization_review:
#   reviewer: independent-subagent
#   verdict: ready | revise
#   reviewed_at: 2026-01-02T00:00:00+00:00
""",
        "# Revision report\n\n"
        "Report prose preserved. See "
        "[experiment](../../experiments/exp-example.md)\n"
        "and [revision](revision.md).\n",
    )
    _write(
        root,
        "docs/experiments/exp-example.md",
        """
id: exp-example
type: experiment
title: Example experiment
created: 2026-01-01T00:00:00+00:00
aliases: [exp-example]
revision: revision-example
status: designing
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: designing
""",
        "Experiment prose. See "
        "[revision](../revisions/revision-example/revision.md).\n",
    )
    (root / "docs/README.md").write_text(
        "# Docs\n\n[revision](revisions/revision-example/revision.md)\n",
        encoding="utf-8",
    )


def _nested_tree(root: Path) -> None:
    _write(
        root,
        "docs/methods/example/description.md",
        """
id: method-example
type: method_unit
title: Example method
created: 2026-01-01T00:00:00+00:00
aliases: [method-example]
kind: method
current_revision: revision-nested
""",
        "# Example method\n\n"
        "See [revision](revisions/revision-nested/revision.md) and "
        "[history](revisions/revision-nested/).\n",
    )
    _write(
        root,
        "docs/methods/example/revisions/revision-nested/revision.md",
        """
id: revision-nested
type: method_revision
title: Nested revision
created: 2026-01-01T00:00:00+00:00
aliases: [revision-nested]
methods: [method-example]
status: proposed
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: proposed
experiment_briefs:
  - id: exp-nested
    title: Nested experiment
    claims: [claim-nested]
    question: Does the nested example work?
    expected_evidence: A comparison against the baseline.
""",
        "# Nested revision\n\n"
        "See [method](../../description.md), "
        "[experiment](../../../../experiments/exp-nested.md),\n"
        "and [report](report.md).\n",
    )
    _write(
        root,
        "docs/methods/example/revisions/revision-nested/report.md",
        """
id: revision-report-nested
type: revision_report
title: Nested revision report
created: 2026-01-02T00:00:00+00:00
aliases: [revision-report-nested]
revision: revision-nested
""",
        "See [method](../../description.md) and "
        "[experiment](../../../../experiments/exp-nested.md).\n",
    )
    _write(
        root,
        "docs/experiments/exp-nested.md",
        """
id: exp-nested
type: experiment
title: Nested experiment
created: 2026-01-01T00:00:00+00:00
aliases: [exp-nested]
revision: revision-nested
status: designing
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: designing
""",
        "See [revision](../methods/example/revisions/revision-nested/revision.md).\n",
    )


def test_dry_run_lists_moves_without_writing(tmp_path: Path) -> None:
    _top_level_tree(tmp_path)
    before = _snapshot(tmp_path)

    result = migrate_method_docs(tmp_path)

    assert not result.applied
    assert result.moved == ()
    assert result.updated == ()
    assert result.removed_directories == ()
    assert result.plan.has_changes
    assert _snapshot(tmp_path) == before

    sources = {move.source for move in result.plan.moves}
    assert sources == {
        tmp_path / "docs/revisions/revision-example/revision.md",
        tmp_path / "docs/revisions/revision-example/report.md",
    }
    report = render_migration_report(result)
    assert "dry run (no files written)" in report
    assert "docs/revisions/revision-example/revision.md -> " in report
    assert "docs/changes/revision-example/change.md" in report
    assert "Dry run only" in report


def test_apply_converts_top_level_records_and_preserves_content(tmp_path: Path) -> None:
    _top_level_tree(tmp_path)
    original_change_body = _parse(
        tmp_path / "docs/revisions/revision-example/revision.md"
    )[1]
    original_report_body = _parse(
        tmp_path / "docs/revisions/revision-example/report.md"
    )[1]

    plan = plan_migration(tmp_path)
    result = apply_migration(plan)

    assert result.applied
    assert result.changed
    assert result.removed_directories == (
        tmp_path / "docs/revisions/revision-example",
        tmp_path / "docs/revisions",
    )
    assert not (tmp_path / "docs/revisions").exists()

    change_path = tmp_path / "docs/changes/revision-example/change.md"
    report_path = tmp_path / "docs/changes/revision-example/report.md"
    assert change_path.is_file()
    assert report_path.is_file()

    change, change_body = _parse(change_path)
    assert change["type"] == "method_change"
    assert change["id"] == "revision-example"
    assert change["title"] == "Example revision"
    assert change["aliases"] == ["revision-example"]
    assert change["methods"] == ["method-example"]
    assert change["status"] == "proposed"
    assert [event["status"] for event in change["status_history"]] == ["proposed"]
    assert change["experiment_briefs"] == [
        {
            "id": "exp-example",
            "title": "Example experiment",
            "claims": ["claim-example"],
            "question": "Does the example work?",
            "expected_evidence": "A comparison against the baseline.",
        }
    ]
    assert change["primary_claim"] == "claim-example"
    assert change["secondary_claims"] == []
    assert "primary_decision" not in change
    assert "current_revision" not in change
    assert "summary" not in change
    assert change_body == original_change_body
    assert "# pre_approval_review:" in _raw_frontmatter(change_path)
    assert not list(tmp_path.rglob("versions.yaml"))

    report, report_body = _parse(report_path)
    assert report["type"] == "change_report"
    assert report["id"] == "revision-report-example"
    assert report["change"] == "revision-example"
    assert "revision" not in report
    assert report_body == original_report_body.replace(
        "(revision.md)",
        "(change.md)",
    )
    assert "Report prose preserved." in report_body
    assert "# finalization_review:" in _raw_frontmatter(report_path)

    description_path = tmp_path / "docs/methods/example/description.md"
    description, description_body = _parse(description_path)
    assert description["current_change"] == "revision-example"
    assert "current_revision" not in description
    assert "experiment notes" in description_body
    assert "(../../changes/revision-example/change.md)" in description_body

    experiment_path = tmp_path / "docs/experiments/exp-example.md"
    experiment, experiment_body = _parse(experiment_path)
    assert experiment["change"] == "revision-example"
    assert "revision" not in experiment
    assert "(../changes/revision-example/change.md)" in experiment_body

    readme = tmp_path / "docs/README.md"
    assert "(changes/revision-example/change.md)" in readme.read_text(encoding="utf-8")

    for path in (
        change_path,
        report_path,
        description_path,
        experiment_path,
        readme,
    ):
        _assert_links_resolve(path)


def test_multiple_or_absent_claims_use_migration_marker(tmp_path: Path) -> None:
    _write(
        tmp_path,
        "docs/revisions/revision-multi/revision.md",
        """
id: revision-multi
type: method_revision
title: Multi claim revision
created: 2026-01-01T00:00:00+00:00
aliases: [revision-multi]
methods: [method-example]
status: proposed
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: proposed
experiment_briefs:
  - id: exp-one
    title: First experiment
    claims: [claim-a]
    question: First question?
    expected_evidence: First evidence.
  - id: exp-two
    title: Second experiment
    claims: [claim-b, claim-a]
    question: Second question?
    expected_evidence: Second evidence.
""",
        "Multiple claim body.\n",
    )
    _write(
        tmp_path,
        "docs/revisions/revision-empty/revision.md",
        """
id: revision-empty
type: method_revision
title: No brief revision
created: 2026-01-01T00:00:00+00:00
aliases: [revision-empty]
methods: [method-example]
status: proposed
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: proposed
experiment_briefs: []
""",
        "No claim body.\n",
    )

    migrate_method_docs(tmp_path, apply=True)

    multi, _ = _parse(tmp_path / "docs/changes/revision-multi/change.md")
    assert multi["primary_decision"] == PRIMARY_DECISION_MARKER
    assert "primary_claim" not in multi
    assert multi["secondary_claims"] == ["claim-a", "claim-b"]

    empty, _ = _parse(tmp_path / "docs/changes/revision-empty/change.md")
    assert empty["primary_decision"] == PRIMARY_DECISION_MARKER
    assert "primary_claim" not in empty
    assert empty["secondary_claims"] == []


def test_nested_old_paths_move_to_canonical_layout_and_adjust_links(
    tmp_path: Path,
) -> None:
    _nested_tree(tmp_path)
    for relative in (
        "docs/methods/example/description.md",
        "docs/methods/example/revisions/revision-nested/revision.md",
        "docs/methods/example/revisions/revision-nested/report.md",
        "docs/experiments/exp-nested.md",
    ):
        _assert_links_resolve(tmp_path / relative)

    result = migrate_method_docs(tmp_path, apply=True)

    assert result.applied
    assert not (tmp_path / "docs/methods/example/revisions").exists()
    assert (tmp_path / "docs/methods/example/description.md").is_file()

    change_path = tmp_path / "docs/changes/revision-nested/change.md"
    report_path = tmp_path / "docs/changes/revision-nested/report.md"
    assert change_path.is_file()
    assert report_path.is_file()

    change, change_body = _parse(change_path)
    assert change["type"] == "method_change"
    assert change["id"] == "revision-nested"
    assert change["primary_claim"] == "claim-nested"
    assert "(../../methods/example/description.md)" in change_body
    assert "(../../experiments/exp-nested.md)" in change_body
    assert "(report.md)" in change_body

    report, report_body = _parse(report_path)
    assert report["type"] == "change_report"
    assert report["change"] == "revision-nested"
    assert "(../../methods/example/description.md)" in report_body
    assert "(../../experiments/exp-nested.md)" in report_body

    description_path = tmp_path / "docs/methods/example/description.md"
    description, description_body = _parse(description_path)
    assert description["current_change"] == "revision-nested"
    assert "(../../changes/revision-nested/change.md)" in description_body
    assert "(../../changes/revision-nested/)" in description_body

    experiment_path = tmp_path / "docs/experiments/exp-nested.md"
    experiment, experiment_body = _parse(experiment_path)
    assert experiment["change"] == "revision-nested"
    assert "(../changes/revision-nested/change.md)" in experiment_body

    for path in (change_path, report_path, description_path, experiment_path):
        _assert_links_resolve(path)


def test_migration_is_idempotent_and_reports_already_converted(tmp_path: Path) -> None:
    _top_level_tree(tmp_path)
    first = migrate_method_docs(tmp_path, apply=True)
    assert first.applied
    after_first = _snapshot(tmp_path)

    second = migrate_method_docs(tmp_path, apply=True)

    assert second.applied
    assert not second.plan.has_changes
    assert second.moved == ()
    assert second.updated == ()
    assert second.removed_directories == ()
    assert second.plan.already_converted == (
        tmp_path / "docs/changes/revision-example/change.md",
        tmp_path / "docs/changes/revision-example/report.md",
    )
    assert _snapshot(tmp_path) == after_first
    report = render_migration_report(second)
    assert "Already converted: 2" in report
    assert "No changes were necessary." in report

    dry_again = migrate_method_docs(tmp_path)
    assert not dry_again.plan.has_changes
    assert dry_again.plan.already_converted == second.plan.already_converted


def test_existing_converted_records_are_left_untouched(tmp_path: Path) -> None:
    existing_change = _write(
        tmp_path,
        "docs/changes/existing/change.md",
        """
id: existing
type: method_change
title: Existing change
created: 2026-01-01T00:00:00+00:00
aliases: [existing]
methods: [method-example]
primary_claim: claim-existing
secondary_claims: []
status: proposed
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: proposed
""",
        "Existing body.\n",
    )
    existing_report = _write(
        tmp_path,
        "docs/changes/existing/report.md",
        """
id: change-report-existing
type: change_report
title: Existing report
created: 2026-01-02T00:00:00+00:00
aliases: [change-report-existing]
change: existing
""",
        "Existing report body.\n",
    )
    _write(
        tmp_path,
        "docs/revisions/revision-old/revision.md",
        """
id: revision-old
type: method_revision
title: Old revision
created: 2026-01-01T00:00:00+00:00
aliases: [revision-old]
methods: [method-example]
status: proposed
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: proposed
experiment_briefs:
  - id: exp-old
    title: Old experiment
    claims: [claim-old]
    question: Old question?
    expected_evidence: Old evidence.
""",
        "Old body.\n",
    )
    existing_bytes = (existing_change.read_bytes(), existing_report.read_bytes())

    result = migrate_method_docs(tmp_path, apply=True)

    assert result.applied
    assert (existing_change.read_bytes(), existing_report.read_bytes()) == existing_bytes
    assert (tmp_path / "docs/changes/existing/change.md") in result.plan.already_converted
    assert (tmp_path / "docs/changes/existing/report.md") in result.plan.already_converted
    migrated, _ = _parse(tmp_path / "docs/changes/revision-old/change.md")
    assert migrated["type"] == "method_change"
    assert migrated["primary_claim"] == "claim-old"
    assert not (tmp_path / "docs/revisions").exists()


def test_destination_collision_is_rejected_without_writes(tmp_path: Path) -> None:
    _write(
        tmp_path,
        "docs/revisions/revision-example/revision.md",
        """
id: revision-example
type: method_revision
title: Old revision
created: 2026-01-01T00:00:00+00:00
aliases: [revision-example]
methods: [method-example]
status: proposed
status_history:
  - at: 2026-01-01T00:00:00+00:00
    status: proposed
experiment_briefs:
  - id: exp-example
    title: Example experiment
    claims: [claim-example]
    question: Question?
    expected_evidence: Evidence.
""",
        "Old body.\n",
    )
    blocker = tmp_path / "docs/changes/revision-example/change.md"
    blocker.parent.mkdir(parents=True, exist_ok=True)
    blocker.write_text("Existing file blocks the destination.\n", encoding="utf-8")
    before = _snapshot(tmp_path)

    with pytest.raises(MigrationError, match="destination already exists"):
        migrate_method_docs(tmp_path, apply=True)

    assert _snapshot(tmp_path) == before
