"""Shared parameter specifications and validation helpers."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import field
from typing import Any, Literal

from pydantic import ConfigDict
from pydantic.dataclasses import dataclass

_STRICT = ConfigDict(extra="forbid")

DistributionName = Literal["int", "float", "categorical"]
TaskType = Literal["classification", "regression"]


def _validate_import_path(value: str, kind: str) -> None:
    text = value.strip()
    if not text:
        raise ValueError(f"{kind} import_path must not be empty")
    if "." not in text:
        raise ValueError(f"{kind} import_path must be a dotted import path, got {value!r}")


def _validate_unique(items: tuple[str, ...], kind: str) -> None:
    if len(set(items)) != len(items):
        raise ValueError(f"{kind} must not contain duplicates, got {items!r}")


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class ParameterSpec:
    """A fixed constructor argument or a sampled hyperparameter.

    ``default`` is always the fallback value. A parameter is tuned if and only if
    ``distribution`` is set; in that case the distribution-specific fields must be
    present. Fixed parameters must not carry search fields.
    """

    default: Any
    distribution: DistributionName | None = None
    low: float | None = None
    high: float | None = None
    step: float | None = None
    log: bool = False
    choices: tuple[Any, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        has_search_fields = (
            self.low is not None
            or self.high is not None
            or self.step is not None
            or self.log
            or bool(self.choices)
        )
        if self.distribution is None:
            if has_search_fields:
                raise ValueError(
                    "fixed parameters must not define low/high/step/log/choices; "
                    "add a distribution to tune the parameter"
                )
            return

        if self.distribution == "categorical":
            self._validate_categorical()
        elif self.distribution in ("int", "float"):
            self._validate_numeric()
        else:  # pragma: no cover - Literal validation should make this unreachable
            raise ValueError(f"unsupported distribution: {self.distribution!r}")

    def _validate_categorical(self) -> None:
        if self.low is not None or self.high is not None or self.step is not None:
            raise ValueError("categorical parameters must not define low/high/step")
        if self.log:
            raise ValueError("categorical parameters must not set log")
        if not self.choices:
            raise ValueError("categorical parameters need a non-empty choices list")
        seen: set[str] = set()
        for choice in self.choices:
            key = repr(choice)
            if key in seen:
                raise ValueError(f"categorical choices must be unique, got duplicate {choice!r}")
            seen.add(key)
        if self.default not in self.choices:
            raise ValueError(
                f"categorical default {self.default!r} is not one of the choices {self.choices!r}"
            )

    def _validate_numeric(self) -> None:
        if self.choices:
            raise ValueError("numeric parameters must not define choices")
        if self.low is None or self.high is None:
            raise ValueError(f"{self.distribution} parameters need both low and high")
        if self.low > self.high:
            raise ValueError(f"low must be <= high, got {self.low} > {self.high}")
        if self.step is not None and self.step <= 0:
            raise ValueError(f"step must be positive, got {self.step}")
        if self.log and self.step is not None:
            raise ValueError("step is not supported when log is true")
        if self.log and self.low <= 0:
            raise ValueError("log-scale parameters need low > 0")

        if self.distribution == "int":
            for name, value in (("low", self.low), ("high", self.high), ("step", self.step)):
                if value is not None and not float(value).is_integer():
                    raise ValueError(f"integer distribution {name} must be integral, got {value}")
            if self.log and self.low < 1:
                raise ValueError("integer log-scale parameters need low >= 1")
            if isinstance(self.default, bool) or not isinstance(self.default, int):
                raise ValueError(
                    f"integer distribution default must be an int, got {self.default!r}"
                )
        else:
            if isinstance(self.default, bool) or not isinstance(self.default, (int, float)):
                raise ValueError(
                    f"float distribution default must be numeric, got {self.default!r}"
                )

        if not (self.low <= float(self.default) <= self.high):
            raise ValueError(f"default {self.default!r} must lie within [{self.low}, {self.high}]")
        if self.log and float(self.default) <= 0:
            raise ValueError("log-scale default must be > 0")


def _validate_parameter_names(parameters: Mapping[str, ParameterSpec], kind: str) -> None:
    if any(not name.strip() for name in parameters):
        raise ValueError(f"{kind} parameter names must not be empty")


def _validate_names(items: tuple[str, ...], kind: str) -> None:
    _validate_unique(items, kind)
    if any(not item.strip() for item in items):
        raise ValueError(f"{kind} must not contain empty names")
