"""Cross-file validation for method documentation records."""

from __future__ import annotations

import itertools
import json
import subprocess
from collections.abc import Mapping, Sequence
from pathlib import Path

from .errors import DocumentationIssue
from .frontmatter import MarkdownDocument
from .lifecycle import CHANGE_TRANSITIONS, EXPERIMENT_TRANSITIONS
from .links import validate_markdown_links
from .models import (
    ChangeReport,
    Experiment,
    ExperimentBrief,
    LiteraturePositioning,
    MethodChange,
    MethodMotivation,
    MethodResults,
    MethodUnit,
    ProjectContext,
    VersionManifest,
)
from .versioning import VersionManifestDocument


def validate_documents(
    documents: Sequence[MarkdownDocument],
    *,
    repo_root: Path | None = None,
    version_manifests: Sequence[VersionManifestDocument] = (),
) -> tuple[DocumentationIssue, ...]:
    """Report cross-file inconsistencies in a set of documentation records."""

    issues: list[DocumentationIssue] = []
    _validate_identity(documents, issues)

    methods: dict[str, tuple[MarkdownDocument, MethodUnit]] = {}
    changes: dict[str, tuple[MarkdownDocument, MethodChange]] = {}
    experiments: dict[str, tuple[MarkdownDocument, Experiment]] = {}
    reports: list[tuple[MarkdownDocument, ChangeReport]] = []
    motivations: list[tuple[MarkdownDocument, MethodMotivation]] = []
    project_contexts: list[MarkdownDocument] = []
    for document in documents:
        metadata = document.metadata
        if isinstance(metadata, MethodUnit):
            methods[metadata.id] = (document, metadata)
        elif isinstance(metadata, MethodChange):
            changes[metadata.id] = (document, metadata)
        elif isinstance(metadata, Experiment):
            experiments[metadata.id] = (document, metadata)
        elif isinstance(metadata, ChangeReport):
            reports.append((document, metadata))
        elif isinstance(metadata, MethodMotivation):
            motivations.append((document, metadata))
        elif isinstance(metadata, ProjectContext):
            project_contexts.append(document)

    if len(project_contexts) > 1:
        issues.append(
            DocumentationIssue(
                message="only one project context record is allowed",
                path=project_contexts[1].path,
            )
        )

    manifests, manifest_paths = _index_version_manifests(
        version_manifests,
        issues,
    )

    _validate_method_units(
        methods,
        changes,
        manifests,
        manifest_paths,
        repo_root=repo_root,
        issues=issues,
    )
    _validate_method_notes(documents, methods, issues)
    claim_methods = _validate_claims(motivations, methods, experiments, issues)
    briefs = _validate_changes(changes, methods, claim_methods, issues)
    _validate_reports(changes, reports, manifests, issues)
    _validate_experiments(
        experiments,
        changes,
        briefs,
        manifests,
        manifest_paths,
        repo_root=repo_root,
        issues=issues,
    )
    _validate_versions(
        changes,
        manifests,
        manifest_paths,
        reports,
        experiments,
        repo_root=repo_root,
        issues=issues,
    )
    _validate_review_bodies(documents, issues)
    _validate_status_transitions(documents, issues)

    for document in documents:
        issues.extend(validate_markdown_links(document))
    return tuple(issues)


def _validate_review_bodies(
    documents: Sequence[MarkdownDocument],
    issues: list[DocumentationIssue],
) -> None:
    for document in documents:
        metadata = document.metadata
        if isinstance(metadata, MethodChange) and metadata.pre_approval_review is not None:
            _require_review_section(
                document,
                "Pre-approval review",
                "pre-approval review",
                "change",
                issues,
            )
        if isinstance(metadata, ChangeReport) and metadata.finalization_review is not None:
            _require_review_section(
                document,
                "Finalization review",
                "finalization review",
                "change report",
                issues,
            )
        if isinstance(metadata, Experiment):
            if metadata.design_review is not None:
                _require_review_section(
                    document,
                    "Design review",
                    "design review",
                    "experiment",
                    issues,
                )
            if metadata.code_review is not None:
                _require_review_section(
                    document,
                    "Code review",
                    "code review",
                    "experiment",
                    issues,
                )


