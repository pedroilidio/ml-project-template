"""Command-line views for the method documentation workflow."""

from __future__ import annotations

import argparse
import json
import os
import sys
import tempfile
from pathlib import Path

from .bibliography import check_bibliography, render_bibliography
from .context import build_context, render_context
from .errors import DocumentationError
from .loader import load_documentation
from .packet import build_packet, packet_prompt, resolve_packet_target
from .scaffold import create_experiment, create_revision
from .schema import render_schema, render_schema_json
from .workflow import build_workflow_view, read_workflow_source, render_workflow_view

_REPO_ROOT = Path(__file__).resolve().parents[5]


def _load(repo_root: Path):
    return load_documentation(repo_root / "docs", repo_root=repo_root)


def _context(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
        data = build_context(
            index,
            args.repo_root,
            method_id=args.method,
            revision_id=args.revision,
            experiment_id=args.experiment,
        )
    except (DocumentationError, ValueError) as error:
        print(str(error), file=sys.stderr)
        return 1
    print(render_context(data, json_output=args.json), end="")
    return 0


def _packet(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
        target = resolve_packet_target(index, args.record_id, args.gate)
        diff_file = args.diff_file.resolve() if args.diff_file is not None else None
        content = build_packet(
            index,
            args.repo_root,
            target,
            request=args.request,
            include_linked=args.include_linked,
            diff_file=diff_file,
        )
    except (DocumentationError, ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    if args.out is not None:
        packet_path = args.out.resolve()
        packet_path.parent.mkdir(parents=True, exist_ok=True)
    else:
        descriptor, temp_name = tempfile.mkstemp(
            prefix=f"method-docs-{target.target_document.metadata.id}-",
            suffix=".md",
        )
        packet_path = Path(temp_name)
        os.close(descriptor)
    packet_path.write_text(content, encoding="utf-8")
    print(f"Wrote review packet: {packet_path}")
    print()
    print(packet_prompt(packet_path, args.gate))
    return 0


def _bib(args: argparse.Namespace) -> int:
    report = check_bibliography(args.repo_root, strict=args.strict)
    print(render_bibliography(report, json_output=args.json), end="")
    return 1 if report.errors else 0


def _schema(args: argparse.Namespace) -> int:
    try:
        output = (
            render_schema_json(args.type_name)
            if args.json
            else render_schema(args.type_name)
        )
    except ValueError as error:
        print(str(error), file=sys.stderr)
        return 1
    print(output, end="")
    return 0


def _workflow(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
        view = build_workflow_view(index, args.repo_root)
    except (DocumentationError, ValueError) as error:
        print(str(error), file=sys.stderr)
        return 2
    print(render_workflow_view(view, json_output=args.json), end="")
    return 0


def _source(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
    except DocumentationError as error:
        print(str(error), file=sys.stderr)
        return 2
    try:
        view = build_workflow_view(index, args.repo_root)
        result = read_workflow_source(view, args.repo_root, args.path)
    except (OSError, ValueError) as error:
        print(str(error), file=sys.stderr)
        return 3
    if args.json:
        print(json.dumps(result, indent=2, ensure_ascii=False) + "\n", end="")
    else:
        print(result["content"], end="")
    return 0


def _new(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
        if args.new_kind == "revision":
            revision_path, report_path = create_revision(
                index,
                args.repo_root,
                revision_id=args.revision_id,
                method_ids=args.method,
                title=args.title,
            )
            print(f"Created revision: {revision_path}")
            print(f"Created report: {report_path}")
        else:
            experiment_path = create_experiment(
                index,
                args.repo_root,
                brief_id=args.brief,
            )
            print(f"Created experiment: {experiment_path}")
    except (DocumentationError, ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    print("Created with proposed/designing status only; no gate is approved.")
    print(
        "Refresh generated indexes with "
        "`python .agents/skills/method-docs/scripts/generate_indexes.py`."
    )
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=_REPO_ROOT,
        help="Repository root; defaults to this checkout.",
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    context = subparsers.add_parser("context", help="show current method workflow state")
    selector = context.add_mutually_exclusive_group()
    selector.add_argument("--method", help="method id")
    selector.add_argument("--revision", help="revision id")
    selector.add_argument("--experiment", help="experiment id")
    context.add_argument("--json", action="store_true", help="emit JSON")
    context.set_defaults(handler=_context)

    packet = subparsers.add_parser("packet", help="build an independent review packet")
    packet.add_argument("record_id", help="record id or alias")
    packet.add_argument(
        "--gate",
        required=True,
        choices=("pre-approval", "design", "code", "finalization"),
    )
    packet.add_argument("--request", help="explicit user request and scope")
    packet.add_argument("--diff-file", type=Path, help="optional code diff for a code review")
    packet.add_argument(
        "--include-linked",
        action="store_true",
        help="include full linked revision and experiment records",
    )
    packet.add_argument("--out", type=Path, help="output path; default is a temporary file")
    packet.set_defaults(handler=_packet)

    bib = subparsers.add_parser("bib", help="check BibTeX keys and citations")
    bib.add_argument("--check", action="store_true", help="run the check")
    bib.add_argument("--strict", action="store_true", help="treat uncited entries as errors")
    bib.add_argument("--json", action="store_true", help="emit JSON")
    bib.set_defaults(handler=_bib)

    schema = subparsers.add_parser("schema", help="show fields for one record type")
    schema.add_argument("type_name", help="for example method_revision or method_unit")
    schema.add_argument("--json", action="store_true", help="emit JSON Schema")
    schema.set_defaults(handler=_schema)

    workflow = subparsers.add_parser(
        "workflow",
        help="show method records for read-only workflow inspection",
    )
    workflow.add_argument("--json", action="store_true", help="emit JSON")
    workflow.set_defaults(handler=_workflow)

    source = subparsers.add_parser(
        "source",
        help="read a text file referenced by the workflow records",
    )
    source.add_argument("--path", required=True, help="repository-relative path")
    source.add_argument("--json", action="store_true", help="emit JSON")
    source.set_defaults(handler=_source)

    new = subparsers.add_parser("new", help="create an empty revision or experiment shell")
    new_sub = new.add_subparsers(dest="new_kind", required=True)

    revision = new_sub.add_parser("revision", help="create a proposed revision and report")
    revision.add_argument("--id", dest="revision_id", required=True)
    revision.add_argument(
        "--method",
        action="append",
        required=True,
        help="method id; repeat for multiple methods",
    )
    revision.add_argument("--title", required=True)
    revision.set_defaults(handler=_new)

    experiment = new_sub.add_parser(
        "experiment",
        help="create a designing experiment from an experiment brief",
    )
    experiment.add_argument("--from-brief", dest="brief", required=True)
    experiment.set_defaults(handler=_new)
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    args.repo_root = args.repo_root.resolve()
    return args.handler(args)
