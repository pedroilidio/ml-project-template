"""Allowed revision and experiment lifecycle transitions."""

from __future__ import annotations

from collections.abc import Mapping

REVISION_TRANSITIONS: Mapping[str, frozenset[str]] = {
    "proposed": frozenset({"approved", "rejected", "deferred"}),
    "approved": frozenset({"implemented", "rejected", "deferred"}),
    "implemented": frozenset({"finalized", "rejected", "deferred"}),
}

EXPERIMENT_TRANSITIONS: Mapping[str, frozenset[str]] = {
    "designing": frozenset({"approved", "failed", "abandoned"}),
    "approved": frozenset({"implemented", "designing", "failed", "abandoned"}),
    "implemented": frozenset({"executed", "designing", "failed", "abandoned"}),
    "executed": frozenset({"analysed"}),
}
