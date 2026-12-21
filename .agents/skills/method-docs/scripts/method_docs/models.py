"""Typed objects stored in Markdown frontmatter.

Each object type is a frozen Pydantic dataclass.  The parser dispatches on the
``type`` field and validates the object before it reaches the documentation index.
"""

from __future__ import annotations

from collections.abc import Sequence
from itertools import pairwise
from typing import Annotated, Literal, Protocol

from pydantic import AwareDatetime, ConfigDict, Field
from pydantic.dataclasses import dataclass

_STRICT = ConfigDict(extra="forbid")

Identifier = Annotated[str, Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]

ClaimKind = Literal["gap", "limitation", "research_question", "objective"]
ClaimStatus = Literal["open", "proposed", "under_analysis", "tested", "retired"]
EvidenceOutcome = Literal[
    "none",
    "supports",
    "partially_supports",
    "contradicts",
    "inconclusive",
]
ExperimentStatus = Literal[
    "designing",
    "approved",
    "implemented",
    "executed",
    "analysed",
    "failed",
    "abandoned",
]
MethodKind = Literal["method", "component"]
ChangeStatus = Literal[
    "proposed",
    "approved",
    "implemented",
    "finalized",
    "rejected",
    "deferred",
]
ReviewVerdict = Literal["ready", "revise"]
VersionState = Literal[
    "candidate",
    "approved",
    "implemented",
    "finalized",
    "superseded",
    "rejected",
    "deferred",
]
ChangeClass = Literal["method", "design", "analysis", "implementation", "presentation"]
ReviewGate = Literal["pre-approval", "design", "code", "finalization"]

SUMMARY_MAX_LENGTH = 200

_CommitHash = Annotated[str, Field(pattern=r"^[0-9a-f]{40}(?:[0-9a-f]{24})?$")]


def _require_text(value: str, field_name: str) -> None:
    if not value.strip():
        raise ValueError(f"{field_name} must not be empty")


def _require_unique(values: Sequence[str], field_name: str) -> None:
    if len(set(values)) != len(values):
        raise ValueError(f"{field_name} must not contain duplicates")


def _require_repo_relative_path(value: str, field_name: str) -> None:
    _require_text(value, field_name)
    if value.startswith("/") or "\\" in value:
        raise ValueError(f"{field_name} must be relative and use forward slashes")
    if ".." in value.split("/"):
        raise ValueError(f"{field_name} must not contain '..'")


class _StatusEventLike(Protocol):
    at: AwareDatetime
    status: str


