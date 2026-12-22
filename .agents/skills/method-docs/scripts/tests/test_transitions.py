from __future__ import annotations

import json
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pytest
import yaml
from test_loader import _build_valid_tree

import method_docs.transitions as transitions
from method_docs import DocumentationError, load_documentation, split_frontmatter
from method_docs.cli import main


def _proposed_tree(
    tmp_path: Path,
    *,
    header_verdict: str | None = "ready",
    version_reviews: list[dict[str, Any]] | None = None,
    manifest: bool = True,
) -> Path:
    """Build a valid proposed change with a candidate version and no experiments."""

    docs = _build_valid_tree(tmp_path)
    change_dir = docs / "changes/change-example"
    change_dir.mkdir(parents=True, exist_ok=True)
    old_dir = docs / "methods/method-example/changes/change-example"
    shutil.move(str(old_dir / "change.md"), str(change_dir / "change.md"))
    shutil.rmtree(old_dir)
    (docs / "experiments/exp-example.md").unlink()
    shutil.rmtree(tmp_path / "reports/exp-example", ignore_errors=True)

    motivation = docs / "methods/method-example/motivation.md"
    frontmatter, body = split_frontmatter(
        motivation.read_text(encoding="utf-8"),
        path=motivation,
    )
    frontmatter["items"][0].update(
        status="open",
        evidence="none",
        status_history=[
            {
                "at": "2026-01-01T10:00:00+01:00",
                "status": "open",
                "evidence": "none",
            }
        ],
    )
    motivation.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    method = docs / "methods/method-example/description.md"
    frontmatter, body = split_frontmatter(
        method.read_text(encoding="utf-8"),
        path=method,
    )
    for key in ("current_change", "current_version"):
        frontmatter.pop(key, None)
    method.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    change = change_dir / "change.md"
    frontmatter, body = split_frontmatter(
        change.read_text(encoding="utf-8"),
        path=change,
    )
    frontmatter["status"] = "proposed"
    frontmatter["status_history"] = [
        {"at": "2026-01-01T10:00:00+01:00", "status": "proposed"}
    ]
    if header_verdict is None:
        frontmatter.pop("pre_approval_review", None)
    else:
        frontmatter["pre_approval_review"] = {
            "reviewer": "independent-subagent",
            "verdict": header_verdict,
            "reviewed_at": "2026-01-01T10:30:00+01:00",
        }
    change.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    if manifest:
        reviews = (
            [
                {
                    "gate": "pre-approval",
                    "round": 1,
                    "reviewer": "independent-subagent",
                    "verdict": "ready",
                    "reviewed_at": "2026-01-01T10:30:00+01:00",
                }
            ]
            if version_reviews is None
            else version_reviews
        )
        (change_dir / "versions.yaml").write_text(
            yaml.safe_dump(
                {
                    "change": "change-example",
                    "active_version": "v1",
                    "versions": [
                        {
                            "id": "v1",
                            "commit": "a" * 40,
                            "state": "candidate",
                            "change_class": "method",
                            "summary": "Candidate method version",
                            "created_at": "2026-01-01T10:00:00+01:00",
                            "reviews": reviews,
                        }
                    ],
                },
                sort_keys=False,
            ),
            encoding="utf-8",
        )
    return tmp_path


def _approved_at(day: int) -> datetime:
    return datetime(2026, 1, day, 12, 0, tzinfo=timezone(timedelta(hours=1)))


def _run(repo: Path, *args: str) -> int:
    return main(["--repo-root", str(repo), *args])


def test_approve_records_the_user_gate_without_moving_the_current_view(
    tmp_path: Path,
) -> None:
    _proposed_tree(tmp_path)
    method_before = (tmp_path / "docs/methods/method-example/description.md").read_text(
        encoding="utf-8"
    )

    receipt = transitions.approve_change(
        tmp_path,
        "change-example",
        version_id="v1",
        note="Approved by the user in a test.",
        now=_approved_at(2),
    )

    assert receipt["written"] is True
    assert receipt["to_status"] == "approved"
    assert receipt["status_event"]["status"] == "approved"
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    changed = index.by_id["change-example"].metadata
    version = index.version_manifests["change-example"].manifest.versions[0]
    assert changed.status == "approved"
    assert changed.status_history[-1].status == "approved"
    assert changed.status_history[-1].note == "Approved by the user in a test."
    assert version.state == "approved"
    assert version.approved_at == _approved_at(2)
    assert (
        tmp_path / "docs/methods/method-example/description.md"
    ).read_text(encoding="utf-8") == method_before


