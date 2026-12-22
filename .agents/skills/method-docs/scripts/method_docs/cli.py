"""Command-line views for the method documentation workflow."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
from dataclasses import asdict, replace
from pathlib import Path

import yaml

from .bibliography import check_bibliography, render_bibliography
from .context import build_context, render_context
from .editing import apply_append, preview_append
from .errors import DocumentationError
from .loader import load_documentation
from .migration import migrate_method_docs, render_migration_report
from .models import MethodChange, VersionManifest
from .navigation import (
    folder_outline,
    parse_file,
    render_tree,
    section_content,
)
from .navigation import outline as document_outline
from .packet import build_packet, packet_prompt, resolve_packet_target
from .recency import recent_changes, render_recent_changes
from .scaffold import create_change, create_experiment
from .schema import render_schema, render_schema_json
from .transitions import (
    TransitionError,
    approve_change,
    approve_design,
    defer_change,
    finalize_change,
    reject_change,
    render_transition_receipt,
)
from .versioning import (
    candidate_entry,
    render_version_manifest,
    resolve_commit,
    version_manifest_path,
)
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
            change_id=args.change,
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
        if args.version is not None:
            if target.change_document is None:
                raise ValueError("--version requires a change-linked record")
            change_id = target.change_document.metadata.id
            manifest_document = index.version_manifests.get(change_id)
            if manifest_document is None:
                raise ValueError(f"change {change_id!r} has no version manifest")
            version = next(
                (
                    item
                    for item in manifest_document.manifest.versions
                    if item.id == args.version
                ),
                None,
            )
            if version is None:
                raise ValueError(
                    f"change {change_id!r} has no version {args.version!r}"
                )
            relative = (
                target.target_document.path.resolve()
                .relative_to(args.repo_root.resolve())
                .as_posix()
            )
            showed = subprocess.run(
                ["git", "show", f"{version.commit}:{relative}"],
                cwd=args.repo_root,
                capture_output=True,
                text=True,
                check=False,
            )
            if showed.returncode != 0:
                raise ValueError(
                    f"version {version.id!r} commit does not contain {relative!r}"
                )
            if showed.stdout != target.target_document.path.read_text(encoding="utf-8"):
                raise ValueError(
                    f"working-tree {relative!r} differs from version "
                    f"{version.id!r}; commit the candidate or update the version"
                )
            target = replace(
                target,
                version=version,
                version_manifest=manifest_document.manifest,
            )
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
        if args.new_kind == "change":
            change_path, report_path = create_change(
                index,
                args.repo_root,
                change_id=args.change_id,
                method_ids=args.method,
                title=args.title,
                primary_claim=args.primary_claim,
                primary_decision=args.primary_decision,
                secondary_claims=args.secondary_claim,
            )
            print(f"Created change: {change_path}")
            print(f"Created report: {report_path}")
        else:
            experiment_path = create_experiment(
                index,
                args.repo_root,
                brief_id=args.brief,
                change_version=args.change_version,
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


def _version_list(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
    except DocumentationError as error:
        print(str(error), file=sys.stderr)
        return 1
    change_ids = (
        [args.change]
        if args.change is not None
        else sorted(index.version_manifests)
    )
    payload = []
    for change_id in change_ids:
        document = index.version_manifests.get(change_id)
        if document is None:
            if args.change is not None:
                print(f"change {change_id!r} has no versions", file=sys.stderr)
                return 1
            continue
        payload.append(
            {
                "change": change_id,
                "active_version": document.manifest.active_version,
                "versions": [
                    {
                        "id": version.id,
                        "parent": version.parent,
                        "commit": version.commit,
                        "state": version.state,
                        "change_class": version.change_class,
                        "summary": version.summary,
                        "evidence": list(version.evidence),
                    }
                    for version in document.manifest.versions
                ],
            }
        )
    if args.json:
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    else:
        for item in payload:
            print(
                f"{item['change']}: active {item['active_version']}"
            )
            for version in item["versions"]:
                print(
                    f"  {version['id']} — {version['state']}; "
                    f"{version['change_class']}; {version['commit'][:12]}; "
                    f"{version['summary']}"
                )
    return 0


def _version_show(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
    except DocumentationError as error:
        print(str(error), file=sys.stderr)
        return 1
    document = index.version_manifests.get(args.change)
    if document is None:
        print(f"change {args.change!r} has no versions", file=sys.stderr)
        return 1
    if args.version is None:
        if args.json:
            print(
                json.dumps(
                    asdict(document.manifest),
                    indent=2,
                    ensure_ascii=False,
                    default=str,
                )
            )
        else:
            print(render_version_manifest(document.manifest), end="")
        return 0
    version = next(
        (item for item in document.manifest.versions if item.id == args.version),
        None,
    )
    if version is None:
        print(
            f"change {args.change!r} has no version {args.version!r}",
            file=sys.stderr,
        )
        return 1
    if args.json:
        print(
            json.dumps(
                asdict(version),
                indent=2,
                ensure_ascii=False,
                default=str,
            )
        )
    else:
        print(yaml.safe_dump(asdict(version), sort_keys=False, allow_unicode=True), end="")
    return 0


def _version_record(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
        change_document = index.by_id.get(args.change)
        if change_document is None or not isinstance(
            change_document.metadata, MethodChange
        ):
            raise ValueError(f"unknown change {args.change!r}")
        change = change_document.metadata
        if change.status != "proposed":
            raise ValueError(
                f"change {change.id!r} is {change.status!r}; set it to "
                "'proposed' before recording a new candidate version"
            )
        commit = resolve_commit(args.repo_root, args.commit)
        relative = (
            change_document.path.resolve()
            .relative_to(args.repo_root.resolve())
            .as_posix()
        )
        showed = subprocess.run(
            ["git", "show", f"{commit}:{relative}"],
            cwd=args.repo_root,
            capture_output=True,
            text=True,
            check=False,
        )
        if showed.returncode != 0:
            raise ValueError(
                f"candidate commit {commit!r} does not contain {relative!r}"
            )
        if showed.stdout != change_document.path.read_text(encoding="utf-8"):
            raise ValueError(
                f"{relative!r} differs from candidate commit {commit!r}; "
                "commit the candidate content first"
            )
        current = index.version_manifests.get(change.id)
        parent = args.parent
        if parent is None and current is not None:
            parent = current.manifest.active_version
        versions = current.manifest.versions if current is not None else ()
        if any(version.id == args.version_id for version in versions):
            raise ValueError(
                f"change {change.id!r} already has version {args.version_id!r}"
            )
        if parent is not None and not any(
            version.id == parent for version in versions
        ):
            raise ValueError(f"unknown parent version {parent!r}")
        entry = candidate_entry(
            version_id=args.version_id,
            commit=commit,
            change_class=args.change_class,
            summary=args.summary,
            parent=parent,
        )
        manifest = VersionManifest(
            change=change.id,
            active_version=args.version_id,
            versions=(*versions, entry),
        )
        path = version_manifest_path(args.repo_root, change.id)
        path.parent.mkdir(parents=True, exist_ok=True)
        previous = path.read_text(encoding="utf-8") if path.exists() else None
        path.write_text(render_version_manifest(manifest), encoding="utf-8")
        try:
            load_documentation(args.repo_root / "docs", repo_root=args.repo_root)
        except DocumentationError:
            if previous is None:
                path.unlink(missing_ok=True)
            else:
                path.write_text(previous, encoding="utf-8")
            raise
    except (DocumentationError, ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    print(f"Recorded candidate version {args.version_id} for {change.id}: {path}")
    print("The change remains proposed; no gate is approved.")
    return 0


def _version_diff(args: argparse.Namespace) -> int:
    try:
        index = _load(args.repo_root)
        document = index.version_manifests.get(args.change)
        if document is None:
            raise ValueError(f"change {args.change!r} has no versions")
        by_id = {version.id: version for version in document.manifest.versions}
        for version_id in (args.from_version, args.to_version):
            if version_id not in by_id:
                raise ValueError(
                    f"change {args.change!r} has no version {version_id!r}"
                )
        result = subprocess.run(
            [
                "git",
                "diff",
                by_id[args.from_version].commit,
                by_id[args.to_version].commit,
            ],
            cwd=args.repo_root,
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode != 0:
            raise ValueError(result.stderr.strip() or "git diff failed")
        if args.json:
            print(
                json.dumps(
                    {
                        "change": args.change,
                        "from": args.from_version,
                        "to": args.to_version,
                        "diff": result.stdout,
                    },
                    indent=2,
                    ensure_ascii=False,
                )
            )
        else:
            print(result.stdout, end="")
    except (DocumentationError, ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


def _path(repo_root: Path, value: str) -> Path:
    path = Path(value)
    return path if path.is_absolute() else repo_root / path


def _outline(args: argparse.Namespace) -> int:
    try:
        path = _path(args.repo_root, args.path)
        if path.is_dir():
            if args.section is not None:
                raise ValueError("--section is only valid for a file outline")
            data = folder_outline(
                path,
                repo_root=args.repo_root,
                recursive=args.recursive,
                summary_limit=args.summary_chars,
            )
            if args.markdown:
                print(f"# {data['directory']}")
                for entry in data["files"]:
                    print(f"- `{entry['path']}` — {entry.get('title') or 'untitled'}")
                    if entry["summary"]:
                        suffix = " [truncated]" if entry["summary_truncated"] else ""
                        print(f"  - {entry['summary']}{suffix}")
            else:
                print(json.dumps(data, indent=2, ensure_ascii=False))
            return 0
        document = parse_file(
            path,
            repo_root=args.repo_root,
            summary_limit=args.summary_chars,
        )
        if args.markdown:
            print(render_tree(document, parent=args.section), end="")
        else:
            print(
                json.dumps(
                    document_outline(document, parent=args.section),
                    indent=2,
                    ensure_ascii=False,
                )
            )
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


def _transition(args: argparse.Namespace) -> int:
    try:
        if args.transition_kind == "approve":
            receipt = approve_change(
                args.repo_root,
                args.change,
                version_id=args.version,
                note=args.note,
                dry_run=args.dry_run,
            )
        elif args.transition_kind == "reject":
            receipt = reject_change(
                args.repo_root,
                args.change,
                version_id=args.version,
                note=args.note,
                dry_run=args.dry_run,
            )
        elif args.transition_kind == "defer":
            receipt = defer_change(
                args.repo_root,
                args.change,
                version_id=args.version,
                note=args.note,
                dry_run=args.dry_run,
            )
        elif args.transition_kind == "approve-design":
            receipt = approve_design(
                args.repo_root,
                args.experiment,
                note=args.note,
                dry_run=args.dry_run,
            )
        elif args.transition_kind == "finalize":
            receipt = finalize_change(
                args.repo_root,
                args.change,
                version_id=args.version,
                note=args.note,
                evidence_waiver=args.evidence_waiver,
                dry_run=args.dry_run,
            )
        else:
            raise ValueError(f"unknown transition {args.transition_kind!r}")
    except (DocumentationError, TransitionError, OSError, ValueError) as error:
        print(str(error), file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(receipt, indent=2, ensure_ascii=False))
    else:
        print(render_transition_receipt(receipt), end="")
    return 0


def _show(args: argparse.Namespace) -> int:
    try:
        path = _path(args.repo_root, args.path)
        if path.is_dir():
            raise ValueError("show requires a Markdown file")
        if args.content and args.section is None:
            raise ValueError("--content requires --section")
        document = parse_file(
            path,
            repo_root=args.repo_root,
            summary_limit=args.summary_chars,
        )
        if args.content:
            data = section_content(document, args.section)
            if args.markdown:
                print(data["content"], end="")
            else:
                print(json.dumps(data, indent=2, ensure_ascii=False))
            return 0
        if args.section is not None:
            data = document_outline(document, parent=args.section)
            if args.markdown:
                print(render_tree(document, parent=args.section), end="")
            else:
                print(json.dumps(data, indent=2, ensure_ascii=False))
            return 0
        data = document_outline(document)
        if args.markdown:
            print(render_tree(document), end="")
        else:
            print(json.dumps(data, indent=2, ensure_ascii=False))
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


def _edit(args: argparse.Namespace) -> int:
    try:
        if args.edit_kind != "append":
            raise ValueError(f"unsupported edit {args.edit_kind!r}")
        text = (
            Path(args.text_file).read_text(encoding="utf-8")
            if args.text_file is not None
            else args.text
        )
        if text is None:
            raise ValueError("provide --text or --text-file")
        if args.dry_run:
            data = preview_append(
                args.path,
                args.section,
                text,
                if_match=args.if_match,
                repo_root=args.repo_root,
                parent=args.parent,
            )
        else:
            data = apply_append(
                args.path,
                args.section,
                text,
                if_match=args.if_match,
                repo_root=args.repo_root,
                docs_root=args.docs_root,
                parent=args.parent,
            )
        print(json.dumps(data, indent=2, ensure_ascii=False))
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


def _recent(args: argparse.Namespace) -> int:
    try:
        data = recent_changes(
            args.repo_root,
            docs_path=args.docs_path,
            limit=args.limit,
        )
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    print(render_recent_changes(data, json_output=args.json), end="")
    return 0


def _migrate(args: argparse.Namespace) -> int:
    try:
        docs_root = (
            Path(args.docs_root)
            if args.docs_root is not None
            else None
        )
        result = migrate_method_docs(
            args.repo_root,
            docs_root=docs_root,
            apply=args.apply,
        )
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    print(render_migration_report(result), end="")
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
    selector.add_argument("--change", help="change id")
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
    packet.add_argument("--version", help="review a formal change version")
    packet.add_argument("--request", help="explicit user request and scope")
    packet.add_argument("--diff-file", type=Path, help="optional code diff for a code review")
    packet.add_argument(
        "--include-linked",
        action="store_true",
        help="include full linked change and experiment records",
    )
    packet.add_argument("--out", type=Path, help="output path; default is a temporary file")
    packet.set_defaults(handler=_packet)

    bib = subparsers.add_parser("bib", help="check BibTeX keys and citations")
    bib.add_argument("--check", action="store_true", help="run the check")
    bib.add_argument("--strict", action="store_true", help="treat uncited entries as errors")
    bib.add_argument("--json", action="store_true", help="emit JSON")
    bib.set_defaults(handler=_bib)

    schema = subparsers.add_parser("schema", help="show fields for one record type")
    schema.add_argument("type_name", help="for example method_change or method_unit")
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

    outline = subparsers.add_parser(
        "outline",
        help="show immediate section or file summaries without bodies",
    )
    outline.add_argument("path", help="repository-relative Markdown file or directory")
    outline.add_argument("--section", help="section numeric path, slug, or prefix")
    outline.add_argument("--summary-chars", type=int, default=200)
    outline.add_argument(
        "--recursive",
        action="store_true",
        help="recursively list Markdown files for a directory",
    )
    outline.add_argument(
        "--markdown",
        action="store_true",
        help="emit a human tree instead of JSON",
    )
    outline.set_defaults(handler=_outline)

    show = subparsers.add_parser(
        "show",
        help="show section summaries or one section's content",
    )
    show.add_argument("path", help="repository-relative Markdown file")
    show.add_argument("--section", help="section numeric path, slug, or prefix")
    show.add_argument(
        "--content",
        action="store_true",
        help="return the selected section content instead of child summaries",
    )
    show.add_argument("--summary-chars", type=int, default=200)
    show.add_argument(
        "--markdown",
        action="store_true",
        help="emit a human view instead of JSON",
    )
    show.set_defaults(handler=_show)

    edit = subparsers.add_parser(
        "edit",
        help="edit one section without loading the surrounding file",
    )
    edit_sub = edit.add_subparsers(dest="edit_kind", required=True)
    append = edit_sub.add_parser(
        "append",
        help="append a paragraph to a section's own body",
    )
    append.add_argument("path", help="repository-relative Markdown file")
    append.add_argument("--section", required=True, help="section selector")
    append.add_argument("--parent", help="parent section for a relative selector")
    append.add_argument("--text", help="paragraph text")
    append.add_argument("--text-file", help="read paragraph text from a file")
    append.add_argument("--if-match", required=True, help="current document fingerprint")
    append.add_argument(
        "--dry-run",
        action="store_true",
        help="preview the insertion without writing",
    )
    append.add_argument("--docs-root", help="docs root for validation")
    append.set_defaults(handler=_edit)

    recent = subparsers.add_parser(
        "recent",
        help="show recent commits affecting docs",
    )
    recent.add_argument("--limit", type=int, default=20)
    recent.add_argument("--docs-path", default="docs")
    recent.add_argument("--json", action="store_true", help="emit JSON")
    recent.set_defaults(handler=_recent)

    migrate = subparsers.add_parser(
        "migrate",
        help="convert historical revision records to change records",
    )
    migrate.add_argument("--docs-root", help="docs root; defaults to docs")
    migrate.add_argument(
        "--apply",
        action="store_true",
        help="write the migration; default is a dry run",
    )
    migrate.set_defaults(handler=_migrate)

    version = subparsers.add_parser(
        "version",
        help="inspect or record formal change versions",
    )
    version_sub = version.add_subparsers(dest="version_kind", required=True)

    version_list = version_sub.add_parser("list", help="list change versions")
    version_list.add_argument("change", nargs="?", help="optional change id")
    version_list.add_argument("--json", action="store_true", help="emit JSON")
    version_list.set_defaults(handler=_version_list)

    version_show = version_sub.add_parser("show", help="show a change version manifest")
    version_show.add_argument("change", help="change id")
    version_show.add_argument("version", nargs="?", help="optional version id")
    version_show.add_argument("--json", action="store_true", help="emit JSON")
    version_show.set_defaults(handler=_version_show)

    version_record = version_sub.add_parser(
        "record",
        help="record a committed candidate version",
    )
    version_record.add_argument("--change", required=True, help="change id")
    version_record.add_argument("--id", dest="version_id", required=True)
    version_record.add_argument("--commit", default="HEAD")
    version_record.add_argument("--parent", help="parent version id")
    version_record.add_argument(
        "--change-class",
        required=True,
        choices=("method", "design", "analysis", "implementation", "presentation"),
    )
    version_record.add_argument("--summary", required=True)
    version_record.set_defaults(handler=_version_record)

    version_diff = version_sub.add_parser("diff", help="diff two change versions")
    version_diff.add_argument("change", help="change id")
    version_diff.add_argument("from_version", metavar="FROM", help="older version id")
    version_diff.add_argument("to_version", metavar="TO", help="newer version id")
    version_diff.add_argument("--json", action="store_true", help="emit JSON")
    version_diff.set_defaults(handler=_version_diff)

    transition = subparsers.add_parser(
        "transition",
        help="record a validated user decision on a change",
    )
    transition_sub = transition.add_subparsers(dest="transition_kind", required=True)

    approve = transition_sub.add_parser(
        "approve",
        help="record the user's first-gate approval of a proposed change",
    )
    approve.add_argument("--change", required=True, help="change id")
    approve.add_argument("--version", help="active version id; checked against the manifest")
    approve.add_argument("--note", help="status-history note; defaults to the DSH gate note")
    approve.add_argument(
        "--dry-run",
        action="store_true",
        help="validate and show the plan without writing records",
    )
    approve.add_argument("--json", action="store_true", help="emit JSON")
    approve.set_defaults(handler=_transition)

    for action, description in (
        ("reject", "reject a change"),
        ("defer", "defer a change"),
    ):
        close = transition_sub.add_parser(
            action,
            help=f"record the user's terminal decision to {description}",
        )
        close.add_argument("--change", required=True, help="change id")
        close.add_argument(
            "--version",
            help="active version id; checked against the manifest",
        )
        close.add_argument(
            "--note",
            required=True,
            help="required status-history reason for the terminal decision",
        )
        close.add_argument(
            "--dry-run",
            action="store_true",
            help="validate and show the plan without writing records",
        )
        close.add_argument("--json", action="store_true", help="emit JSON")
        close.set_defaults(handler=_transition)

    design = transition_sub.add_parser(
        "approve-design",
        help="record the user's decision to end an experiment design loop",
    )
    design.add_argument("--experiment", required=True, help="experiment id")
    design.add_argument(
        "--note",
        help="status-history note; defaults to the DSH design-gate note",
    )
    design.add_argument(
        "--dry-run",
        action="store_true",
        help="validate and show the plan without writing records",
    )
    design.add_argument("--json", action="store_true", help="emit JSON")
    design.set_defaults(handler=_transition)

    finalize = transition_sub.add_parser(
        "finalize",
        help="record the user's finalization of an implemented change",
    )
    finalize.add_argument("--change", required=True, help="change id")
    finalize.add_argument(
        "--version",
        help="active version id; checked against the manifest",
    )
    finalize.add_argument(
        "--note",
        help="status-history note; defaults to the DSH finalization note",
    )
    finalize.add_argument(
        "--evidence-waiver",
        help=(
            "required user waiver when a method/design/analysis finalization has "
            "no analysed experiment evidence"
        ),
    )
    finalize.add_argument(
        "--dry-run",
        action="store_true",
        help="validate and show the plan without writing records",
    )
    finalize.add_argument("--json", action="store_true", help="emit JSON")
    finalize.set_defaults(handler=_transition)

    new = subparsers.add_parser("new", help="create an empty change or experiment shell")
    new_sub = new.add_subparsers(dest="new_kind", required=True)

    change = new_sub.add_parser("change", help="create a proposed change and report")
    change.add_argument("--id", dest="change_id", required=True)
    change.add_argument(
        "--method",
        action="append",
        required=True,
        help="method id; repeat for multiple methods",
    )
    change.add_argument("--title", required=True)
    primary = change.add_mutually_exclusive_group(required=True)
    primary.add_argument("--primary-claim", help="claim id central to this change")
    primary.add_argument(
        "--primary-decision",
        help="the decision this change is intended to settle",
    )
    change.add_argument(
        "--secondary-claim",
        action="append",
        default=[],
        help="secondary associated claim id; repeatable",
    )
    change.set_defaults(handler=_new)

    experiment = new_sub.add_parser(
        "experiment",
        help="create a designing experiment from an experiment brief",
    )
    experiment.add_argument("--from-brief", dest="brief", required=True)
    experiment.add_argument(
        "--version",
        dest="change_version",
        help="change version id; defaults to the active version when versioned",
    )
    experiment.set_defaults(handler=_new)
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    args.repo_root = args.repo_root.resolve()
    return args.handler(args)