def _validate_status_history(
    history: Sequence[_StatusEventLike],
    current_status: str,
) -> None:
    if not history:
        raise ValueError("status_history must contain at least one entry")
    if any(previous.at > current.at for previous, current in pairwise(history)):
        raise ValueError("status_history must be ordered by time")
    if history[-1].status != current_status:
        raise ValueError("the last status_history entry must match the current status")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class DocumentHeader:
    """Fields shared by every documented object."""

    id: Identifier
    title: str
    created: AwareDatetime
    aliases: tuple[str, ...]
    summary: str | None = None
    tags: tuple[str, ...] = ()
    cssclasses: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        _require_text(self.title, "title")
        if self.summary is not None:
            _require_text(self.summary, "summary")
            if len(self.summary) > SUMMARY_MAX_LENGTH:
                raise ValueError(
                    f"summary must be at most {SUMMARY_MAX_LENGTH} characters"
                )
        if any(not alias.strip() for alias in self.aliases):
            raise ValueError("aliases must not contain empty values")
        if any(not tag.strip() for tag in self.tags):
            raise ValueError("tags must not contain empty values")
        if any(not cssclass.strip() for cssclass in self.cssclasses):
            raise ValueError("cssclasses must not contain empty values")
        _require_unique(self.aliases, "aliases")
        _require_unique(self.tags, "tags")
        _require_unique(self.cssclasses, "cssclasses")
        if self.id not in self.aliases:
            raise ValueError(f"aliases must include the document id {self.id!r}")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class _LifecycleEvent:
    at: AwareDatetime
    note: str | None = None


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ClaimStatusEvent(_LifecycleEvent):
    status: ClaimStatus
    evidence: EvidenceOutcome
    experiments: tuple[Identifier, ...] = ()

    def __post_init__(self) -> None:
        _require_unique(self.experiments, "experiments")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ExperimentStatusEvent(_LifecycleEvent):
    status: ExperimentStatus


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ChangeStatusEvent(_LifecycleEvent):
    status: ChangeStatus


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class CodeReference:
    """A code path, optionally narrowed to named symbols."""

    path: str
    symbols: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        _require_repo_relative_path(self.path, "path")
        if any(not symbol.strip() for symbol in self.symbols):
            raise ValueError("symbols must not contain empty values")
        _require_unique(self.symbols, "symbols")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ClaimItem:
    """A gap, limitation, research question, or objective."""

    id: Identifier
    kind: ClaimKind
    statement: str
    status: ClaimStatus
    evidence: EvidenceOutcome
    status_history: tuple[ClaimStatusEvent, ...]
    contribution: str | None = None
    expected_solution: str | None = None
    addressed_by: tuple[Identifier, ...] = ()

    def __post_init__(self) -> None:
        _require_text(self.statement, "statement")
        if self.contribution is not None:
            _require_text(self.contribution, "contribution")
        if self.expected_solution is not None:
            _require_text(self.expected_solution, "expected_solution")
        _require_unique(self.addressed_by, "addressed_by")
        if not self.status_history:
            raise ValueError("status_history must contain at least one entry")
        if any(
            previous.at > current.at
            for previous, current in pairwise(self.status_history)
        ):
            raise ValueError("status_history must be ordered by time")
        latest = self.status_history[-1]
        if latest.status != self.status or latest.evidence != self.evidence:
            raise ValueError(
                "the last status_history entry must match the current status and evidence"
            )
        if self.status == "tested" and self.evidence == "none":
            raise ValueError("a tested claim must have a non-'none' evidence outcome")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ProjectContext(DocumentHeader):
    type: Literal["project_context"]


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class MethodUnit(DocumentHeader):
    type: Literal["method_unit"]
    kind: MethodKind
    current_change: Identifier | None = None
    current_version: Identifier | None = None
    composed_of: tuple[Identifier, ...] = ()
    implementation: tuple[CodeReference, ...] = ()

    def __post_init__(self) -> None:
        super().__post_init__()
        _require_unique(self.composed_of, "composed_of")
        if self.id in self.composed_of:
            raise ValueError("a method unit must not compose itself")
        _require_unique(
            tuple(reference.path for reference in self.implementation),
            "implementation paths",
        )


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class MethodNote(DocumentHeader):
    method: Identifier


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class MethodMotivation(MethodNote):
    type: Literal["method_motivation"]
    items: tuple[ClaimItem, ...]

    def __post_init__(self) -> None:
        super().__post_init__()
        if not self.items:
            raise ValueError("motivation must contain at least one claim item")
        _require_unique(tuple(item.id for item in self.items), "claim ids")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class LiteraturePositioning(MethodNote):
    type: Literal["literature_positioning"]


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class MethodResults(MethodNote):
    type: Literal["method_results"]


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ExperimentBrief:
    """A short, stable experiment summary embedded in a method change."""

    id: Identifier
    title: str
    claims: tuple[Identifier, ...]
    question: str
    expected_evidence: str

    def __post_init__(self) -> None:
        _require_text(self.title, "title")
        if not self.claims:
            raise ValueError("an experiment brief must list at least one claim")
        _require_unique(self.claims, "claims")
        _require_text(self.question, "question")
        _require_text(self.expected_evidence, "expected_evidence")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ReviewSummary:
    """Structured header for a review whose findings live in the body."""

    reviewer: str
    verdict: ReviewVerdict
    reviewed_at: AwareDatetime

    def __post_init__(self) -> None:
        _require_text(self.reviewer, "reviewer")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class Experiment(DocumentHeader):
    type: Literal["experiment"]
    change: Identifier
    status: ExperimentStatus
    status_history: tuple[ExperimentStatusEvent, ...]
    run_command: str | None = None
    analysis_command: str | None = None
    report_manifest: str | None = None
    config: str | None = None
    methods: tuple[Identifier, ...] = ()
    claims: tuple[Identifier, ...] = ()
    mlflow_runs: tuple[str, ...] = ()
    design_review: ReviewSummary | None = None
    code_review: ReviewSummary | None = None
    change_version: Identifier | None = None

    def __post_init__(self) -> None:
        super().__post_init__()
        if self.run_command is not None:
            _require_text(self.run_command, "run_command")
        if self.analysis_command is not None:
            _require_text(self.analysis_command, "analysis_command")
        if self.report_manifest is not None:
            _require_repo_relative_path(self.report_manifest, "report_manifest")
        if self.config is not None:
            _require_text(self.config, "config")
        _require_unique(self.methods, "methods")
        _require_unique(self.claims, "claims")
        _require_unique(self.mlflow_runs, "mlflow_runs")
        if self.status in {"executed", "analysed"}:
            if self.run_command is None:
                raise ValueError("an executed experiment must record run_command")
            if not self.mlflow_runs:
                raise ValueError("an executed experiment must record at least one MLflow run")
        if self.status == "analysed" and self.analysis_command is None:
            raise ValueError("an analysed experiment must record analysis_command")
        _validate_status_history(self.status_history, self.status)


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class MethodChange(DocumentHeader):
    type: Literal["method_change"]
    methods: tuple[Identifier, ...]
    status: ChangeStatus
    status_history: tuple[ChangeStatusEvent, ...]
    experiment_briefs: tuple[ExperimentBrief, ...] = ()
    pre_approval_review: ReviewSummary | None = None
    primary_claim: Identifier | None = None
    primary_decision: str | None = None
    secondary_claims: tuple[Identifier, ...] = ()

    def __post_init__(self) -> None:
        super().__post_init__()
        if not self.methods:
            raise ValueError("a method change must list at least one method unit")
        if (self.primary_claim is None) == (self.primary_decision is None):
            raise ValueError(
                "a method change must record exactly one of primary_claim "
                "or primary_decision"
            )
        if self.primary_decision is not None:
            _require_text(self.primary_decision, "primary_decision")
        if self.primary_claim is not None and self.primary_claim in self.secondary_claims:
            raise ValueError("primary_claim must not be repeated in secondary_claims")
        _require_unique(self.secondary_claims, "secondary_claims")
        _require_unique(self.methods, "methods")
        _require_unique(
            tuple(brief.id for brief in self.experiment_briefs),
            "experiment brief ids",
        )
        _validate_status_history(self.status_history, self.status)


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ChangeReport(DocumentHeader):
    type: Literal["change_report"]
    change: Identifier
    version: Identifier | None = None
    finalization_review: ReviewSummary | None = None


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class AdvisoryCheck:
    """A non-independent peer check; it is never a gate or official review."""

    reviewer: str
    checked_at: AwareDatetime
    summary: str

    def __post_init__(self) -> None:
        _require_text(self.reviewer, "reviewer")
        _require_text(self.summary, "summary")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class VersionReview:
    """One independent review event attached to a version."""

    gate: ReviewGate
    round: int
    reviewer: str
    verdict: ReviewVerdict
    reviewed_at: AwareDatetime
    note: str | None = None

    def __post_init__(self) -> None:
        _require_text(self.reviewer, "reviewer")
        if self.round < 1:
            raise ValueError("review round must be at least 1")
        if self.note is not None:
            _require_text(self.note, "note")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class VersionEntry:
    """One formal snapshot recorded in a change's versions.yaml manifest."""

    id: Identifier
    commit: _CommitHash
    state: VersionState
    change_class: ChangeClass
    summary: str
    created_at: AwareDatetime
    parent: Identifier | None = None
    approved_at: AwareDatetime | None = None
    finalized_at: AwareDatetime | None = None
    advisory_checks: tuple[AdvisoryCheck, ...] = ()
    reviews: tuple[VersionReview, ...] = ()
    evidence: tuple[Identifier, ...] = ()
    evidence_waiver: str | None = None
    notes: str | None = None

    def __post_init__(self) -> None:
        _require_text(self.summary, "summary")
        if len(self.summary) > SUMMARY_MAX_LENGTH:
            raise ValueError(f"summary must be at most {SUMMARY_MAX_LENGTH} characters")
        _require_unique(self.evidence, "evidence")
        if self.evidence_waiver is not None:
            _require_text(self.evidence_waiver, "evidence_waiver")
        if self.notes is not None:
            _require_text(self.notes, "notes")
        if self.approved_at is not None and self.approved_at < self.created_at:
            raise ValueError("approved_at must not be before created_at")
        if self.finalized_at is not None:
            if self.finalized_at < self.created_at:
                raise ValueError("finalized_at must not be before created_at")
            if self.approved_at is not None and self.finalized_at < self.approved_at:
                raise ValueError("finalized_at must not be before approved_at")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class VersionManifest:
    """The versions.yaml sidecar for one method change."""

    change: Identifier
    active_version: Identifier
    versions: tuple[VersionEntry, ...]

    def __post_init__(self) -> None:
        if not self.versions:
            raise ValueError("a version manifest must contain at least one version")
        _require_unique(tuple(version.id for version in self.versions), "version ids")
        by_id = {version.id: version for version in self.versions}
        if self.active_version not in by_id:
            raise ValueError("active_version must name a version in the manifest")
        for index, version in enumerate(self.versions):
            if version.parent is not None:
                if version.parent not in by_id:
                    raise ValueError(
                        f"version {version.id!r} names unknown parent {version.parent!r}"
                    )
                if list(by_id).index(version.parent) >= index:
                    raise ValueError(
                        f"version {version.id!r} must follow its parent "
                        f"{version.parent!r}"
                    )


DocumentMetadata = Annotated[
    ProjectContext
    | MethodUnit
    | MethodMotivation
    | LiteraturePositioning
    | MethodResults
    | Experiment
    | MethodChange
    | ChangeReport,
    Field(discriminator="type"),
]

__all__ = [
    "SUMMARY_MAX_LENGTH",
    "AdvisoryCheck",
    "ChangeClass",
    "ChangeReport",
    "ChangeStatus",
    "ChangeStatusEvent",
    "ClaimItem",
    "ClaimKind",
    "ClaimStatus",
    "ClaimStatusEvent",
    "CodeReference",
    "DocumentHeader",
    "DocumentMetadata",
    "EvidenceOutcome",
    "Experiment",
    "ExperimentBrief",
    "ExperimentStatus",
    "ExperimentStatusEvent",
    "Identifier",
    "LiteraturePositioning",
    "MethodChange",
    "MethodKind",
    "MethodMotivation",
    "MethodNote",
    "MethodResults",
    "MethodUnit",
    "ProjectContext",
    "ReviewGate",
    "ReviewSummary",
    "ReviewVerdict",
    "VersionEntry",
    "VersionManifest",
    "VersionReview",
    "VersionState",
]