def test_approval_is_idempotent(tmp_path: Path) -> None:
    _proposed_tree(tmp_path)
    transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))
    change_path = tmp_path / "docs/changes/change-example/change.md"
    before = change_path.read_text(encoding="utf-8")

    receipt = transitions.approve_change(tmp_path, "change-example", now=_approved_at(3))

    assert receipt["already_approved"] is True
    assert receipt["written"] is False
    assert change_path.read_text(encoding="utf-8") == before
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    history = index.by_id["change-example"].metadata.status_history
    assert [event.status for event in history] == ["proposed", "approved"]


def test_dry_run_plans_the_approval_without_writing(tmp_path: Path) -> None:
    _proposed_tree(tmp_path)
    change_path = tmp_path / "docs/changes/change-example/change.md"
    manifest_path = tmp_path / "docs/changes/change-example/versions.yaml"
    change_before = change_path.read_text(encoding="utf-8")
    manifest_before = manifest_path.read_text(encoding="utf-8")

    receipt = transitions.approve_change(
        tmp_path,
        "change-example",
        dry_run=True,
        now=_approved_at(2),
    )

    assert receipt["dry_run"] is True
    assert receipt["written"] is False
    assert receipt["validation"] == "planned"
    assert change_path.read_text(encoding="utf-8") == change_before
    assert manifest_path.read_text(encoding="utf-8") == manifest_before


@pytest.mark.parametrize(
    ("header_verdict", "version_reviews", "expected"),
    [
        ("revise", None, "pre-approval review summary is 'revise'"),
        ("ready", [], "has no pre-approval review"),
        (
            "ready",
            [
                {
                    "gate": "pre-approval",
                    "round": 1,
                    "reviewer": "independent-subagent",
                    "verdict": "ready",
                    "reviewed_at": "2026-01-01T10:30:00+01:00",
                },
                {
                    "gate": "pre-approval",
                    "round": 2,
                    "reviewer": "independent-subagent",
                    "verdict": "revise",
                    "reviewed_at": "2026-01-01T11:00:00+01:00",
                },
            ],
            "latest pre-approval review verdict of 'revise'",
        ),
    ],
)
def test_approve_requires_a_ready_review(
    tmp_path: Path,
    header_verdict: str,
    version_reviews: list[dict[str, Any]] | None,
    expected: str,
) -> None:
    _proposed_tree(
        tmp_path,
        header_verdict=header_verdict,
        version_reviews=version_reviews,
    )
    change_path = tmp_path / "docs/changes/change-example/change.md"
    before = change_path.read_text(encoding="utf-8")

    with pytest.raises(transitions.TransitionError, match=expected):
        transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))

    assert change_path.read_text(encoding="utf-8") == before


def test_approve_uses_the_latest_ready_version_review(tmp_path: Path) -> None:
    _proposed_tree(
        tmp_path,
        version_reviews=[
            {
                "gate": "pre-approval",
                "round": 1,
                "reviewer": "independent-subagent",
                "verdict": "revise",
                "reviewed_at": "2026-01-01T10:30:00+01:00",
            },
            {
                "gate": "pre-approval",
                "round": 2,
                "reviewer": "independent-subagent",
                "verdict": "ready",
                "reviewed_at": "2026-01-01T11:00:00+01:00",
            },
        ],
    )

    receipt = transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))

    assert receipt["to_status"] == "approved"


def test_approve_requires_the_review_summary_in_the_change(tmp_path: Path) -> None:
    _proposed_tree(tmp_path, header_verdict=None)

    with pytest.raises(
        transitions.TransitionError,
        match="no pre-approval review summary",
    ):
        transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))


def test_approve_requires_a_version_manifest(tmp_path: Path) -> None:
    _proposed_tree(tmp_path, manifest=False)

    with pytest.raises(transitions.TransitionError, match="has no version manifest"):
        transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))