def _require_review_section(
    document: MarkdownDocument,
    heading: str,
    review_name: str,
    record_name: str,
    issues: list[DocumentationIssue],
) -> None:
    lines = document.body.splitlines()
    start = next(
        (index for index, line in enumerate(lines) if line.strip() == f"## {heading}"),
        None,
    )
    if start is None:
        issues.append(
            DocumentationIssue(
                message=(
                    f"{record_name} {document.metadata.id!r} has a {review_name} "
                    f"summary but no '## {heading}' section"
                ),
                path=document.path,
            )
        )
        return
    has_response = False
    for line in lines[start + 1 :]:
        stripped = line.strip()
        if stripped.startswith("## "):
            break
        if stripped == "### Author response":
            has_response = True
    if not has_response:
        issues.append(
            DocumentationIssue(
                message=(
                    f"{record_name} {document.metadata.id!r} has a {review_name} "
                    f"summary but no '### Author response' under '## {heading}'"
                ),
                path=document.path,
            )
        )


def _validate_status_transitions(
    documents: Sequence[MarkdownDocument],
    issues: list[DocumentationIssue],
) -> None:
    for document in documents:
        metadata = document.metadata
        if isinstance(metadata, MethodChange):
            _check_history(
                document,
                [event.status for event in metadata.status_history],
                CHANGE_TRANSITIONS,
                "change",
                issues,
            )
        elif isinstance(metadata, Experiment):
            _check_history(
                document,
                [event.status for event in metadata.status_history],
                EXPERIMENT_TRANSITIONS,
                "experiment",
                issues,
            )


def _check_history(
    document: MarkdownDocument,
    states: Sequence[str],
    transitions: Mapping[str, set[str]],
    record_name: str,
    issues: list[DocumentationIssue],
) -> None:
    for previous, current in itertools.pairwise(states):
        if current == previous:
            continue
        if current not in transitions.get(previous, set()):
            issues.append(
                DocumentationIssue(
                    message=(
                        f"{record_name} {document.metadata.id!r} has an invalid "
                        f"status transition {previous!r} -> {current!r}"
                    ),
                    path=document.path,
                )
            )


def _validate_identity(
    documents: Sequence[MarkdownDocument],
    issues: list[DocumentationIssue],
) -> None:
    ids: dict[str, MarkdownDocument] = {}
    aliases: dict[str, MarkdownDocument] = {}
    for document in documents:
        metadata = document.metadata
        if metadata.id in ids:
            issues.append(
                DocumentationIssue(
                    message=f"duplicate document id {metadata.id!r}",
                    path=document.path,
                )
            )
        else:
            ids[metadata.id] = document
        for alias in metadata.aliases:
            previous = aliases.get(alias)
            if previous is not None and previous.metadata.id != metadata.id:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"alias {alias!r} is already used by "
                            f"{previous.metadata.id!r}"
                        ),
                        path=document.path,
                    )
                )
            else:
                aliases[alias] = document


def _index_version_manifests(
    documents: Sequence[VersionManifestDocument],
    issues: list[DocumentationIssue],
) -> tuple[dict[str, VersionManifest], dict[str, Path]]:
    manifests: dict[str, VersionManifest] = {}
    paths: dict[str, Path] = {}
    for document in documents:
        change_id = document.manifest.change
        if change_id in manifests:
            issues.append(
                DocumentationIssue(
                    message=f"change {change_id!r} has more than one version manifest",
                    path=document.path,
                )
            )
            continue
        manifests[change_id] = document.manifest
        paths[change_id] = document.path
    return manifests, paths


