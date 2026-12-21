"""Load the versions.yaml sidecars for method changes."""

from __future__ import annotations

import subprocess
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path

import yaml
from pydantic import TypeAdapter, ValidationError

from .errors import DocumentationError, DocumentationIssue
from .frontmatter import load_yaml_mapping
from .models import VersionEntry, VersionManifest

_MANIFEST_ADAPTER = TypeAdapter(VersionManifest)


@dataclass(frozen=True, kw_only=True, slots=True)
class VersionManifestDocument:
    """One parsed versions.yaml and the path it was read from."""

    path: Path
    manifest: VersionManifest


def parse_version_manifest(text: str, *, path: Path) -> VersionManifest:
    """Parse one version manifest YAML document."""

    try:
        raw = load_yaml_mapping(text, path=path, label="version manifest YAML")
    except DocumentationError as error:
        raise DocumentationError(error.issues[0].message, path=path) from error
    try:
        return _MANIFEST_ADAPTER.validate_python(raw)
    except ValidationError as error:
        details: list[str] = []
        for item in error.errors():
            location = ".".join(str(part) for part in item["loc"]) or "<root>"
            details.append(f"{location}: {item['msg']}")
        raise DocumentationError(
            "invalid version manifest: " + "; ".join(details),
            path=path,
        ) from error


def load_version_manifests(
    root: Path,
) -> tuple[tuple[VersionManifestDocument, ...], list[DocumentationIssue]]:
    """Load every versions.yaml below a documentation root."""

    if root.is_file():
        paths = (root,) if root.name == "versions.yaml" else ()
    elif root.is_dir():
        paths = tuple(sorted(root.rglob("versions.yaml")))
    else:
        raise DocumentationError(f"documentation root does not exist: {root}", path=root)

    documents: list[VersionManifestDocument] = []
    issues: list[DocumentationIssue] = []
    for path in paths:
        try:
            text = path.read_text(encoding="utf-8")
        except OSError as error:
            issues.append(DocumentationIssue(message=str(error), path=path))
            continue
        try:
            manifest = parse_version_manifest(text, path=path)
        except DocumentationError as error:
            issues.extend(error.issues)
            continue
        documents.append(VersionManifestDocument(path=path, manifest=manifest))
    return tuple(documents), issues


def version_manifest_path(repo_root: Path, change_id: str) -> Path:
    """Return the canonical sidecar path for one change."""

    return repo_root / "docs/changes" / change_id / "versions.yaml"


def render_version_manifest(manifest: VersionManifest) -> str:
    """Serialize a version manifest as YAML."""

    return yaml.safe_dump(
        asdict(manifest),
        sort_keys=False,
        allow_unicode=True,
        width=1000,
    )


def load_manifest_at(path: Path) -> VersionManifest:
    """Read one version manifest from a path."""

    return parse_version_manifest(path.read_text(encoding="utf-8"), path=path)


def resolve_commit(repo_root: Path, commit: str) -> str:
    """Resolve a commit-ish to a full commit hash."""

    result = subprocess.run(
        ["git", "rev-parse", "--verify", f"{commit}^{{commit}}"],
        cwd=repo_root,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        raise ValueError(f"unknown Git commit {commit!r}")
    return result.stdout.strip()


def candidate_entry(
    *,
    version_id: str,
    commit: str,
    change_class: str,
    summary: str,
    parent: str | None,
) -> VersionEntry:
    """Build the initial manifest entry for a candidate version."""

    return VersionEntry(
        id=version_id,
        parent=parent,
        commit=commit,
        state="candidate",
        change_class=change_class,
        summary=summary,
        created_at=datetime.now().astimezone(),
    )