def test_approve_rejects_a_mismatched_version(tmp_path: Path) -> None:
    _proposed_tree(tmp_path)

    with pytest.raises(transitions.TransitionError, match="active version 'v1'"):
        transitions.approve_change(
            tmp_path,
            "change-example",
            version_id="v2",
            now=_approved_at(2),
        )


def test_approve_rolls_back_both_files_when_validation_fails(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _proposed_tree(tmp_path)
    change_path = tmp_path / "docs/changes/change-example/change.md"
    manifest_path = tmp_path / "docs/changes/change-example/versions.yaml"
    change_before = change_path.read_text(encoding="utf-8")
    manifest_before = manifest_path.read_text(encoding="utf-8")
    original = transitions.load_documentation
    calls = 0

    def fail_after_write(*args: Any, **kwargs: Any) -> Any:
        nonlocal calls
        calls += 1
        if calls == 2:
            raise DocumentationError("injected validation failure")
        return original(*args, **kwargs)

    monkeypatch.setattr(transitions, "load_documentation", fail_after_write)

    with pytest.raises(transitions.TransitionError, match="rolled back"):
        transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))

    assert change_path.read_text(encoding="utf-8") == change_before
    assert manifest_path.read_text(encoding="utf-8") == manifest_before


def test_cli_approve_emits_json_and_returns_two_on_rejection(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    _proposed_tree(tmp_path)

    assert (
        _run(
            tmp_path,
            "transition",
            "approve",
            "--change",
            "change-example",
            "--version",
            "v1",
            "--json",
        )
        == 0
    )
    receipt = json.loads(capsys.readouterr().out)
    assert receipt["action"] == "approve"
    assert receipt["written"] is True

    _proposed_tree(tmp_path / "rejected", header_verdict="revise")
    assert (
        _run(
            tmp_path / "rejected",
            "transition",
            "approve",
            "--change",
            "change-example",
        )
        == 2
    )
    captured = capsys.readouterr()
    assert "pre-approval review summary is 'revise'" in captured.err
    assert captured.out == ""


def _mark_implemented(repo: Path) -> None:
    change_path = repo / "docs/changes/change-example/change.md"
    frontmatter, body = split_frontmatter(
        change_path.read_text(encoding="utf-8"),
        path=change_path,
    )
    frontmatter["status"] = "implemented"
    frontmatter["status_history"] = [
        *frontmatter["status_history"],
        {"at": "2026-01-03T12:00:00+01:00", "status": "implemented"},
    ]
    change_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    manifest_path = repo / "docs/changes/change-example/versions.yaml"
    manifest = yaml.safe_load(manifest_path.read_text(encoding="utf-8"))
    manifest["versions"][0]["state"] = "implemented"
    manifest_path.write_text(
        yaml.safe_dump(manifest, sort_keys=False, allow_unicode=True, width=1000),
        encoding="utf-8",
    )


def test_reject_records_a_terminal_decision_and_closes_the_active_version(
    tmp_path: Path,
) -> None:
    _proposed_tree(tmp_path)
    method_before = (tmp_path / "docs/methods/method-example/description.md").read_text(
        encoding="utf-8"
    )

    receipt = transitions.reject_change(
        tmp_path,
        "change-example",
        version_id="v1",
        note="The candidate does not improve the current method.",
        now=_approved_at(2),
    )

    assert receipt["action"] == "reject"
    assert receipt["to_status"] == "rejected"
    assert receipt["from_version_state"] == "candidate"
    assert receipt["to_version_state"] == "rejected"
    assert receipt["status_event"]["note"] == (
        "The candidate does not improve the current method."
    )
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    changed = index.by_id["change-example"].metadata
    version = index.version_manifests["change-example"].manifest.versions[0]
    assert changed.status == "rejected"
    assert changed.status_history[-1].status == "rejected"
    assert version.state == "rejected"
    assert version.approved_at is None
    assert (
        tmp_path / "docs/methods/method-example/description.md"
    ).read_text(encoding="utf-8") == method_before


def test_defer_can_close_an_unversioned_proposal(tmp_path: Path) -> None:
    _proposed_tree(tmp_path, manifest=False)

    receipt = transitions.defer_change(
        tmp_path,
        "change-example",
        note="Waiting for the next data release.",
        now=_approved_at(2),
    )

    assert receipt["action"] == "defer"
    assert receipt["version"] is None
    assert receipt["from_version_state"] is None
    assert receipt["to_version_state"] is None
    assert receipt["files"] == [
        str(tmp_path / "docs/changes/change-example/change.md")
    ]
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    changed = index.by_id["change-example"].metadata
    assert changed.status == "deferred"
    assert changed.status_history[-1].note == "Waiting for the next data release."


def test_rejecting_an_approved_change_keeps_the_approval_history_and_timestamp(
    tmp_path: Path,
) -> None:
    _proposed_tree(tmp_path)
    transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))

    receipt = transitions.reject_change(
        tmp_path,
        "change-example",
        note="The approved candidate is no longer viable.",
        now=_approved_at(3),
    )

    assert receipt["from_status"] == "approved"
    assert receipt["from_version_state"] == "approved"
    assert receipt["to_status"] == "rejected"
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    changed = index.by_id["change-example"].metadata
    version = index.version_manifests["change-example"].manifest.versions[0]
    assert [event.status for event in changed.status_history] == [
        "proposed",
        "approved",
        "rejected",
    ]
    assert version.state == "rejected"
    assert version.approved_at == _approved_at(2)