def _validate_method_units(
    methods: Mapping[str, tuple[MarkdownDocument, MethodUnit]],
    changes: Mapping[str, tuple[MarkdownDocument, MethodChange]],
    manifests: Mapping[str, VersionManifest],
    manifest_paths: Mapping[str, Path],
    *,
    repo_root: Path | None,
    issues: list[DocumentationIssue],
) -> None:
    cycle = _find_composition_cycle(methods)
    if cycle is not None:
        cycle_document = methods[cycle[0]][0]
        issues.append(
            DocumentationIssue(
                message="method composition cycle: " + " -> ".join(cycle),
                path=cycle_document.path,
            )
        )

    for document, method in methods.values():
        for composed_id in method.composed_of:
            if composed_id not in methods:
                issues.append(
                    DocumentationIssue(
                        message=f"unknown composed method {composed_id!r}",
                        path=document.path,
                    )
                )
        if repo_root is not None:
            for reference in method.implementation:
                if not (repo_root / reference.path).is_file():
                    issues.append(
                        DocumentationIssue(
                            message=f"implementation path not found: {reference.path}",
                            path=document.path,
                        )
                    )
        if method.current_change is None:
            if method.current_version is not None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"current version {method.current_version!r} is "
                            "set without a current change"
                        ),
                        path=document.path,
                    )
                )
            continue
        change = changes.get(method.current_change)
        if change is None:
            issues.append(
                DocumentationIssue(
                    message=f"current change {method.current_change!r} does not exist",
                    path=document.path,
                )
            )
            continue
        _, change_metadata = change
        if method.id not in change_metadata.methods:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"current change {method.current_change!r} does not "
                        "include this method"
                    ),
                    path=document.path,
                )
            )
        manifest = manifests.get(change_metadata.id)
        if manifest is None:
            if method.current_version is not None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"current version {method.current_version!r} is set "
                            f"but change {change_metadata.id!r} has no version manifest"
                        ),
                        path=document.path,
                    )
                )
            if change_metadata.status != "finalized":
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"current change {method.current_change!r} is "
                            f"{change_metadata.status!r}, not 'finalized'"
                        ),
                        path=document.path,
                    )
                )
            continue
        if method.current_version is None:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"current change {method.current_change!r} is versioned; "
                        "current_version must name a finalized version"
                    ),
                    path=document.path,
                )
            )
            continue
        version = next(
            (item for item in manifest.versions if item.id == method.current_version),
            None,
        )
        if version is None:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"current version {method.current_version!r} does not "
                        f"exist for change {change_metadata.id!r}"
                    ),
                    path=manifest_paths[change_metadata.id],
                )
            )
        elif version.state != "finalized":
            issues.append(
                DocumentationIssue(
                    message=(
                        f"current version {method.current_version!r} of change "
                        f"{change_metadata.id!r} is {version.state!r}, not 'finalized'"
                    ),
                    path=document.path,
                )
            )


def _find_composition_cycle(
    methods: Mapping[str, tuple[MarkdownDocument, MethodUnit]],
) -> tuple[str, ...] | None:
    graph = {method.id: method.composed_of for _, method in methods.values()}
    visiting: set[str] = set()
    visited: set[str] = set()
    path: list[str] = []

    def visit(node: str) -> tuple[str, ...] | None:
        if node in visiting:
            start = path.index(node)
            return (*path[start:], node)
        if node in visited:
            return None
        visiting.add(node)
        path.append(node)
        for dependency in graph.get(node, ()):
            cycle = visit(dependency)
            if cycle is not None:
                return cycle
        path.pop()
        visiting.remove(node)
        visited.add(node)
        return None

    for node in graph:
        cycle = visit(node)
        if cycle is not None:
            return cycle
    return None


def _validate_method_notes(
    documents: Sequence[MarkdownDocument],
    methods: Mapping[str, tuple[MarkdownDocument, MethodUnit]],
    issues: list[DocumentationIssue],
) -> None:
    for document in documents:
        metadata = document.metadata
        if (
            isinstance(metadata, (MethodMotivation, LiteraturePositioning, MethodResults))
            and metadata.method not in methods
        ):
            issues.append(
                DocumentationIssue(
                    message=f"unknown method {metadata.method!r}",
                    path=document.path,
                )
            )


