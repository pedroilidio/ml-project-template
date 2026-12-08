"""Shared tracking constants and URI resolution without heavy dependencies."""

from __future__ import annotations

import os

DEFAULT_TRACKING_URI = "sqlite:///mlflow.db"


def resolve_tracking_uri(tracking_uri: str | None = None) -> str:
    """Resolve an explicit URI, then ``MLFLOW_TRACKING_URI``, then local SQLite."""

    return tracking_uri or os.environ.get("MLFLOW_TRACKING_URI") or DEFAULT_TRACKING_URI
