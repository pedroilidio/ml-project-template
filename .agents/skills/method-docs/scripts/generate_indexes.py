#!/usr/bin/env python3
"""Generate the method, revision, and experiment index pages from records."""

from __future__ import annotations

import argparse
from pathlib import Path

from method_docs import load_documentation
from method_docs.frontmatter import MarkdownDocument
from method_docs.models import Experiment, MethodRevision, MethodUnit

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


def _revision_link(revision_id: str, prefix: str = "") -> str:
    return f"[{revision_id}]({prefix}{revision_id}/revision.md)"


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
        "| Method | Kind | Current revision |",
        "| --- | --- | --- |",
    ]
    for document, method in methods:
        revision = method.current_revision
        revision_text = (
            _revision_link(revision, prefix="../revisions/")
            if revision is not None
            else "provisional"
        )
        method_id = document.path.parent.name
        table.append(
            f"| {_method_link(method_id)} | `{method.kind}` | {revision_text} |"
        )
    lines.append("\n".join(table))
    return "\n\n".join(lines) + "\n"


def _render_revisions(documents: tuple[MarkdownDocument, ...]) -> str:
    revisions = sorted(
        (document, document.metadata)
        for document in documents
        if isinstance(document.metadata, MethodRevision)
    )
    lines = _generated_header(
        "Revisions",
        "python .agents/skills/method-docs/scripts/generate_indexes.py",
    )
    lines.append(
        "Revisions are global records. A method's history is the set of "
        "revisions whose `methods` list includes it."
    )
    if not revisions:
        lines.append("No revisions yet.")
        return "\n\n".join(lines) + "\n"
    table = [
        "| Revision | Status | Methods | Report |",
        "| --- | --- | --- | --- |",
    ]
    for document, revision in revisions:
        revision_id = document.path.parent.name
        method_links = ", ".join(
            _method_link(method_id, prefix="../methods/")
            for method_id in revision.methods
        )
        report = document.path.with_name("report.md")
        report_text = (
            f"[report]({revision_id}/report.md)" if report.is_file() else "—"
        )
        table.append(
            f"| {_revision_link(revision_id)} | `{revision.status}` | "
            f"{method_links} | {report_text} |"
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
        "Experiment ids are the experiment-brief ids of their revisions. "
        "Their status is the lifecycle state of the experiment record."
    )
    if not experiments:
        lines.append("No experiments yet.")
        return "\n\n".join(lines) + "\n"
    table = [
        "| Experiment | Status | Revision |",
        "| --- | --- | --- |",
    ]
    for document, experiment in experiments:
        experiment_id = document.path.stem
        revision = _revision_link(experiment.revision, prefix="../revisions/")
        table.append(
            f"| [{experiment_id}]({experiment_id}.md) | `{experiment.status}` | "
            f"{revision} |"
        )
    lines.append("\n".join(table))
    return "\n\n".join(lines) + "\n"


def render_indexes(repo_root: Path) -> dict[Path, str]:
    documents = load_documentation(repo_root / "docs", repo_root=repo_root).documents
    return {
        repo_root / "docs/methods/README.md": _render_methods(documents),
        repo_root / "docs/revisions/README.md": _render_revisions(documents),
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