def _validate_claims(
    motivations: Sequence[tuple[MarkdownDocument, MethodMotivation]],
    methods: Mapping[str, tuple[MarkdownDocument, MethodUnit]],
    experiments: Mapping[str, tuple[MarkdownDocument, Experiment]],
    issues: list[DocumentationIssue],
) -> dict[str, str]:
    claim_methods: dict[str, str] = {}
    for document, motivation in motivations:
        for item in motivation.items:
            if item.id in claim_methods:
                issues.append(
                    DocumentationIssue(
                        message=f"duplicate claim id {item.id!r}",
                        path=document.path,
                    )
                )
            else:
                claim_methods[item.id] = motivation.method
            for method_id in item.addressed_by:
                if method_id not in methods:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"claim {item.id!r} addresses unknown method "
                                f"{method_id!r}"
                            ),
                            path=document.path,
                        )
                    )
            for event in item.status_history:
                for experiment_id in event.experiments:
                    if experiment_id not in experiments:
                        issues.append(
                            DocumentationIssue(
                                message=(
                                    f"claim {item.id!r} references unknown "
                                    f"experiment {experiment_id!r}"
                                ),
                                path=document.path,
                            )
                        )
    return claim_methods


def _validate_changes(
    changes: Mapping[str, tuple[MarkdownDocument, MethodChange]],
    methods: Mapping[str, tuple[MarkdownDocument, MethodUnit]],
    claim_methods: Mapping[str, str],
    issues: list[DocumentationIssue],
) -> dict[str, dict[str, ExperimentBrief]]:
    briefs_by_change: dict[str, dict[str, ExperimentBrief]] = {}
    for document, change in changes.values():
        if (
            change.status in {"approved", "implemented", "finalized"}
            and change.pre_approval_review is None
        ):
            issues.append(
                DocumentationIssue(
                    message=f"change {change.id!r} must record a pre-approval review",
                    path=document.path,
                )
            )
        if change.primary_claim is not None:
            method_id = claim_methods.get(change.primary_claim)
            if method_id is None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"primary claim {change.primary_claim!r} for change "
                            f"{change.id!r} is unknown"
                        ),
                        path=document.path,
                    )
                )
            elif method_id not in change.methods:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"primary claim {change.primary_claim!r} belongs to "
                            f"method {method_id!r} outside change {change.id!r}"
                        ),
                        path=document.path,
                    )
                )
        for claim_id in change.secondary_claims:
            method_id = claim_methods.get(claim_id)
            if method_id is None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"secondary claim {claim_id!r} for change "
                            f"{change.id!r} is unknown"
                        ),
                        path=document.path,
                    )
                )
            elif method_id not in change.methods:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"secondary claim {claim_id!r} belongs to method "
                            f"{method_id!r} outside change {change.id!r}"
                        ),
                        path=document.path,
                    )
                )
        briefs: dict[str, ExperimentBrief] = {}
        for method_id in change.methods:
            if method_id not in methods:
                issues.append(
                    DocumentationIssue(
                        message=f"unknown method {method_id!r}",
                        path=document.path,
                    )
                )
        for brief in change.experiment_briefs:
            briefs[brief.id] = brief
            for claim_id in brief.claims:
                method_id = claim_methods.get(claim_id)
                if method_id is None:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"experiment brief {brief.id!r} references unknown "
                                f"claim {claim_id!r}"
                            ),
                            path=document.path,
                        )
                    )
                elif method_id not in change.methods:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"experiment brief {brief.id!r} references claim "
                                f"{claim_id!r} from method {method_id!r} outside "
                                "this change"
                            ),
                            path=document.path,
                        )
                    )
        briefs_by_change[change.id] = briefs
    return briefs_by_change


