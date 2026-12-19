"""Validate a method documentation tree."""

from __future__ import annotations

import argparse
from collections.abc import Sequence
from pathlib import Path

from method_docs import DocumentationError, load_documentation


def main(argv: Sequence[str] | None = None) -> int:
    """Load a documentation tree and print any validation issues."""

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "docs_root",
        nargs="?",
        type=Path,
        default=Path("docs"),
        help="documentation root to validate (default: docs)",
    )
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=Path("."),
        help="repository root for code and asset checks (default: .)",
    )
    args = parser.parse_args(argv)
    try:
        index = load_documentation(args.docs_root, repo_root=args.repo_root)
    except DocumentationError as error:
        for issue in error.issues:
            print(issue)
        return 1
    print(f"Validated {len(index.documents)} documentation files.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
