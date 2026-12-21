from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import pytest
import yaml
from test_loader import _build_valid_tree

from method_docs import DocumentationError, load_documentation
from method_docs.cli import main


def _manifest(*, evidence: list[str] | None = None, reviews: bool = True) -> dict:
    data = {
        "change": "change-example",
        "active_version": "v1",
        "versions": [
            {
                "id": "v1",
                "commit": "a" * 40,
                "state": "finalized",
                "change_class": "method",
                "summary": "Final method version",
                "created_at": "2026-01-01T10:00:00+01:00",
                "approved_at": "2026-01-01T11:00:00+01:00",
                "finalized_at": "2026-01-02T10:00:00+01:00",
                "reviews": (
                    [
                        {
                            "gate": "pre-approval",
                            "round": 1,
                            "reviewer": "independent-subagent",
                            "verdict": "ready",
                            "reviewed_at": "2026-01-01T10:30:00+01:00",
                        },
                        {
                            "gate": "finalization",
                            "round": 1,
                            "reviewer": "independent-subagent",
                            "verdict": "ready",
                            "reviewed_at": "2026-01-02T09:00:00+01:00",
                        },
                    ]
                    if reviews
                    else []
                ),
                "evidence": ["exp-example"] if evidence is None else evidence,
            }
        ],
    }
    return data


def _versioned_tree(tmp_path: Path, *, manifest: dict | None = None) -> Path:
    docs = _build_valid_tree(tmp_path)
    change_dir = docs / "changes/change-example"
    old_dir = docs / "methods/method-example/changes/change-example"
    change_dir.mkdir(parents=True, exist_ok=True)
    shutil.move(str(old_dir / "change.md"), str(change_dir / "change.md"))
    shutil.move(str(old_dir / "report.md"), str(change_dir / "report.md"))
    report = change_dir / "report.md"
    report.write_text(
        report.read_text(encoding="utf-8")
        .replace("../../../../experiments/exp-example.md", "../../experiments/exp-example.md")
        .replace("change: change-example", "change: change-example\nversion: v1"),
        encoding="utf-8",
    )
    method = docs / "methods/method-example/description.md"
    method.write_text(
        method.read_text(encoding="utf-8").replace(
            "current_change: change-example",
            "current_change: change-example\ncurrent_version: v1",
        ),
        encoding="utf-8",
    )
    experiment = docs / "experiments/exp-example.md"
    experiment.write_text(
        experiment.read_text(encoding="utf-8").replace(
            "change: change-example",
            "change: change-example\nchange_version: v1",
        ),
        encoding="utf-8",
    )
    (change_dir / "versions.yaml").write_text(
        yaml.safe_dump(manifest or _manifest(), sort_keys=False),
        encoding="utf-8",
    )
    return docs


def test_versioned_change_loads_and_indexes_manifest(tmp_path: Path) -> None:
    docs = _versioned_tree(tmp_path)

    index = load_documentation(docs, repo_root=tmp_path)

    assert "change-example" in index.version_manifests
    manifest = index.version_manifests["change-example"].manifest
    assert manifest.active_version == "v1"
    assert manifest.versions[0].evidence == ("exp-example",)


def test_finalized_version_requires_evidence_or_waiver(tmp_path: Path) -> None:
    docs = _versioned_tree(tmp_path, manifest=_manifest(evidence=[]))

    with pytest.raises(DocumentationError, match="no analysed experiment evidence"):
        load_documentation(docs, repo_root=tmp_path)


def test_versioned_change_requires_pre_approval_review(tmp_path: Path) -> None:
    docs = _versioned_tree(tmp_path, manifest=_manifest(reviews=False))

    with pytest.raises(DocumentationError, match="no pre-approval review"):
        load_documentation(docs, repo_root=tmp_path)


def test_current_version_must_be_finalized(tmp_path: Path) -> None:
    docs = _versioned_tree(tmp_path)
    manifest_path = docs / "changes/change-example/versions.yaml"
    data = yaml.safe_load(manifest_path.read_text(encoding="utf-8"))
    data["versions"][0]["state"] = "implemented"
    manifest_path.write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")

    with pytest.raises(DocumentationError, match="not 'finalized'"):
        load_documentation(docs, repo_root=tmp_path)


def _run(repo: Path, *args: str) -> int:
    return main(["--repo-root", str(repo), *args])