def _validate_reports(
    changes: Mapping[str, tuple[MarkdownDocument, MethodChange]],
    reports: Sequence[tuple[MarkdownDocument, ChangeReport]],
    manifests: Mapping[str, VersionManifest],
    issues: list[DocumentationIssue],
) -> None:
    reported_changes: dict[str, tuple[MarkdownDocument, ChangeReport]] = {}
    for document, report in reports:
        if report.change not in changes:
            issues.append(
                DocumentationIssue(
                    message=f"unknown change {report.change!r}",
                    path=document.path,
                )
            )
        if report.change in reported_changes:
            issues.append(
                DocumentationIssue(
                    message=f"change {report.change!r} has more than one report",
                    path=document.path,
                )
            )
        else:
            reported_changes[report.change] = (document, report)
    for change_id, (document, change) in changes.items():
        reported = reported_changes.get(change_id)
        manifest = manifests.get(change_id)
        active_class = (
            next(
                version.change_class
                for version in manifest.versions
                if version.id == manifest.active_version
            )
            if manifest is not None
            else None
        )
        if change.status == "finalized" and reported is None:
            issues.append(
                DocumentationIssue(
                    message=f"finalized change {change_id!r} has no report",
                    path=document.path,
                )
            )
        elif (
            change.status == "finalized"
            and reported[1].finalization_review is None
            and active_class not in {"implementation", "presentation"}
        ):
            issues.append(
                DocumentationIssue(
                    message=(
                        f"finalized change {change_id!r} has no finalization review"
                    ),
                    path=reported[0].path,
                )
            )


def _validate_experiments(
    experiments: Mapping[str, tuple[MarkdownDocument, Experiment]],
    changes: Mapping[str, tuple[MarkdownDocument, MethodChange]],
    briefs: Mapping[str, dict[str, ExperimentBrief]],
    manifests: Mapping[str, VersionManifest],
    manifest_paths: Mapping[str, Path],
    *,
    repo_root: Path | None,
    issues: list[DocumentationIssue],
) -> None:
    for document, experiment in experiments.values():
        if (
            experiment.status in {"approved", "implemented", "executed", "analysed"}
            and experiment.design_review is None
        ):
            issues.append(
                DocumentationIssue(
                    message=f"experiment {experiment.id!r} must record a design review",
                    path=document.path,
                )
            )
        if (
            experiment.status in {"executed", "analysed"}
            and experiment.code_review is None
        ):
            issues.append(
                DocumentationIssue(
                    message=f"experiment {experiment.id!r} must record a code review",
                    path=document.path,
                )
            )
        change = changes.get(experiment.change)
        if change is None:
            issues.append(
                DocumentationIssue(
                    message=f"unknown change {experiment.change!r}",
                    path=document.path,
                )
            )
            continue
        _, change_metadata = change
        manifest = manifests.get(change_metadata.id)
        if manifest is None:
            if experiment.change_version is not None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"experiment {experiment.id!r} records change version "
                            f"{experiment.change_version!r}, but change "
                            f"{change_metadata.id!r} has no version manifest"
                        ),
                        path=document.path,
                    )
                )
            if change_metadata.status not in {"implemented", "finalized"}:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"experiment change {experiment.change!r} is "
                            f"{change_metadata.status!r}, not implemented"
                        ),
                        path=document.path,
                    )
                )
        else:
            if experiment.change_version is None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"experiment {experiment.id!r} must name the change "
                            f"version it tests for change {change_metadata.id!r}"
                        ),
                        path=document.path,
                    )
                )
            else:
                version = next(
                    (
                        item
                        for item in manifest.versions
                        if item.id == experiment.change_version
                    ),
                    None,
                )
                if version is None:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"experiment {experiment.id!r} names unknown "
                                f"version {experiment.change_version!r} of change "
                                f"{change_metadata.id!r}"
                            ),
                            path=manifest_paths[change_metadata.id],
                        )
                    )
                elif version.state not in {"approved", "implemented", "finalized"}:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"experiment {experiment.id!r} tests version "
                                f"{experiment.change_version!r} of change "
                                f"{change_metadata.id!r}, whose state is "
                                f"{version.state!r}"
                            ),
                            path=document.path,
                        )
                    )
        brief = briefs.get(experiment.change, {}).get(experiment.id)
        if brief is None:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"experiment id {experiment.id!r} does not match an "
                        f"experiment brief in change {experiment.change!r}"
                    ),
                    path=document.path,
                )
            )
        else:
            unknown_claims = set(experiment.claims) - set(brief.claims)
            if unknown_claims:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"experiment {experiment.id!r} uses claims outside its "
                            "brief: " + ", ".join(sorted(unknown_claims))
                        ),
                        path=document.path,
                    )
                )
        unknown_methods = set(experiment.methods) - set(change_metadata.methods)
        if unknown_methods:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"experiment {experiment.id!r} uses methods outside its "
                        "change: " + ", ".join(sorted(unknown_methods))
                    ),
                    path=document.path,
                )
            )
        if repo_root is not None:
            _validate_experiment_assets(experiment, document, repo_root, issues)


