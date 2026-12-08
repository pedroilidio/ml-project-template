"""Wrapper configuration records."""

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
class WrapperSpec:
    """A meta-estimator, its parameters, and optional nested components.

    ``estimator_argument`` names the constructor argument that receives the wrapped
    object. Most sklearn single-estimator wrappers use ``estimator``; a few use a
    different name (for example ``regressor``).

    ``parameters`` are constructor arguments. Each entry is a ``ParameterSpec`` with
    an explicit ``default``; adding a ``distribution`` makes it tunable. Parameters
    must not set ``estimator_argument``: the builder supplies that argument with the
    wrapped object.
    """

    import_path: str
    estimator_argument: str = "estimator"
    parameters: Mapping[str, ParameterSpec] = field(default_factory=dict)
    preprocessors: tuple[str, ...] = field(default_factory=tuple)
    wrappers: tuple[str, ...] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        _validate_import_path(self.import_path, "wrapper")
        if not self.estimator_argument.strip():
            raise ValueError("wrapper estimator_argument must not be empty")
        _validate_parameter_names(self.parameters, "wrapper")
        _validate_names(self.preprocessors, "wrapper preprocessors")
        _validate_names(self.wrappers, "wrapper wrappers")
        if self.estimator_argument in self.parameters:
            raise ValueError(
                "wrapper parameters must not set its estimator argument "
                f"{self.estimator_argument!r}"
            )