def test_defer_accepts_an_implemented_change(tmp_path: Path) -> None:
    _proposed_tree(tmp_path)
    transitions.approve_change(tmp_path, "change-example", now=_approved_at(2))
    _mark_implemented(tmp_path)

    receipt = transitions.defer_change(
        tmp_path,
        "change-example",
        note="The experiment design is paused while the method is revisited.",
        now=_approved_at(4),
    )

    assert receipt["from_status"] == "implemented"
    assert receipt["to_status"] == "deferred"
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    version = index.version_manifests["change-example"].manifest.versions[0]
    assert index.by_id["change-example"].metadata.status == "deferred"
    assert version.state == "deferred"
    assert version.approved_at == _approved_at(2)


def test_close_decision_is_idempotent(tmp_path: Path) -> None:
    _proposed_tree(tmp_path)
    transitions.reject_change(
        tmp_path,
        "change-example",
        note="Rejected once.",
        now=_approved_at(2),
    )
    change_path = tmp_path / "docs/changes/change-example/change.md"
    before = change_path.read_text(encoding="utf-8")

    receipt = transitions.reject_change(
        tmp_path,
        "change-example",
        note="Rejected again.",
        now=_approved_at(3),
    )

    assert receipt["already_closed"] is True
    assert receipt["written"] is False
    assert receipt["files"] == []
    assert change_path.read_text(encoding="utf-8") == before
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    history = index.by_id["change-example"].metadata.status_history
    assert [event.status for event in history] == ["proposed", "rejected"]


def test_a_terminal_change_cannot_switch_to_the_other_terminal_state(
    tmp_path: Path,
) -> None:
    _proposed_tree(tmp_path)
    transitions.reject_change(
        tmp_path,
        "change-example",
        note="Rejected.",
        now=_approved_at(2),
    )

    with pytest.raises(
        transitions.TransitionError,
        match="terminal change cannot be changed",
    ):
        transitions.defer_change(
            tmp_path,
            "change-example",
            note="Try to defer.",
            now=_approved_at(3),
        )


def test_close_decision_requires_a_reason(tmp_path: Path) -> None:
    _proposed_tree(tmp_path)

    with pytest.raises(
        transitions.TransitionError,
        match="non-empty reason is required",
    ):
        transitions.reject_change(
            tmp_path,
            "change-example",
            note="   ",
            now=_approved_at(2),
        )