def _validate_versions(
    changes: Mapping[str, tuple[MarkdownDocument, MethodChange]],
    manifests: Mapping[str, VersionManifest],
    manifest_paths: Mapping[str, Path],
    reports: Sequence[tuple[MarkdownDocument, ChangeReport]],
    experiments: Mapping[str, tuple[MarkdownDocument, Experiment]],
    *,
    repo_root: Path | None,
    issues: list[DocumentationIssue],
) -> None:
    report_by_change = {report.change: (document, report) for document, report in reports}
    expected_state = {
        "proposed": "candidate",
        "approved": "approved",
        "implemented": "implemented",
        "finalized": "finalized",
        "rejected": "rejected",
        "deferred": "deferred",
    }
    for change_id, manifest in manifests.items():
        path = manifest_paths[change_id]
        change_pair = changes.get(change_id)
        if change_pair is None:
            issues.append(
                DocumentationIssue(
                    message=f"version manifest references unknown change {change_id!r}",
                    path=path,
                )
            )
            continue
        _change_document, change = change_pair
        active = next(
            version for version in manifest.versions if version.id == manifest.active_version
        )
        expected = expected_state[change.status]
        if active.state != expected:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"change {change_id!r} is {change.status!r}, but its active "
                        f"version {active.id!r} is {active.state!r} (expected {expected!r})"
                    ),
                    path=path,
                )
            )
        commits_available = _git_commits_available(repo_root)
        for version in manifest.versions:
            if (
                version.state in {"approved", "implemented", "finalized"}
                and version.approved_at is None
            ):
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"version {version.id!r} of change {change_id!r} is "
                            f"{version.state!r} without approved_at"
                        ),
                        path=path,
                    )
                )
            if version.state == "finalized" and version.finalized_at is None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"finalized version {version.id!r} of change "
                            f"{change_id!r} has no finalized_at"
                        ),
                        path=path,
                    )
                )
            if commits_available and not _git_commit_exists(repo_root, version.commit):
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"version {version.id!r} of change {change_id!r} names "
                            f"unknown Git commit {version.commit!r}"
                        ),
                        path=path,
                    )
                )
            if (
                version.state in {"approved", "implemented", "finalized"}
                and version.change_class in {"method", "design", "analysis"}
                and not any(review.gate == "pre-approval" for review in version.reviews)
            ):
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"version {version.id!r} of change {change_id!r} has no "
                            "pre-approval review"
                        ),
                        path=path,
                    )
                )
            if version.state == "finalized":
                if version.change_class in {"implementation", "presentation"}:
                    if not any(
                        review.gate == "code" for review in version.reviews
                    ):
                        issues.append(
                            DocumentationIssue(
                                message=(
                                    f"finalized {version.change_class} version "
                                    f"{version.id!r} of change {change_id!r} has no "
                                    "code review"
                                ),
                                path=path,
                            )
                        )
                    continue
                report = report_by_change.get(change_id)
                has_finalization_review = any(
                    review.gate == "finalization" for review in version.reviews
                ) or (
                    report is not None
                    and report[1].finalization_review is not None
                    and report[1].version == version.id
                )
                if not has_finalization_review:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"finalized version {version.id!r} of change "
                                f"{change_id!r} has no finalization review"
                            ),
                            path=path,
                        )
                    )
                if not version.evidence and version.evidence_waiver is None:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"finalized version {version.id!r} of change "
                                f"{change_id!r} has no analysed experiment evidence "
                                "or explicit waiver"
                            ),
                            path=path,
                        )
                    )
                for experiment_id in version.evidence:
                    experiment = experiments.get(experiment_id)
                    if experiment is None:
                        issues.append(
                            DocumentationIssue(
                                message=(
                                    f"version {version.id!r} of change "
                                    f"{change_id!r} references unknown experiment "
                                    f"{experiment_id!r}"
                                ),
                                path=path,
                            )
                        )
                    elif (
                        experiment[1].change != change_id
                        or experiment[1].change_version != version.id
                    ):
                        issues.append(
                            DocumentationIssue(
                                message=(
                                    f"experiment {experiment_id!r} does not belong "
                                    f"to change {change_id!r} version {version.id!r}"
                                ),
                                path=path,
                            )
                        )
                    elif experiment[1].status != "analysed":
                        issues.append(
                            DocumentationIssue(
                                message=(
                                    f"evidence experiment {experiment_id!r} for "
                                    f"version {version.id!r} is not analysed"
                                ),
                                path=path,
                            )
                        )
        report_pair = report_by_change.get(change_id)
        if report_pair is not None:
            report_document, report = report_pair
            if report.version is not None and not any(
                version.id == report.version for version in manifest.versions
            ):
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"report for change {change_id!r} names version "
                            f"{report.version!r}, which is not in its manifest"
                        ),
                        path=report_document.path,
                    )
                )
    for change_id, (_document, _change) in changes.items():
        if change_id in manifests:
            continue
        change_reports = [pair for pair in reports if pair[1].change == change_id]
        for report_document, report in change_reports:
            if report.version is not None:
                issues.append(
                    DocumentationIssue(
                        message=(
                            f"report for unversioned change {change_id!r} must not "
                            "name a version"
                        ),
                        path=report_document.path,
                    )
                )


