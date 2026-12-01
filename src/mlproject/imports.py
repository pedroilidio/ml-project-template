"""Resolve dotted import paths consistently across the project."""

from __future__ import annotations

import importlib
from typing import Any


class ImportPathError(ValueError):
    """Raised when a dotted import path cannot resolve to a callable object."""


def import_attribute(import_path: str, kind: str) -> Any:
    """Import and return a callable attribute named by ``import_path``."""

    module_name, separator, attribute = import_path.rpartition(".")
    if not separator:
        raise ImportPathError(f"{kind} import_path must be a dotted path, got {import_path!r}")
    try:
        module = importlib.import_module(module_name)
    except ImportError as error:
        raise ImportPathError(f"could not import {kind} module {module_name!r}: {error}") from error
    try:
        imported = getattr(module, attribute)
    except AttributeError as error:
        raise ImportPathError(
            f"{kind} module {module_name!r} has no attribute {attribute!r}"
        ) from error
    if not callable(imported):
        raise ImportPathError(f"{kind} import path {import_path!r} is not callable")
    return imported
