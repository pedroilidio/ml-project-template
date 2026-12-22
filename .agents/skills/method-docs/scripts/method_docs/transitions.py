"""Validated, transactional workflow record transitions.

The transition writer records user decisions on a change: the first-gate
approval, or a terminal rejection/deferral. It owns only the record update, not
the substantive work, reviews, implementation, experiments, or current-view
changes.
"""

from __future__ import annotations

import contextlib
import os
import stat
import tempfile
from datetime import datetime
from pathlib import Path
from typing import Any

import yaml

from .context import report_for_change
from .errors import DocumentationError
from .frontmatter import load_yaml_mapping, split_frontmatter
from .lifecycle import CHANGE_TRANSITIONS, EXPERIMENT_TRANSITIONS
from .loader import load_documentation
from .models import (
    ChangeReport,
    Experiment,
    MethodChange,
    MethodUnit,
    VersionEntry,
    VersionManifest,
)

APPROVAL_NOTE = "Approved by the user through the DSH Workflow gate."
DESIGN_NOTE = "Design loop ended by the user through the DSH Workflow gate."
FINALIZATION_NOTE = "Finalized by the user through the DSH Workflow gate."
EQUIVALENT_FINALIZATION_CLASSES = frozenset({"implementation", "presentation"})
EVIDENCE_REQUIRED_CLASSES = frozenset({"method", "design", "analysis"})
REVIEW_REQUIRED_CLASSES = frozenset({"method", "design", "analysis"})
CLOSE_ACTIONS = {"reject": "rejected", "defer": "deferred"}
EXPECTED_VERSION_STATE = {
    "proposed": "candidate",
    "approved": "approved",
    "implemented": "implemented",
}


class TransitionError(ValueError):
    """A requested transition is not valid for the current records."""


def _approved_precondition_review(change: MethodChange, active: VersionEntry) -> None:
    header_review = change.pre_approval_review
    if header_review is None:
        raise TransitionError(
            f"change {change.id!r} has no pre-approval review summary; "
            "the user approval gate requires one"
        )
    if header_review.verdict != "ready":
        raise TransitionError(
            f"change {change.id!r} pre-approval review summary is "
            f"{header_review.verdict!r}, not 'ready'"
        )
    reviews = [review for review in active.reviews if review.gate == "pre-approval"]
    if reviews:
        latest = max(reviews, key=lambda review: (review.round, review.reviewed_at))
        if latest.verdict != "ready":
            raise TransitionError(
                f"version {active.id!r} of change {change.id!r} has a latest "
                f"pre-approval review verdict of {latest.verdict!r}, not 'ready'"
            )
    elif active.change_class in REVIEW_REQUIRED_CLASSES:
        raise TransitionError(
            f"version {active.id!r} of change {change.id!r} has no "
            "pre-approval review; the approval gate requires one"
        )


def _atomic_write(path: Path, text: str) -> None:
    """Replace one UTF-8 file atomically while preserving its mode."""

    mode = stat.S_IMODE(path.stat().st_mode)
    descriptor, temporary_name = tempfile.mkstemp(
        prefix=f".{path.name}.",
        dir=path.parent,
    )
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="") as handle:
            handle.write(text)
            handle.flush()
            os.fsync(handle.fileno())
        os.chmod(temporary_name, mode)
        os.replace(temporary_name, path)
    except BaseException:
        with contextlib.suppress(FileNotFoundError):
            os.unlink(temporary_name)
        raise


def _render_lifecycle(
    original: str,
    *,
    path: Path,
    now: datetime,
    status: str,
    note: str,
) -> tuple[str, dict[str, Any]]:
    frontmatter, body = split_frontmatter(original, path=path)
    history = frontmatter.get("status_history")
    if not isinstance(history, list):
        raise TransitionError(f"change {path} has no status history")
    event = {
        "at": now.isoformat(timespec="seconds"),
        "status": status,
        "note": note,
    }
    frontmatter["status"] = status
    frontmatter["status_history"] = [*history, event]
    yaml_text = yaml.safe_dump(
        frontmatter,
        sort_keys=False,
        allow_unicode=True,
        width=1000,
    ).rstrip()
    return f"---\n{yaml_text}\n---\n{body}", event