def _git_commits_available(repo_root: Path | None) -> bool:
    return repo_root is not None and (repo_root / ".git").exists()


def _git_commit_exists(repo_root: Path | None, commit: str) -> bool:
    if repo_root is None:
        return False
    result = subprocess.run(
        ["git", "cat-file", "-e", f"{commit}^{{commit}}"],
        cwd=repo_root,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=False,
    )
    return result.returncode == 0


def _validate_experiment_assets(
    experiment: Experiment,
    document: MarkdownDocument,
    repo_root: Path,
    issues: list[DocumentationIssue],
) -> None:
    if experiment.report_manifest is None:
        return
    manifest_path = (repo_root / experiment.report_manifest).resolve()
    if not manifest_path.is_file():
        issues.append(
            DocumentationIssue(
                message=f"report manifest not found: {experiment.report_manifest}",
                path=document.path,
            )
        )
        return
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        issues.append(
            DocumentationIssue(
                message=f"invalid report manifest: {error}",
                path=manifest_path,
            )
        )
        return
    if not isinstance(manifest, dict):
        issues.append(
            DocumentationIssue(
                message="report manifest must be a JSON object",
                path=manifest_path,
            )
        )
        return
    files = manifest.get("files")
    if not isinstance(files, list) or any(not isinstance(name, str) for name in files):
        issues.append(
            DocumentationIssue(
                message="report manifest must list 'files' as strings",
                path=manifest_path,
            )
        )
        return
    for name in files:
        if not (manifest_path.parent / name).is_file():
            issues.append(
                DocumentationIssue(
                    message=f"report artifact not found: {name}",
                    path=manifest_path,
                )
            )
    run_id = manifest.get("run_id")
    if isinstance(run_id, str) and run_id not in experiment.mlflow_runs:
        issues.append(
            DocumentationIssue(
                message=(
                    f"report manifest run {run_id!r} is not listed in the "
                    "experiment's mlflow_runs"
                ),
                path=manifest_path,
            )
        )
