"""Shared plotting style helpers."""

from __future__ import annotations

import re
from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

import matplotlib.pyplot as plt

from mlproject.config import PlotStyle


@contextmanager
def use_style(style: PlotStyle) -> Generator[None]:
    """Apply ``style`` to matplotlib for the duration of the context."""

    with plt.rc_context(
        {
            "figure.figsize": style.figure_size,
            "figure.dpi": style.dpi,
            "savefig.dpi": style.dpi,
            "savefig.transparent": style.transparent,
            "savefig.bbox": "tight",
            "font.family": style.font_family,
            "font.size": style.font_size,
        }
    ):
        yield


def slugify(value: Any) -> str:
    """Return a filename-safe representation of a facet value."""

    text = re.sub(r"[^A-Za-z0-9_.-]+", "_", str(value)).strip("_")
    return text or "all"


def label(name: str) -> str:
    """Turn an internal identifier into a readable axis or table label."""

    return name.replace("_", " ").strip().title()
