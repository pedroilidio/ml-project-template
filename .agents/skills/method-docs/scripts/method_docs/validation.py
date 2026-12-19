"""Cross-file validation for method documentation records."""

from __future__ import annotations

import itertools
import json
from collections.abc import Mapping, Sequence
from pathlib import Path

from .errors import DocumentationIssue
from .frontmatter import MarkdownDocument
from .links import validate_markdown_links
from .models import (
    Experiment,
    ExperimentBrief,
    LiteraturePositioning,
    MethodMotivation,
    MethodResults,
    MethodRevision,
    MethodUnit,
    ProjectContext,
    RevisionReport,
)


def validate_documents(
    documents: Sequence[MarkdownDocument],
    *,
    repo_root: Path | None = None,
) -> tuple[DocumentationIssue, ...]:
    """Report cross-file inconsistencies in a set of documentation records."""

    issues: list[DocumentationIssue] = []
    _validate_identity(documents, issues)

    methods: dict[str, tuple[MarkdownDocument, MethodUnit]] = {}
    revisions: dict[str, tuple[MarkdownDocument, MethodRevision]] = {}
    experiments: dict[str, tuple[MarkdownDocument, Experiment]] = {}
    reports: list[tuple[MarkdownDocument, RevisionReport]] = []
    motivations: list[tuple[MarkdownDocument, MethodMotivation]] = []
    project_contexts: list[MarkdownDocument] = []
    for document in documents:
        metadata = document.metadata
        if isinstance(metadata, MethodUnit):
            methods[metadata.id] = (document, metadata)
        elif isinstance(metadata, MethodRevision):
            revisions[metadata.id] = (document, metadata)
        elif isinstance(metadata, Experiment):
            experiments[metadata.id] = (document, metadata)
        elif isinstance(metadata, RevisionReport):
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

    _validate_method_units(methods, revisions, repo_root=repo_root, issues=issues)
    _validate_method_notes(documents, methods, issues)
    claim_methods = _validate_claims(motivations, methods, experiments, issues)
    briefs = _validate_revisions(revisions, methods, claim_methods, issues)
    _validate_reports(revisions, reports, issues)
    _validate_experiments(
        experiments,
        revisions,
        briefs,
        repo_root=repo_root,
        issues=issues,
    )
    _validate_review_bodies(documents, issues)
    _validate_status_transitions(documents, issues)

    for document in documents:
        issues.extend(validate_markdown_links(document))
    return tuple(issues)


_REVISION_TRANSITIONS = {
    "proposed": {"approved", "rejected", "deferred"},
    "approved": {"implemented", "rejected", "deferred"},
    "implemented": {"finalized", "rejected", "deferred"},
}

_EXPERIMENT_TRANSITIONS = {
    "designing": {"approved", "failed", "abandoned"},
    "approved": {"implemented", "designing", "failed", "abandoned"},
    "implemented": {"executed", "designing", "failed", "abandoned"},
    "executed": {"analysed"},
}


