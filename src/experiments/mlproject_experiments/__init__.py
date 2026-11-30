"""Experiment protocols, results, and the explicit kind registry.

Configuration specs live in :mod:`mlproject_core`; this package contains the
in-process protocol that experiment runners implement. The registry is deliberately
explicit: importing this module does not discover implementations by magic.
"""

from .base import Experiment, ExperimentContext, ExperimentResult
from .registry import available, get, register

__all__ = [
    "Experiment",
    "ExperimentContext",
    "ExperimentResult",
    "available",
    "get",
    "register",
]
