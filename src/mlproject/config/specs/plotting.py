"""Plotting configuration records."""

from __future__ import annotations

from dataclasses import field
from typing import Literal

from pydantic.dataclasses import dataclass

from .common import _STRICT, _validate_unique


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class PlotStyle:
    """Shared defaults for figures and tables."""

    figure_size: tuple[float, float] = (6.0, 4.0)
    dpi: int = 300
    formats: tuple[Literal["pdf", "png", "svg"], ...] = ("pdf",)
    font_family: str = "DejaVu Sans"
    font_size: float = 9.0
    palette: str = "colorblind"
    transparent: bool = False

    def __post_init__(self) -> None:
        width, height = self.figure_size
        if width <= 0 or height <= 0:
            raise ValueError(f"figure_size must be positive, got {self.figure_size}")
        if self.dpi <= 0:
            raise ValueError(f"dpi must be positive, got {self.dpi}")
        if self.font_size <= 0:
            raise ValueError(f"font_size must be positive, got {self.font_size}")
        if not self.formats:
            raise ValueError("plotting needs at least one output format")
        _validate_unique(self.formats, "plotting formats")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class PlotConfig:
    """Plotting defaults and output formats."""

    defaults: PlotStyle = field(default_factory=PlotStyle)