def test_close_dry_run_plans_without_writing(tmp_path: Path) -> None:
    _proposed_tree(tmp_path)
    change_path = tmp_path / "docs/changes/change-example/change.md"
    manifest_path = tmp_path / "docs/changes/change-example/versions.yaml"
    change_before = change_path.read_text(encoding="utf-8")
    manifest_before = manifest_path.read_text(encoding="utf-8")

    receipt = transitions.defer_change(
        tmp_path,
        "change-example",
        note="Defer for now.",
        dry_run=True,
        now=_approved_at(2),
    )

    assert receipt["dry_run"] is True
    assert receipt["written"] is False
    assert receipt["validation"] == "planned"
    assert change_path.read_text(encoding="utf-8") == change_before
    assert manifest_path.read_text(encoding="utf-8") == manifest_before


def test_close_rolls_back_the_change_and_manifest_when_validation_fails(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _proposed_tree(tmp_path)
    change_path = tmp_path / "docs/changes/change-example/change.md"
    manifest_path = tmp_path / "docs/changes/change-example/versions.yaml"
    change_before = change_path.read_text(encoding="utf-8")
    manifest_before = manifest_path.read_text(encoding="utf-8")
    original = transitions.load_documentation
    calls = 0

    def fail_after_write(*args: Any, **kwargs: Any) -> Any:
        nonlocal calls
        calls += 1
        if calls == 2:
            raise DocumentationError("injected validation failure")
        return original(*args, **kwargs)

    monkeypatch.setattr(transitions, "load_documentation", fail_after_write)

    with pytest.raises(transitions.TransitionError, match="rolled back"):
        transitions.reject_change(
            tmp_path,
            "change-example",
            note="Rejected.",
            now=_approved_at(2),
        )

    assert change_path.read_text(encoding="utf-8") == change_before
    assert manifest_path.read_text(encoding="utf-8") == manifest_before


def test_cli_reject_emits_json_and_requires_a_reason(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    _proposed_tree(tmp_path)

    assert (
        _run(
            tmp_path,
            "transition",
            "reject",
            "--change",
            "change-example",
            "--version",
            "v1",
            "--note",
            "Rejected through the CLI.",
            "--json",
        )
        == 0
    )
    receipt = json.loads(capsys.readouterr().out)
    assert receipt["action"] == "reject"
    assert receipt["to_status"] == "rejected"
    assert receipt["written"] is True

    _proposed_tree(tmp_path / "missing-reason")
    with pytest.raises(SystemExit) as exit_info:
        _run(
            tmp_path / "missing-reason",
            "transition",
            "defer",
            "--change",
            "change-example",
        )
    captured = capsys.readouterr()
    assert exit_info.value.code == 2
    assert "the following arguments are required: --note" in captured.err
    assert captured.out == ""


def _designing_tree(tmp_path: Path) -> Path:
    docs = _build_valid_tree(tmp_path)
    experiment_path = docs / "experiments/exp-example.md"
    frontmatter, body = split_frontmatter(
        experiment_path.read_text(encoding="utf-8"),
        path=experiment_path,
    )
    frontmatter["status"] = "designing"
    frontmatter["status_history"] = [
        {"at": "2026-01-01T10:00:00+01:00", "status": "designing"}
    ]
    for key in (
        "run_command",
        "analysis_command",
        "report_manifest",
        "mlflow_runs",
        "code_review",
        "change_version",
    ):
        frontmatter.pop(key, None)
    body = body.split("## Code review", 1)[0]
    experiment_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    return tmp_path


def _implemented_tree(
    tmp_path: Path,
    *,
    change_class: str = "method",
    evidence: bool = True,
    code_review: bool = False,
    finalization_review: bool = True,
) -> Path:
    docs = _build_valid_tree(tmp_path)
    change_path = docs / "methods/method-example/changes/change-example/change.md"
    frontmatter, body = split_frontmatter(
        change_path.read_text(encoding="utf-8"),
        path=change_path,
    )
    frontmatter["status"] = "implemented"
    frontmatter["status_history"] = [
        {"at": "2026-01-01T10:00:00+01:00", "status": "proposed"},
        {"at": "2026-01-01T11:00:00+01:00", "status": "approved"},
        {"at": "2026-01-01T12:00:00+01:00", "status": "implemented"},
    ]
    change_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    report_path = docs / "methods/method-example/changes/change-example/report.md"
    frontmatter, body = split_frontmatter(
        report_path.read_text(encoding="utf-8"),
        path=report_path,
    )
    frontmatter["version"] = "v1"
    if not finalization_review:
        frontmatter.pop("finalization_review", None)
    report_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    method_path = docs / "methods/method-example/description.md"
    frontmatter, body = split_frontmatter(
        method_path.read_text(encoding="utf-8"),
        path=method_path,
    )
    for key in ("current_change", "current_version"):
        frontmatter.pop(key, None)
    method_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    reviews = [
        {
            "gate": "pre-approval",
            "round": 1,
            "reviewer": "independent-subagent",
            "verdict": "ready",
            "reviewed_at": "2026-01-01T10:30:00+01:00",
        }
    ]
    if code_review:
        reviews.append(
            {
                "gate": "code",
                "round": 1,
                "reviewer": "independent-subagent",
                "verdict": "ready",
                "reviewed_at": "2026-01-01T13:00:00+01:00",
            }
        )
    entry: dict[str, Any] = {
        "id": "v1",
        "commit": "a" * 40,
        "state": "implemented",
        "change_class": change_class,
        "summary": "Candidate method version",
        "created_at": "2026-01-01T10:00:00+01:00",
        "approved_at": "2026-01-01T11:00:00+01:00",
        "reviews": reviews,
    }
    if evidence:
        entry["evidence"] = ["exp-example"]
    manifest_path = docs / "methods/method-example/changes/change-example/versions.yaml"
    manifest_path.write_text(
        yaml.safe_dump(
            {
                "change": "change-example",
                "active_version": "v1",
                "versions": [entry],
            },
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ),
        encoding="utf-8",
    )
    experiment_path = docs / "experiments/exp-example.md"
    frontmatter, body = split_frontmatter(
        experiment_path.read_text(encoding="utf-8"),
        path=experiment_path,
    )
    frontmatter["change_version"] = "v1"
    experiment_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    return tmp_path


def test_design_gate_approves_the_experiment_without_touching_the_change(
    tmp_path: Path,
) -> None:
    _designing_tree(tmp_path)
    change_path = tmp_path / "docs/methods/method-example/changes/change-example/change.md"
    change_before = change_path.read_text(encoding="utf-8")

    receipt = transitions.approve_design(
        tmp_path,
        "exp-example",
        note="The design is ready for implementation.",
        now=_approved_at(2),
    )

    assert receipt["action"] == "approve-design"
    assert receipt["to_status"] == "approved"
    assert receipt["status_event"]["note"] == "The design is ready for implementation."
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    experiment = index.by_id["exp-example"].metadata
    assert experiment.status == "approved"
    assert experiment.status_history[-1].status == "approved"
    assert experiment.design_review is not None
    assert experiment.design_review.verdict == "ready"
    assert change_path.read_text(encoding="utf-8") == change_before


def test_design_gate_requires_a_ready_design_review(tmp_path: Path) -> None:
    _designing_tree(tmp_path)
    experiment_path = tmp_path / "docs/experiments/exp-example.md"
    frontmatter, body = split_frontmatter(
        experiment_path.read_text(encoding="utf-8"),
        path=experiment_path,
    )
    frontmatter["design_review"]["verdict"] = "revise"
    experiment_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )

    with pytest.raises(transitions.TransitionError, match="design review verdict is 'revise'"):
        transitions.approve_design(tmp_path, "exp-example", now=_approved_at(2))


def test_design_gate_is_idempotent(tmp_path: Path) -> None:
    _designing_tree(tmp_path)
    transitions.approve_design(tmp_path, "exp-example", now=_approved_at(2))
    experiment_path = tmp_path / "docs/experiments/exp-example.md"
    before = experiment_path.read_text(encoding="utf-8")

    receipt = transitions.approve_design(tmp_path, "exp-example", now=_approved_at(3))

    assert receipt["already_approved"] is True
    assert receipt["written"] is False
    assert experiment_path.read_text(encoding="utf-8") == before


def test_design_gate_dry_run_and_cli_json(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    _designing_tree(tmp_path)
    experiment_path = tmp_path / "docs/experiments/exp-example.md"
    before = experiment_path.read_text(encoding="utf-8")
    receipt = transitions.approve_design(tmp_path, "exp-example", dry_run=True)
    assert receipt["dry_run"] is True
    assert experiment_path.read_text(encoding="utf-8") == before

    assert (
        _run(
            tmp_path,
            "transition",
            "approve-design",
            "--experiment",
            "exp-example",
            "--json",
        )
        == 0
    )
    payload = json.loads(capsys.readouterr().out)
    assert payload["action"] == "approve-design"
    assert payload["written"] is True
    assert payload["to_status"] == "approved"


def test_finalization_records_status_version_and_method_pointers(
    tmp_path: Path,
) -> None:
    _implemented_tree(tmp_path)
    method_path = tmp_path / "docs/methods/method-example/description.md"
    report_path = tmp_path / "docs/methods/method-example/changes/change-example/report.md"
    report_before = report_path.read_text(encoding="utf-8")

    receipt = transitions.finalize_change(
        tmp_path,
        "change-example",
        version_id="v1",
        note="Finalized after the review.",
        now=_approved_at(3),
    )

    assert receipt["action"] == "finalize"
    assert receipt["to_status"] == "finalized"
    assert receipt["from_version_state"] == "implemented"
    assert receipt["to_version_state"] == "finalized"
    assert receipt["evidence_waiver"] is None
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    change = index.by_id["change-example"].metadata
    method = index.by_id["method-example"].metadata
    version = index.version_manifests["change-example"].manifest.versions[0]
    assert change.status == "finalized"
    assert change.status_history[-1].status == "finalized"
    assert version.state == "finalized"
    assert version.finalized_at == _approved_at(3)
    assert method.current_change == "change-example"
    assert method.current_version == "v1"
    assert report_path.read_text(encoding="utf-8") == report_before
    frontmatter, _body = split_frontmatter(
        method_path.read_text(encoding="utf-8"),
        path=method_path,
    )
    assert frontmatter["current_change"] == "change-example"
    assert frontmatter["current_version"] == "v1"


def test_finalization_requires_evidence_or_a_waiver(tmp_path: Path) -> None:
    _implemented_tree(tmp_path, evidence=False)

    with pytest.raises(transitions.TransitionError, match="analysed experiment evidence"):
        transitions.finalize_change(tmp_path, "change-example", now=_approved_at(3))

    receipt = transitions.finalize_change(
        tmp_path,
        "change-example",
        evidence_waiver="Method-only finalization: no experiment evidence is planned.",
        now=_approved_at(3),
    )

    assert receipt["evidence_waiver"] == (
        "Method-only finalization: no experiment evidence is planned."
    )
    index = load_documentation(tmp_path / "docs", repo_root=tmp_path)
    version = index.version_manifests["change-example"].manifest.versions[0]
    assert version.evidence == ()
    assert version.evidence_waiver == (
        "Method-only finalization: no experiment evidence is planned."
    )


def test_finalization_rejects_a_waiver_when_evidence_is_present(tmp_path: Path) -> None:
    _implemented_tree(tmp_path)

    with pytest.raises(transitions.TransitionError, match="only used when no analysed"):
        transitions.finalize_change(
            tmp_path,
            "change-example",
            evidence_waiver="Unnecessary waiver.",
            now=_approved_at(3),
        )


def test_finalization_requires_the_report_finalization_review(tmp_path: Path) -> None:
    _implemented_tree(tmp_path, finalization_review=False)

    with pytest.raises(transitions.TransitionError, match="no finalization review summary"):
        transitions.finalize_change(tmp_path, "change-example", now=_approved_at(3))


def test_finalization_requires_a_ready_report_review(tmp_path: Path) -> None:
    _implemented_tree(tmp_path)
    report_path = tmp_path / "docs/methods/method-example/changes/change-example/report.md"
    frontmatter, body = split_frontmatter(
        report_path.read_text(encoding="utf-8"),
        path=report_path,
    )
    frontmatter["finalization_review"]["verdict"] = "revise"
    report_path.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )

    with pytest.raises(
        transitions.TransitionError,
        match="finalization review verdict is 'revise'",
    ):
        transitions.finalize_change(tmp_path, "change-example", now=_approved_at(3))


def test_implementation_finalization_requires_a_ready_code_review(tmp_path: Path) -> None:
    _implemented_tree(
        tmp_path,
        change_class="implementation",
        code_review=False,
        finalization_review=False,
    )

    with pytest.raises(transitions.TransitionError, match="requires a code review"):
        transitions.finalize_change(tmp_path, "change-example", now=_approved_at(3))

    _implemented_tree(
        tmp_path / "ready",
        change_class="implementation",
        code_review=True,
        finalization_review=False,
    )
    receipt = transitions.finalize_change(
        tmp_path / "ready",
        "change-example",
        now=_approved_at(3),
    )
    assert receipt["to_status"] == "finalized"


def test_finalization_is_idempotent_and_requires_implemented_status(
    tmp_path: Path,
) -> None:
    _implemented_tree(tmp_path)
    transitions.finalize_change(tmp_path, "change-example", now=_approved_at(3))
    change_path = tmp_path / "docs/methods/method-example/changes/change-example/change.md"
    before = change_path.read_text(encoding="utf-8")

    receipt = transitions.finalize_change(tmp_path, "change-example", now=_approved_at(4))
    assert receipt["already_finalized"] is True
    assert receipt["written"] is False
    assert change_path.read_text(encoding="utf-8") == before

    _implemented_tree(tmp_path / "not-implemented")
    transition_change = (
        tmp_path
        / "not-implemented/docs/methods/method-example/changes/change-example/change.md"
    )
    frontmatter, body = split_frontmatter(
        transition_change.read_text(encoding="utf-8"),
        path=transition_change,
    )
    frontmatter["status"] = "approved"
    frontmatter["status_history"] = frontmatter["status_history"][:2]
    transition_change.write_text(
        "---\n"
        + yaml.safe_dump(
            frontmatter,
            sort_keys=False,
            allow_unicode=True,
            width=1000,
        ).rstrip()
        + "\n---\n"
        + body,
        encoding="utf-8",
    )
    transition_manifest = (
        tmp_path
        / "not-implemented/docs/methods/method-example/changes/change-example/versions.yaml"
    )
    manifest = yaml.safe_load(transition_manifest.read_text(encoding="utf-8"))
    manifest["versions"][0]["state"] = "approved"
    transition_manifest.write_text(
        yaml.safe_dump(manifest, sort_keys=False, allow_unicode=True, width=1000),
        encoding="utf-8",
    )
    with pytest.raises(transitions.TransitionError, match="only an implemented"):
        transitions.finalize_change(
            tmp_path / "not-implemented",
            "change-example",
            now=_approved_at(4),
        )


def test_finalization_rolls_back_change_manifest_and_method_file(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _implemented_tree(tmp_path)
    paths = [
        tmp_path / "docs/methods/method-example/changes/change-example/change.md",
        tmp_path / "docs/methods/method-example/changes/change-example/versions.yaml",
        tmp_path / "docs/methods/method-example/description.md",
    ]
    before = [path.read_text(encoding="utf-8") for path in paths]
    original = transitions.load_documentation
    calls = 0

    def fail_after_write(*args: Any, **kwargs: Any) -> Any:
        nonlocal calls
        calls += 1
        if calls == 2:
            raise DocumentationError("injected validation failure")
        return original(*args, **kwargs)

    monkeypatch.setattr(transitions, "load_documentation", fail_after_write)

    with pytest.raises(transitions.TransitionError, match="rolled back"):
        transitions.finalize_change(tmp_path, "change-example", now=_approved_at(3))

    assert [path.read_text(encoding="utf-8") for path in paths] == before


def test_finalization_dry_run_and_cli_json(
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    _implemented_tree(tmp_path)
    change_path = tmp_path / "docs/methods/method-example/changes/change-example/change.md"
    before = change_path.read_text(encoding="utf-8")
    receipt = transitions.finalize_change(tmp_path, "change-example", dry_run=True)
    assert receipt["dry_run"] is True
    assert change_path.read_text(encoding="utf-8") == before

    assert (
        _run(
            tmp_path,
            "transition",
            "finalize",
            "--change",
            "change-example",
            "--json",
        )
        == 0
    )
    payload = json.loads(capsys.readouterr().out)
    assert payload["action"] == "finalize"
    assert payload["written"] is True
    assert payload["to_status"] == "finalized"
