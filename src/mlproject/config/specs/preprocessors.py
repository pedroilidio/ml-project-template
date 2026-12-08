"""Preprocessor configuration records."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import field

from pydantic.dataclasses import dataclass

from .common import (
    _STRICT,
    ParameterSpec,
    _validate_import_path,
    _validate_names,
    _validate_parameter_names,
)


@dataclass(frozen=True, kw_only=True, slots=True, config=_STRICT)
class PreprocessorSpec:
    """A transformer, its parameters, and optional nested components.

    ``parameters`` are constructor arguments. Each entry is a ``ParameterSpec`` with
    an explicit ``default``; adding a ``distribution`` makes it tunable. Nested
    ``preprocessors`` and ``wrappers`` are resolved recursively by the pipeline
    builder.
    """

    import_path: str
    parameters: Mapping[str, ParameterSpec] = field(default_factory=dict)
    preprocessors: tuple[str, ...] = field(default_factory=tuple)
    wrappers: tuple[str, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "preprocessor")
        _validate_parameter_names(self.parameters, "preprocessor")
        _validate_names(self.preprocessors, "preprocessor preprocessors")
        _validate_names(self.wrappers, "preprocessor wrappers")