def test_version_list_and_show(tmp_path: Path, capsys) -> None:
    _versioned_tree(tmp_path)

    assert _run(tmp_path, "version", "list", "--json") == 0
    listed = __import__("json").loads(capsys.readouterr().out)
    assert listed[0]["change"] == "change-example"
    assert listed[0]["active_version"] == "v1"
    assert listed[0]["versions"][0]["state"] == "finalized"

    assert _run(tmp_path, "version", "show", "change-example", "v1", "--json") == 0
    shown = __import__("json").loads(capsys.readouterr().out)
    assert shown["id"] == "v1"
    assert shown["evidence"] == ["exp-example"]


def test_version_record_requires_proposed_change_and_candidate_commit(
    tmp_path: Path,
    capsys,
) -> None:
    docs = _build_valid_tree(tmp_path)
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.name", "Test"], cwd=tmp_path, check=True)
    subprocess.run(["git", "add", "docs"], cwd=tmp_path, check=True)
    subprocess.run(["git", "commit", "-q", "-m", "initial"], cwd=tmp_path, check=True)
    assert (
        _run(
            tmp_path,
            "new",
            "change",
            "--id",
            "change-second",
            "--method",
            "method-example",
            "--title",
            "Second change",
            "--primary-decision",
            "Test the second decision.",
        )
        == 0
    )
    subprocess.run(["git", "add", "docs"], cwd=tmp_path, check=True)
    subprocess.run(["git", "commit", "-q", "-m", "candidate"], cwd=tmp_path, check=True)

    assert (
        _run(
            tmp_path,
            "version",
            "record",
            "--change",
            "change-second",
            "--id",
            "v1",
            "--commit",
            "HEAD",
            "--change-class",
            "method",
            "--summary",
            "First candidate",
        )
        == 0
    )
    manifest = tmp_path / "docs/changes/change-second/versions.yaml"
    assert manifest.is_file()
    index = load_documentation(docs, repo_root=tmp_path)
    assert index.version_manifests["change-second"].manifest.active_version == "v1"


def test_version_diff_returns_git_diff(tmp_path: Path, capsys) -> None:
    _versioned_tree(tmp_path)
    manifest_path = tmp_path / "docs/changes/change-example/versions.yaml"
    data = yaml.safe_load(manifest_path.read_text(encoding="utf-8"))
    old = data["versions"][0]["commit"]
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.name", "Test"], cwd=tmp_path, check=True)
    subprocess.run(["git", "add", "docs"], cwd=tmp_path, check=True)
    subprocess.run(["git", "commit", "-q", "-m", "one"], cwd=tmp_path, check=True)
    one = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=tmp_path, text=True).strip()
    (tmp_path / "docs/change-note.txt").write_text("two\n", encoding="utf-8")
    subprocess.run(["git", "add", "docs/change-note.txt"], cwd=tmp_path, check=True)
    subprocess.run(["git", "commit", "-q", "-m", "two"], cwd=tmp_path, check=True)
    two = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=tmp_path, text=True).strip()
    data["versions"][0]["commit"] = one
    data["versions"] = [
        data["versions"][0],
        {
            "id": "v2",
            "parent": "v1",
            "commit": two,
            "state": "candidate",
            "change_class": "implementation",
            "summary": "Implementation update",
            "created_at": "2026-01-03T10:00:00+01:00",
        },
    ]
    manifest_path.write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")
    assert _run(tmp_path, "version", "diff", "change-example", "v1", "v2") == 0
    assert "change-note" in capsys.readouterr().out
    assert old


def test_packet_can_review_a_version_commit(tmp_path: Path, capsys) -> None:
    docs = _versioned_tree(tmp_path)
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=tmp_path, check=True)
    subprocess.run(["git", "config", "user.name", "Test"], cwd=tmp_path, check=True)
    subprocess.run(["git", "add", "docs"], cwd=tmp_path, check=True)
    subprocess.run(["git", "commit", "-q", "-m", "one"], cwd=tmp_path, check=True)
    commit = subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=tmp_path, text=True
    ).strip()
    manifest_path = docs / "changes/change-example/versions.yaml"
    data = yaml.safe_load(manifest_path.read_text(encoding="utf-8"))
    data["versions"][0]["commit"] = commit
    manifest_path.write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")
    output = tmp_path / "packet.md"

    assert (
        _run(
            tmp_path,
            "packet",
            "change-example",
            "--gate",
            "pre-approval",
            "--version",
            "v1",
            "--out",
            str(output),
        )
        == 0
    )
    assert "## Frozen version" in output.read_text(encoding="utf-8")
    assert commit in output.read_text(encoding="utf-8")
    capsys.readouterr()
