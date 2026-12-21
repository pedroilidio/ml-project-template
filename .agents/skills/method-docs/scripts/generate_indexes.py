#!/usr/bin/env python3
"""Generate the method, change, and experiment index pages from records."""

from __future__ import annotations

import argparse
from pathlib import Path

from method_docs import load_documentation
from method_docs.frontmatter import MarkdownDocument
from method_docs.models import Experiment, MethodChange, MethodUnit
from method_docs.versioning import VersionManifestDocument

DEFAULT_REPO_ROOT = Path(__file__).resolve().parents[4]


def _generated_header(title: str, command: str) -> list[str]:
    return [
        f"# {title}",
        "\n".join(
            [
                "> Generated from the documentation records by `generate_indexes.py`.",
                "> Do not edit by hand. From the repository root, regenerate with:",
                ">",
                f"> `{command}`",
                ">",
                "> Check with `--check`.",
            ]
        ),
    ]


def _method_link(method_id: str, prefix: str = "") -> str:
    return f"[{method_id}]({prefix}{method_id}/description.md)"


def _change_link(change_id: str, prefix: str = "") -> str:
    return f"[{change_id}]({prefix}{change_id}/change.md)"


def _render_methods(documents: tuple[MarkdownDocument, ...]) -> str:
    methods = sorted(
        (document, document.metadata)
        for document in documents
        if isinstance(document.metadata, MethodUnit)
    )
    lines = _generated_header(
        "Methods",
        "python .agents/skills/method-docs/scripts/generate_indexes.py",
    )
    lines.append(
        "The current method view is description, literature positioning, and "
        "results. The claim register is in `motivation.md` and updates with "
        "experiment evidence."
    )
    if not methods:
        lines.append("No method units yet.")
        return "\n\n".join(lines) + "\n"
    table = [
        "| Method | Kind | Current change | Current version |",
        "| --- | --- | --- | --- |",
    ]
    for document, method in methods:
        change = method.current_change
        change_text = (
            _change_link(change, prefix="../changes/")
            if change is not None
            else "provisional"
        )
        method_id = document.path.parent.name
        table.append(
            f"| {_method_link(method_id)} | `{method.kind}` | {change_text} | "
            f"{method.current_version or '—'} |"
        )
    lines.append("\n".join(table))
    return "\n\n".join(lines) + "\n"


def _render_changes(
    documents: tuple[MarkdownDocument, ...],
    manifests: dict[str, VersionManifestDocument],
) -> str:
    changes = sorted(
        (document, document.metadata)
        for document in documents
        if isinstance(document.metadata, MethodChange)
    )
    lines = _generated_header(
        "Changes",
        "python .agents/skills/method-docs/scripts/generate_indexes.py",
    )
    lines.append(
        "Changes are global records. A method's history is the set of "
        "changes whose `methods` list includes it."
    )
    if not changes:
        lines.append("No changes yet.")
        return "\n\n".join(lines) + "\n"
    table = [
        "| Change | Status | Primary | Active version | Methods | Report |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for document, change in changes:
        change_id = document.path.parent.name
        method_links = ", ".join(
            _method_link(method_id, prefix="../methods/")
            for method_id in change.methods
        )
        report = document.path.with_name("report.md")
        report_text = (
            f"[report]({change_id}/report.md)" if report.is_file() else "—"
        )
        primary = (
            f"claim `{change.primary_claim}`"
            if change.primary_claim is not None
            else f"decision: {change.primary_decision}"
        )
        manifest = manifests.get(change.id)
        version = manifest.manifest.active_version if manifest is not None else "—"
        table.append(
            f"| {_change_link(change_id)} | `{change.status}` | "
            f"{primary} | {version} | {method_links} | {report_text} |"
        )
    lines.append("\n".join(table))
    return "\n\n".join(lines) + "\n"


def _render_experiments(documents: tuple[MarkdownDocument, ...]) -> str:
    experiments = sorted(
        (document, document.metadata)
        for document in documents
        if isinstance(document.metadata, Experiment)
    )
    lines = _generated_header(
        "Experiments",
        "python .agents/skills/method-docs/scripts/generate_indexes.py",
    )
    lines.append(
        "Experiment ids are the experiment-brief ids of their changes. "
        "Their status is the lifecycle state of the experiment record."
    )
    if not experiments:
        lines.append("No experiments yet.")
        return "\n\n".join(lines) + "\n"
    table = [
        "| Experiment | Status | Change | Version |",
        "| --- | --- | --- | --- |",
    ]
    for document, experiment in experiments:
        experiment_id = document.path.stem
        change = _change_link(experiment.change, prefix="../changes/")
        table.append(
            f"| [{experiment_id}]({experiment_id}.md) | `{experiment.status}` | "
            f"{change} | {experiment.change_version or '—'} |"
        )
    lines.append("\n".join(table))
    return "\n\n".join(lines) + "\n"


def render_indexes(repo_root: Path) -> dict[Path, str]:
    index = load_documentation(repo_root / "docs", repo_root=repo_root)
    documents = index.documents
    manifests = dict(index.version_manifests)
    return {
        repo_root / "docs/methods/README.md": _render_methods(documents),
        repo_root / "docs/changes/README.md": _render_changes(documents, manifests),
        repo_root / "docs/experiments/README.md": _render_experiments(documents),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=DEFAULT_REPO_ROOT,
        help="Repository root that contains docs/.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Fail when the checked-in generated indexes differ.",
    )
    args = parser.parse_args(argv)
    root = args.repo_root.resolve()
    outputs = render_indexes(root)

    stale: list[Path] = []
    for path, content in outputs.items():
        current = path.read_text() if path.exists() else None
        if current != content:
            stale.append(path)
            if not args.check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content)

    if args.check:
        if stale:
            for path in stale:
                print(f"stale: {path}")
            return 1
        print("generated indexes are current")
        return 0

    for path in outputs:
        state = "updated" if path in stale else "unchanged"
        print(f"{state}: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