def _render_manifest(
    original: str,
    *,
    path: Path,
    active_version: str,
    state: str,
    record_approval: bool = False,
    record_finalization: bool = False,
    evidence_waiver: str | None = None,
    now: datetime,
) -> str:
    manifest = load_yaml_mapping(
        original,
        path=path,
        label="version manifest YAML",
    )
    versions = manifest.get("versions")
    if not isinstance(versions, list):
        raise TransitionError(f"version manifest {path} has no versions list")
    entry = next(
        (
            item
            for item in versions
            if isinstance(item, dict) and item.get("id") == active_version
        ),
        None,
    )
    if entry is None:
        raise TransitionError(
            f"version manifest {path} has no active version {active_version!r}"
        )
    entry["state"] = state
    if record_approval:
        entry["approved_at"] = now.isoformat(timespec="seconds")
    if record_finalization:
        entry["finalized_at"] = now.isoformat(timespec="seconds")
        if evidence_waiver is not None:
            entry["evidence_waiver"] = evidence_waiver
    return yaml.safe_dump(
        manifest,
        sort_keys=False,
        allow_unicode=True,
        width=1000,
    )


def approve_change(
    repo_root: Path | str,
    change_id: str,
    *,
    version_id: str | None = None,
    note: str | None = None,
    dry_run: bool = False,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Record the first user gate for one proposed versioned change.

    The operation validates the review prerequisites and the allowed lifecycle
    move, writes the change status/history and active version state together,
    and validates the full documentation tree before returning. A retry after a
    successful approval is a no-op. ``dry_run`` computes the same plan without
    writing anything.
    """

    root = Path(repo_root).resolve()
    docs_root = root / "docs"
    index = load_documentation(docs_root, repo_root=root)
    document = index.by_id.get(change_id)
    if document is None:
        raise TransitionError(f"unknown change {change_id!r}")
    change = document.metadata
    if not isinstance(change, MethodChange):
        raise TransitionError(f"record {change_id!r} is not a method change")
    manifest_document = index.version_manifests.get(change.id)
    if manifest_document is None:
        raise TransitionError(
            f"change {change.id!r} has no version manifest; first-gate approval "
            "requires a formal candidate version"
        )
    manifest: VersionManifest = manifest_document.manifest
    active_version_id = manifest.active_version
    if version_id is not None and version_id != active_version_id:
        raise TransitionError(
            f"change {change.id!r} has active version {active_version_id!r}, "
            f"not {version_id!r}"
        )
    active = next(
        version for version in manifest.versions if version.id == active_version_id
    )

    if change.status == "approved":
        if active.state != "approved" or active.approved_at is None:
            raise TransitionError(
                f"change {change.id!r} is approved, but its active version "
                f"{active_version_id!r} is not consistently approved"
            )
        return {
            "action": "approve",
            "change": change.id,
            "version": active_version_id,
            "from_status": "approved",
            "to_status": "approved",
            "from_version_state": active.state,
            "to_version_state": active.state,
            "approved_at": active.approved_at.isoformat(timespec="seconds"),
            "status_event": None,
            "files": [],
            "written": False,
            "dry_run": False,
            "already_approved": True,
            "validation": "unchanged",
        }
    if change.status != "proposed":
        raise TransitionError(
            f"change {change.id!r} is {change.status!r}; only a proposed change "
            "can be approved"
        )
    if "approved" not in CHANGE_TRANSITIONS.get(change.status, frozenset()):
        raise TransitionError(
            f"transition {change.status!r} -> 'approved' is not allowed for "
            f"change {change.id!r}"
        )
    if active.state != "candidate":
        raise TransitionError(
            f"version {active_version_id!r} of change {change.id!r} is "
            f"{active.state!r}, not a candidate"
        )
    _approved_precondition_review(change, active)

    timestamp = (now or datetime.now().astimezone()).replace(microsecond=0)
    approval_note = note or APPROVAL_NOTE
    change_path = document.path
    manifest_path = manifest_document.path
    change_original = change_path.read_text(encoding="utf-8")
    manifest_original = manifest_path.read_text(encoding="utf-8")
    new_change, event = _render_lifecycle(
        change_original,
        path=change_path,
        now=timestamp,
        status="approved",
        note=approval_note,
    )
    new_manifest = _render_manifest(
        manifest_original,
        path=manifest_path,
        active_version=active_version_id,
        state="approved",
        record_approval=True,
        now=timestamp,
    )
    receipt: dict[str, Any] = {
        "action": "approve",
        "change": change.id,
        "version": active_version_id,
        "from_status": "proposed",
        "to_status": "approved",
        "from_version_state": "candidate",
        "to_version_state": "approved",
        "approved_at": timestamp.isoformat(timespec="seconds"),
        "status_event": event,
        "files": [
            os.fspath(change_path),
            os.fspath(manifest_path),
        ],
        "written": False,
        "dry_run": dry_run,
        "already_approved": False,
        "validation": "planned" if dry_run else "docs-tree",
    }
    if dry_run:
        return receipt

    # Do not overwrite a concurrent record edit with a stale plan.
    if (
        change_path.read_text(encoding="utf-8") != change_original
        or manifest_path.read_text(encoding="utf-8") != manifest_original
    ):
        raise TransitionError(
            "the change records changed while the approval was being recorded; "
            "retry the approval"
        )

    written: list[tuple[Path, str]] = []
    try:
        _atomic_write(change_path, new_change)
        written.append((change_path, change_original))
        _atomic_write(manifest_path, new_manifest)
        written.append((manifest_path, manifest_original))
        load_documentation(docs_root, repo_root=root)
    except BaseException as error:
        rollback_failures: list[str] = []
        for path, original in reversed(written):
            try:
                _atomic_write(path, original)
            except OSError as rollback_error:
                rollback_failures.append(f"{path}: {rollback_error}")
        if rollback_failures:
            raise TransitionError(
                "the approval could not be completed and rollback failed: "
                + "; ".join(rollback_failures)
            ) from error
        if isinstance(error, DocumentationError):
            raise TransitionError(
                "the approval was rejected by document validation and rolled back: "
                + str(error)
            ) from error
        raise TransitionError(
            "the approval could not be completed and was rolled back: " + str(error)
        ) from error

    receipt["written"] = True
    receipt["validation"] = "docs-tree"
    return receipt


def _close_change(
    repo_root: Path | str,
    change_id: str,
    action: str,
    *,
    version_id: str | None,
    note: str,
    dry_run: bool,
    now: datetime | None,
) -> dict[str, Any]:
    target = CLOSE_ACTIONS.get(action)
    if target is None:
        raise TransitionError(f"unknown close action {action!r}")
    reason = note.strip()
    if not reason:
        raise TransitionError(
            f"a non-empty reason is required to {action} change {change_id!r}"
        )

    root = Path(repo_root).resolve()
    docs_root = root / "docs"
    index = load_documentation(docs_root, repo_root=root)
    document = index.by_id.get(change_id)
    if document is None:
        raise TransitionError(f"unknown change {change_id!r}")
    change = document.metadata
    if not isinstance(change, MethodChange):
        raise TransitionError(f"record {change_id!r} is not a method change")
    manifest_document = index.version_manifests.get(change.id)
    manifest: VersionManifest | None = (
        manifest_document.manifest if manifest_document is not None else None
    )
    active_version_id: str | None = None
    active: VersionEntry | None = None
    if manifest is not None:
        active_version_id = manifest.active_version
        if version_id is not None and version_id != active_version_id:
            raise TransitionError(
                f"change {change.id!r} has active version {active_version_id!r}, "
                f"not {version_id!r}"
            )
        active = next(
            version for version in manifest.versions if version.id == active_version_id
        )
    elif version_id is not None:
        raise TransitionError(
            f"change {change.id!r} has no version manifest; version {version_id!r} "
            "cannot be updated"
        )

    if change.status == target:
        if active is not None and active.state != target:
            raise TransitionError(
                f"change {change.id!r} is {target!r}, but its active version "
                f"{active_version_id!r} is {active.state!r}"
            )
        return {
            "action": action,
            "change": change.id,
            "version": active_version_id,
            "from_status": target,
            "to_status": target,
            "from_version_state": active.state if active is not None else None,
            "to_version_state": target if active is not None else None,
            "status_event": None,
            "files": [],
            "written": False,
            "dry_run": False,
            "already_closed": True,
            "validation": "unchanged",
        }
    if change.status in {"rejected", "deferred"}:
        raise TransitionError(
            f"change {change.id!r} is {change.status!r}; a terminal change cannot "
            f"be changed to {target!r}"
        )
    if target not in CHANGE_TRANSITIONS.get(change.status, frozenset()):
        raise TransitionError(
            f"transition {change.status!r} -> {target!r} is not allowed for "
            f"change {change.id!r}"
        )
    if manifest is None and change.status != "proposed":
        raise TransitionError(
            f"change {change.id!r} has no version manifest; an approved or "
            "implemented change needs its active version closed with it"
        )
    if active is not None:
        expected = EXPECTED_VERSION_STATE.get(change.status)
        if expected is not None and active.state != expected:
            raise TransitionError(
                f"change {change.id!r} is {change.status!r}, but its active "
                f"version {active_version_id!r} is {active.state!r}; expected "
                f"{expected!r}"
            )

    timestamp = (now or datetime.now().astimezone()).replace(microsecond=0)
    change_path = document.path
    manifest_path = manifest_document.path if manifest_document is not None else None
    change_original = change_path.read_text(encoding="utf-8")
    manifest_original = (
        manifest_path.read_text(encoding="utf-8")
        if manifest_path is not None
        else None
    )
    new_change, event = _render_lifecycle(
        change_original,
        path=change_path,
        now=timestamp,
        status=target,
        note=reason,
    )
    new_manifest = (
        _render_manifest(
            manifest_original,
            path=manifest_path,
            active_version=active_version_id,
            state=target,
            record_approval=False,
            now=timestamp,
        )
        if manifest_path is not None and manifest_original is not None
        else None
    )
    files = [os.fspath(change_path)]
    if manifest_path is not None:
        files.append(os.fspath(manifest_path))
    receipt: dict[str, Any] = {
        "action": action,
        "change": change.id,
        "version": active_version_id,
        "from_status": change.status,
        "to_status": target,
        "from_version_state": active.state if active is not None else None,
        "to_version_state": target if active is not None else None,
        "status_event": event,
        "files": files,
        "written": False,
        "dry_run": dry_run,
        "already_closed": False,
        "validation": "planned" if dry_run else "docs-tree",
    }
    if dry_run:
        return receipt

    if change_path.read_text(encoding="utf-8") != change_original:
        raise TransitionError(
            f"the change {change.id!r} changed while the {action} decision was "
            "being recorded; retry the decision"
        )
    if (
        manifest_path is not None
        and manifest_original is not None
        and manifest_path.read_text(encoding="utf-8") != manifest_original
    ):
        raise TransitionError(
            f"the version manifest for {change.id!r} changed while the {action} "
            "decision was being recorded; retry the decision"
        )

    written: list[tuple[Path, str]] = []
    try:
        _atomic_write(change_path, new_change)
        written.append((change_path, change_original))
        if manifest_path is not None and new_manifest is not None:
            _atomic_write(manifest_path, new_manifest)
            written.append((manifest_path, manifest_original or ""))
        load_documentation(docs_root, repo_root=root)
    except BaseException as error:
        rollback_failures: list[str] = []
        for path, original in reversed(written):
            try:
                _atomic_write(path, original)
            except OSError as rollback_error:
                rollback_failures.append(f"{path}: {rollback_error}")
        if rollback_failures:
            raise TransitionError(
                f"the {action} decision could not be completed and rollback failed: "
                + "; ".join(rollback_failures)
            ) from error
        if isinstance(error, DocumentationError):
            raise TransitionError(
                f"the {action} decision was rejected by document validation and "
                "rolled back: "
                + str(error)
            ) from error
        raise TransitionError(
            f"the {action} decision could not be completed and was rolled back: "
            + str(error)
        ) from error

    receipt["written"] = True
    receipt["validation"] = "docs-tree"
    return receipt


def _render_method_current(
    original: str,
    *,
    path: Path,
    change_id: str,
    version_id: str,
) -> str:
    frontmatter, body = split_frontmatter(original, path=path)
    frontmatter["current_change"] = change_id
    frontmatter["current_version"] = version_id
    yaml_text = yaml.safe_dump(
        frontmatter,
        sort_keys=False,
        allow_unicode=True,
        width=1000,
    ).rstrip()
    return f"---\n{yaml_text}\n---\n{body}"


def approve_design(
    repo_root: Path | str,
    experiment_id: str,
    *,
    note: str | None = None,
    dry_run: bool = False,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Record the user's decision to end one experiment's design loop.

    The experiment must be ``designing`` with a ready design review whose
    linked change is implemented or finalized. The experiment becomes
    ``approved``; no other record is changed. Implementation and execution
    remain separate user requests.
    """

    root = Path(repo_root).resolve()
    docs_root = root / "docs"
    index = load_documentation(docs_root, repo_root=root)
    document = index.by_id.get(experiment_id)
    if document is None:
        raise TransitionError(f"unknown experiment {experiment_id!r}")
    experiment = document.metadata
    if not isinstance(experiment, Experiment):
        raise TransitionError(f"record {experiment_id!r} is not an experiment")
    if experiment.status == "approved":
        review = experiment.design_review
        if review is None or review.verdict != "ready":
            raise TransitionError(
                f"experiment {experiment.id!r} is approved, but its design "
                "review is not ready"
            )
        return {
            "action": "approve-design",
            "experiment": experiment.id,
            "from_status": "approved",
            "to_status": "approved",
            "status_event": None,
            "files": [],
            "written": False,
            "dry_run": False,
            "already_approved": True,
            "validation": "unchanged",
        }
    if experiment.status != "designing":
        raise TransitionError(
            f"experiment {experiment.id!r} is {experiment.status!r}; only a "
            "designing experiment can be approved at the design gate"
        )
    if "approved" not in EXPERIMENT_TRANSITIONS.get(experiment.status, frozenset()):
        raise TransitionError(
            f"transition {experiment.status!r} -> 'approved' is not allowed for "
            f"experiment {experiment.id!r}"
        )
    review = experiment.design_review
    if review is None:
        raise TransitionError(
            f"experiment {experiment.id!r} has no design review summary; the "
            "design gate requires one"
        )
    if review.verdict != "ready":
        raise TransitionError(
            f"experiment {experiment.id!r} design review verdict is "
            f"{review.verdict!r}, not 'ready'"
        )
    change_document = index.by_id.get(experiment.change)
    if change_document is None or not isinstance(
        change_document.metadata, MethodChange
    ):
        raise TransitionError(
            f"experiment {experiment.id!r} references unknown change "
            f"{experiment.change!r}"
        )
    change = change_document.metadata
    if change.status not in {"implemented", "finalized"}:
        raise TransitionError(
            f"experiment {experiment.id!r} belongs to change {change.id!r}, "
            f"which is {change.status!r}, not implemented or finalized"
        )
    manifest = index.version_manifests.get(change.id)
    if manifest is not None:
        if experiment.change_version is None:
            raise TransitionError(
                f"experiment {experiment.id!r} must name the change version it "
                "tests"
            )
        version = next(
            (
                item
                for item in manifest.manifest.versions
                if item.id == experiment.change_version
            ),
            None,
        )
        if version is None:
            raise TransitionError(
                f"experiment {experiment.id!r} names unknown version "
                f"{experiment.change_version!r} of change {change.id!r}"
            )
        if version.state not in {"approved", "implemented", "finalized"}:
            raise TransitionError(
                f"experiment {experiment.id!r} tests version "
                f"{experiment.change_version!r} of change {change.id!r}, whose "
                f"state is {version.state!r}"
            )
    elif experiment.change_version is not None:
        raise TransitionError(
            f"experiment {experiment.id!r} records change version "
            f"{experiment.change_version!r}, but change {change.id!r} has no "
            "version manifest"
        )

    timestamp = (now or datetime.now().astimezone()).replace(microsecond=0)
    gate_note = note or DESIGN_NOTE
    experiment_path = document.path
    experiment_original = experiment_path.read_text(encoding="utf-8")
    new_experiment, event = _render_lifecycle(
        experiment_original,
        path=experiment_path,
        now=timestamp,
        status="approved",
        note=gate_note,
    )
    receipt: dict[str, Any] = {
        "action": "approve-design",
        "experiment": experiment.id,
        "from_status": "designing",
        "to_status": "approved",
        "status_event": event,
        "files": [os.fspath(experiment_path)],
        "written": False,
        "dry_run": dry_run,
        "already_approved": False,
        "validation": "planned" if dry_run else "docs-tree",
    }
    if dry_run:
        return receipt

    if experiment_path.read_text(encoding="utf-8") != experiment_original:
        raise TransitionError(
            f"experiment {experiment.id!r} changed while the design gate was "
            "being recorded; retry the decision"
        )
    try:
        _atomic_write(experiment_path, new_experiment)
        load_documentation(docs_root, repo_root=root)
    except BaseException as error:
        try:
            _atomic_write(experiment_path, experiment_original)
        except OSError as rollback_error:
            raise TransitionError(
                "the design gate could not be completed and rollback failed: "
                f"{experiment_path}: {rollback_error}"
            ) from error
        if isinstance(error, DocumentationError):
            raise TransitionError(
                "the design gate was rejected by document validation and rolled "
                "back: " + str(error)
            ) from error
        raise TransitionError(
            "the design gate could not be completed and was rolled back: "
            + str(error)
        ) from error

    receipt["written"] = True
    receipt["validation"] = "docs-tree"
    return receipt


def _finalization_review_ready(
    report: ChangeReport,
    active: VersionEntry,
    active_version_id: str,
) -> None:
    review = report.finalization_review
    if review is not None:
        if review.verdict != "ready":
            raise TransitionError(
                f"change {report.change!r} finalization review verdict is "
                f"{review.verdict!r}, not 'ready'"
            )
        if report.version is not None and report.version != active_version_id:
            raise TransitionError(
                f"change {report.change!r} finalization review names version "
                f"{report.version!r}, not active version {active_version_id!r}"
            )
    if active.change_class in EVIDENCE_REQUIRED_CLASSES:
        if review is None:
            raise TransitionError(
                f"change {report.change!r} has no finalization review summary; "
                "the finalization gate requires one for this change class"
            )
        if report.version != active_version_id:
            raise TransitionError(
                f"change {report.change!r} finalization review must name active "
                f"version {active_version_id!r}"
            )
    finalization_events = [
        event for event in active.reviews if event.gate == "finalization"
    ]
    if finalization_events:
        latest = max(
            finalization_events,
            key=lambda event: (event.round, event.reviewed_at),
        )
        if latest.verdict != "ready":
            raise TransitionError(
                f"version {active_version_id!r} of change {report.change!r} has "
                f"a latest finalization review verdict of {latest.verdict!r}, "
                "not 'ready'"
            )


def _code_review_ready(active: VersionEntry) -> None:
    events = [event for event in active.reviews if event.gate == "code"]
    if not events:
        raise TransitionError(
            "finalizing an implementation or presentation version requires a "
            "code review"
        )
    latest = max(events, key=lambda event: (event.round, event.reviewed_at))
    if latest.verdict != "ready":
        raise TransitionError(
            f"latest code review verdict is {latest.verdict!r}, not 'ready'"
        )


def _finalization_evidence_ready(
    index: Any,
    change: MethodChange,
    active: VersionEntry,
    evidence_waiver: str | None,
) -> str | None:
    evidence = list(active.evidence)
    provided = evidence_waiver.strip() if evidence_waiver is not None else ""
    existing = active.evidence_waiver.strip() if active.evidence_waiver is not None else ""
    waiver = provided or existing
    if evidence and waiver:
        raise TransitionError(
            "an evidence waiver is only used when no analysed experiment "
            "evidence is recorded"
        )
    if active.change_class in EVIDENCE_REQUIRED_CLASSES and not evidence and not waiver:
        raise TransitionError(
            "finalization requires at least one analysed experiment evidence "
            "entry or an explicit evidence waiver"
        )
    for experiment_id in evidence:
        document = index.by_id.get(experiment_id)
        experiment = document.metadata if document is not None else None
        if not isinstance(experiment, Experiment):
            raise TransitionError(
                f"version {active.id!r} references unknown experiment "
                f"{experiment_id!r}"
            )
        if experiment.change != change.id or experiment.change_version != active.id:
            raise TransitionError(
                f"experiment {experiment_id!r} does not belong to change "
                f"{change.id!r} version {active.id!r}"
            )
        if experiment.status != "analysed":
            raise TransitionError(
                f"evidence experiment {experiment_id!r} is "
                f"{experiment.status!r}, not analysed"
            )
    return waiver or None


def finalize_change(
    repo_root: Path | str,
    change_id: str,
    *,
    version_id: str | None = None,
    note: str | None = None,
    evidence_waiver: str | None = None,
    dry_run: bool = False,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Record the user's finalization gate for one implemented change.

    The active version must be implemented, the report and required reviews must
    be ready, and method/design/analysis changes need analysed evidence or an
    explicit waiver. The transaction sets the change/version to finalized,
    records finalized_at, and points each affected method unit at the finalized
    version. Synchronizing the current-view prose is a separate follow-up step.
    """

    root = Path(repo_root).resolve()
    docs_root = root / "docs"
    index = load_documentation(docs_root, repo_root=root)
    document = index.by_id.get(change_id)
    if document is None:
        raise TransitionError(f"unknown change {change_id!r}")
    change = document.metadata
    if not isinstance(change, MethodChange):
        raise TransitionError(f"record {change_id!r} is not a method change")
    manifest_document = index.version_manifests.get(change.id)
    if manifest_document is None:
        raise TransitionError(
            f"change {change.id!r} has no version manifest; finalization requires "
            "a versioned change"
        )
    manifest: VersionManifest = manifest_document.manifest
    active_version_id = manifest.active_version
    if version_id is not None and version_id != active_version_id:
        raise TransitionError(
            f"change {change.id!r} has active version {active_version_id!r}, "
            f"not {version_id!r}"
        )
    active = next(
        version for version in manifest.versions if version.id == active_version_id
    )
    if change.status == "finalized":
        if active.state != "finalized" or active.finalized_at is None:
            raise TransitionError(
                f"change {change.id!r} is finalized, but its active version "
                f"{active_version_id!r} is not consistently finalized"
            )
        return {
            "action": "finalize",
            "change": change.id,
            "version": active_version_id,
            "from_status": "finalized",
            "to_status": "finalized",
            "from_version_state": active.state,
            "to_version_state": active.state,
            "finalized_at": active.finalized_at.isoformat(timespec="seconds"),
            "evidence_waiver": active.evidence_waiver,
            "status_event": None,
            "files": [],
            "written": False,
            "dry_run": False,
            "already_finalized": True,
            "validation": "unchanged",
        }
    if change.status != "implemented":
        raise TransitionError(
            f"change {change.id!r} is {change.status!r}; only an implemented "
            "change can be finalized"
        )
    if "finalized" not in CHANGE_TRANSITIONS.get(change.status, frozenset()):
        raise TransitionError(
            f"transition {change.status!r} -> 'finalized' is not allowed for "
            f"change {change.id!r}"
        )
    if active.state != "implemented":
        raise TransitionError(
            f"version {active_version_id!r} of change {change.id!r} is "
            f"{active.state!r}, not implemented"
        )
    report_document = report_for_change(index, change.id)
    if report_document is None:
        raise TransitionError(
            f"change {change.id!r} has no change report; finalization requires one"
        )
    report = report_document.metadata
    if not isinstance(report, ChangeReport):
        raise TransitionError(
            f"record {report_document.path} is not a change report"
        )
    _finalization_review_ready(report, active, active_version_id)
    if active.change_class in EQUIVALENT_FINALIZATION_CLASSES:
        _code_review_ready(active)
    waiver = _finalization_evidence_ready(
        index,
        change,
        active,
        evidence_waiver,
    )

    method_documents: list[tuple[Path, str, str]] = []
    for method_id in change.methods:
        method_document = index.by_id.get(method_id)
        if method_document is None or not isinstance(
            method_document.metadata, MethodUnit
        ):
            raise TransitionError(
                f"change {change.id!r} references unknown method {method_id!r}"
            )
        method_path = method_document.path
        method_original = method_path.read_text(encoding="utf-8")
        new_method = _render_method_current(
            method_original,
            path=method_path,
            change_id=change.id,
            version_id=active_version_id,
        )
        method_documents.append((method_path, method_original, new_method))

    timestamp = (now or datetime.now().astimezone()).replace(microsecond=0)
    final_note = note or FINALIZATION_NOTE
    change_path = document.path
    manifest_path = manifest_document.path
    change_original = change_path.read_text(encoding="utf-8")
    manifest_original = manifest_path.read_text(encoding="utf-8")
    new_change, event = _render_lifecycle(
        change_original,
        path=change_path,
        now=timestamp,
        status="finalized",
        note=final_note,
    )
    new_manifest = _render_manifest(
        manifest_original,
        path=manifest_path,
        active_version=active_version_id,
        state="finalized",
        record_finalization=True,
        evidence_waiver=waiver,
        now=timestamp,
    )
    files = [
        os.fspath(change_path),
        os.fspath(manifest_path),
        *(os.fspath(path) for path, _original, _new in method_documents),
    ]
    receipt: dict[str, Any] = {
        "action": "finalize",
        "change": change.id,
        "version": active_version_id,
        "from_status": "implemented",
        "to_status": "finalized",
        "from_version_state": "implemented",
        "to_version_state": "finalized",
        "finalized_at": timestamp.isoformat(timespec="seconds"),
        "evidence_waiver": waiver,
        "status_event": event,
        "files": files,
        "written": False,
        "dry_run": dry_run,
        "already_finalized": False,
        "validation": "planned" if dry_run else "docs-tree",
    }
    if dry_run:
        return receipt

    originals = {
        change_path: change_original,
        manifest_path: manifest_original,
        **{path: original for path, original, _new in method_documents},
    }
    for path, original in originals.items():
        if path.read_text(encoding="utf-8") != original:
            raise TransitionError(
                f"records for change {change.id!r} changed while the "
                "finalization was being recorded; retry the decision"
            )

    written: list[tuple[Path, str]] = []
    try:
        _atomic_write(change_path, new_change)
        written.append((change_path, change_original))
        _atomic_write(manifest_path, new_manifest)
        written.append((manifest_path, manifest_original))
        for path, original, new_text in method_documents:
            _atomic_write(path, new_text)
            written.append((path, original))
        load_documentation(docs_root, repo_root=root)
    except BaseException as error:
        rollback_failures: list[str] = []
        for path, original in reversed(written):
            try:
                _atomic_write(path, original)
            except OSError as rollback_error:
                rollback_failures.append(f"{path}: {rollback_error}")
        if rollback_failures:
            raise TransitionError(
                "the finalization could not be completed and rollback failed: "
                + "; ".join(rollback_failures)
            ) from error
        if isinstance(error, DocumentationError):
            raise TransitionError(
                "the finalization was rejected by document validation and "
                "rolled back: " + str(error)
            ) from error
        raise TransitionError(
            "the finalization could not be completed and was rolled back: "
            + str(error)
        ) from error

    receipt["written"] = True
    receipt["validation"] = "docs-tree"
    return receipt


def reject_change(
    repo_root: Path | str,
    change_id: str,
    *,
    version_id: str | None = None,
    note: str,
    dry_run: bool = False,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Record the user's terminal rejection of a change.

    The change moves from ``proposed``, ``approved``, or ``implemented`` to
    ``rejected``. When a version manifest exists, its active version is closed
    with the same terminal state. The current method view is never changed.
    The status history records the required reason.
    """

    return _close_change(
        repo_root,
        change_id,
        "reject",
        version_id=version_id,
        note=note,
        dry_run=dry_run,
        now=now,
    )


def defer_change(
    repo_root: Path | str,
    change_id: str,
    *,
    version_id: str | None = None,
    note: str,
    dry_run: bool = False,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Record the user's terminal deferral of a change.

    The change moves from ``proposed``, ``approved``, or ``implemented`` to
    ``deferred``. When a version manifest exists, its active version is closed
    with the same terminal state. The current method view is never changed.
    The status history records the required reason.
    """

    return _close_change(
        repo_root,
        change_id,
        "defer",
        version_id=version_id,
        note=note,
        dry_run=dry_run,
        now=now,
    )


def render_transition_receipt(receipt: dict[str, Any]) -> str:
    """Render one approval or close receipt for a human-readable CLI response."""

    action = receipt.get("action")
    if action == "approve":
        return render_approval_receipt(receipt)
    if action == "approve-design":
        experiment = receipt["experiment"]
        if receipt.get("already_approved"):
            return f"Experiment {experiment} is already design-approved; no files were changed.\n"
        if receipt.get("dry_run"):
            return (
                f"Dry run: would end the design loop for experiment {experiment}.\n"
                "No files were changed.\n"
            )
        return (
            f"Ended the design loop for experiment {experiment}.\n"
            f"Updated {', '.join(receipt['files'])}.\n"
        )
    if action == "finalize":
        change = receipt["change"]
        version = receipt.get("version")
        at_version = f" at {version}" if version else ""
        if receipt.get("already_finalized"):
            return (
                f"Change {change} is already finalized{at_version}; "
                "no files were changed.\n"
            )
        if receipt.get("dry_run"):
            return (
                f"Dry run: would finalize change {change}{at_version}.\n"
                "No files were changed.\n"
            )
        return (
            f"Finalized change {change}{at_version}.\n"
            f"Updated {', '.join(receipt['files'])}.\n"
        )
    change = receipt["change"]
    version = receipt.get("version")
    label = "Rejected" if action == "reject" else "Deferred"
    status = "rejected" if action == "reject" else "deferred"
    at_version = f" at {version}" if version else ""
    if receipt.get("already_closed"):
        return (
            f"Change {change} is already {status}{at_version}; "
            "no files were changed.\n"
        )
    if receipt.get("dry_run"):
        return (
            f"Dry run: would mark change {change} {status}{at_version}.\n"
            "No files were changed.\n"
        )
    return (
        f"{label} change {change}{at_version}.\n"
        f"Updated {', '.join(receipt['files'])}.\n"
    )


def render_approval_receipt(receipt: dict[str, Any]) -> str:
    """Render one approval receipt for a human-readable CLI response."""

    change = receipt["change"]
    version = receipt["version"]
    if receipt.get("already_approved"):
        return (
            f"Change {change} is already approved at {version}; "
            "no files were changed.\n"
        )
    if receipt.get("dry_run"):
        return (
            f"Dry run: would approve change {change} at {version}.\n"
            "No files were changed.\n"
        )
    return (
        f"Approved change {change} at {version}.\n"
        f"Updated {receipt['files'][0]} and {receipt['files'][1]}.\n"
    )


__all__ = [
    "APPROVAL_NOTE",
    "CLOSE_ACTIONS",
    "TransitionError",
    "approve_change",
    "approve_design",
    "defer_change",
    "finalize_change",
    "reject_change",
    "render_approval_receipt",
    "render_transition_receipt",
]