def _validate_review_bodies(
    documents: Sequence[MarkdownDocument],
    issues: list[DocumentationIssue],
) -> None:
    for document in documents:
        metadata = document.metadata
        if isinstance(metadata, MethodRevision) and metadata.pre_approval_review is not None:
            _require_review_section(
                document,
                "Pre-approval review",
                "pre-approval review",
                "revision",
                issues,
            )
        if isinstance(metadata, RevisionReport) and metadata.finalization_review is not None:
            _require_review_section(
                document,
                "Finalization review",
                "finalization review",
                "revision report",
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
        if isinstance(metadata, MethodRevision):
            _check_history(
                document,
                [event.status for event in metadata.status_history],
                _REVISION_TRANSITIONS,
                "revision",
                issues,
            )
        elif isinstance(metadata, Experiment):
            _check_history(
                document,
                [event.status for event in metadata.status_history],
                _EXPERIMENT_TRANSITIONS,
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


def _validate_method_units(
    methods: Mapping[str, tuple[MarkdownDocument, MethodUnit]],
    revisions: Mapping[str, tuple[MarkdownDocument, MethodRevision]],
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
        if method.current_revision is None:
            continue
        revision = revisions.get(method.current_revision)
        if revision is None:
            issues.append(
                DocumentationIssue(
                    message=f"current revision {method.current_revision!r} does not exist",
                    path=document.path,
                )
            )
            continue
        _, revision_metadata = revision
        if method.id not in revision_metadata.methods:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"current revision {method.current_revision!r} does not "
                        "include this method"
                    ),
                    path=document.path,
                )
            )
        if revision_metadata.status != "finalized":
            issues.append(
                DocumentationIssue(
                    message=(
                        f"current revision {method.current_revision!r} is "
                        f"{revision_metadata.status!r}, not 'finalized'"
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


def _validate_revisions(
    revisions: Mapping[str, tuple[MarkdownDocument, MethodRevision]],
    methods: Mapping[str, tuple[MarkdownDocument, MethodUnit]],
    claim_methods: Mapping[str, str],
    issues: list[DocumentationIssue],
) -> dict[str, dict[str, ExperimentBrief]]:
    briefs_by_revision: dict[str, dict[str, ExperimentBrief]] = {}
    for document, revision in revisions.values():
        if (
            revision.status in {"approved", "implemented", "finalized"}
            and revision.pre_approval_review is None
        ):
            issues.append(
                DocumentationIssue(
                    message=f"revision {revision.id!r} must record a pre-approval review",
                    path=document.path,
                )
            )
        briefs: dict[str, ExperimentBrief] = {}
        for method_id in revision.methods:
            if method_id not in methods:
                issues.append(
                    DocumentationIssue(
                        message=f"unknown method {method_id!r}",
                        path=document.path,
                    )
                )
        for brief in revision.experiment_briefs:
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
                elif method_id not in revision.methods:
                    issues.append(
                        DocumentationIssue(
                            message=(
                                f"experiment brief {brief.id!r} references claim "
                                f"{claim_id!r} from method {method_id!r} outside "
                                "this revision"
                            ),
                            path=document.path,
                        )
                    )
        briefs_by_revision[revision.id] = briefs
    return briefs_by_revision


def _validate_reports(
    revisions: Mapping[str, tuple[MarkdownDocument, MethodRevision]],
    reports: Sequence[tuple[MarkdownDocument, RevisionReport]],
    issues: list[DocumentationIssue],
) -> None:
    reported_revisions: dict[str, tuple[MarkdownDocument, RevisionReport]] = {}
    for document, report in reports:
        if report.revision not in revisions:
            issues.append(
                DocumentationIssue(
                    message=f"unknown revision {report.revision!r}",
                    path=document.path,
                )
            )
        if report.revision in reported_revisions:
            issues.append(
                DocumentationIssue(
                    message=f"revision {report.revision!r} has more than one report",
                    path=document.path,
                )
            )
        else:
            reported_revisions[report.revision] = (document, report)
    for revision_id, (document, revision) in revisions.items():
        reported = reported_revisions.get(revision_id)
        if revision.status == "finalized" and reported is None:
            issues.append(
                DocumentationIssue(
                    message=f"finalized revision {revision_id!r} has no report",
                    path=document.path,
                )
            )
        elif revision.status == "finalized" and reported[1].finalization_review is None:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"finalized revision {revision_id!r} has no finalization review"
                    ),
                    path=reported[0].path,
                )
            )


def _validate_experiments(
    experiments: Mapping[str, tuple[MarkdownDocument, Experiment]],
    revisions: Mapping[str, tuple[MarkdownDocument, MethodRevision]],
    briefs: Mapping[str, dict[str, ExperimentBrief]],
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
        revision = revisions.get(experiment.revision)
        if revision is None:
            issues.append(
                DocumentationIssue(
                    message=f"unknown revision {experiment.revision!r}",
                    path=document.path,
                )
            )
            continue
        _, revision_metadata = revision
        if revision_metadata.status not in {"implemented", "finalized"}:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"experiment revision {experiment.revision!r} is "
                        f"{revision_metadata.status!r}, not implemented"
                    ),
                    path=document.path,
                )
            )
        brief = briefs.get(experiment.revision, {}).get(experiment.id)
        if brief is None:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"experiment id {experiment.id!r} does not match an "
                        f"experiment brief in revision {experiment.revision!r}"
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
        unknown_methods = set(experiment.methods) - set(revision_metadata.methods)
        if unknown_methods:
            issues.append(
                DocumentationIssue(
                    message=(
                        f"experiment {experiment.id!r} uses methods outside its "
                        "revision: " + ", ".join(sorted(unknown_methods))
                    ),
                    path=document.path,
                )
            )
        if repo_root is not None:
            _validate_experiment_assets(experiment, document, repo_root, issues)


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
