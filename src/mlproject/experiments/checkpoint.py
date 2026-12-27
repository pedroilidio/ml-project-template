"""Fold-level resume cache and run lock for nested-CV experiments.

The cache is operational state, not a results store: MLflow remains the source
of truth, and the cache is removed after a successful parent-run finalization.
"""

from __future__ import annotations

import json
import logging
import os
import pickle
import re
import time
from collections.abc import Generator
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import Any

try:
    import fcntl
except ImportError:  # pragma: no cover - target environment is POSIX
    fcntl = None  # type: ignore[assignment]

from .runner import FoldKey, FoldResult

_CHECKPOINT_VERSION = 1
_LOGGER = logging.getLogger(__name__)


class CheckpointError(ValueError):
    """Raised when a checkpoint cannot be used safely."""


@dataclass(frozen=True, kw_only=True, slots=True)
class ParentState:
    """The MLflow parent run associated with one checkpoint directory."""

    run_id: str
    experiment_name: str
    config_hash: str
    tracking_uri: str
    git_commit: str


def _safe_name(value: str) -> str:
    return re.sub(r"[^A-Za-z0-9_.-]+", "_", value)


def _atomic_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.{os.getpid()}.tmp")
    try:
        temporary.write_text(json.dumps(payload, indent=2, sort_keys=True), encoding="utf-8")
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def _atomic_pickle(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.{os.getpid()}.tmp")
    try:
        with temporary.open("wb") as handle:
            pickle.dump(payload, handle, protocol=pickle.HIGHEST_PROTOCOL)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def _fold_payload(
    key: FoldKey,
    fold: FoldResult,
    *,
    dataset_digest: str,
    split_hash: str,
) -> dict[str, Any]:
    return {
        "version": _CHECKPOINT_VERSION,
        "key": {
            "model": key.model_name,
            "dataset": key.dataset_name,
            "outer_fold": key.outer_fold,
        },
        "dataset_digest": dataset_digest,
        "split_hash": split_hash,
        "experiment_name": fold.experiment_name,
        "study_name": fold.study_name,
        "best_params": dict(fold.best_params),
        "best_inner_value": fold.best_inner_value,
        "inner_scores": tuple(fold.inner_scores),
        "scores": {
            name: {
                "metric_name": score.metric_name,
                "value": score.value,
                "prediction_method": score.prediction_method,
                "prediction_shape": tuple(score.prediction_shape),
                "prediction": score.prediction,
            }
            for name, score in fold.scores.items()
        },
        "test_row_ids": fold.test_row_ids,
        "trials": fold.trials,
    }


def _fold_from_payload(payload: dict[str, Any]) -> FoldResult:
    from types import MappingProxyType

    from mlproject.evaluation import ScoringResult

    scores = {
        name: ScoringResult(
            metric_name=value["metric_name"],
            value=float(value["value"]),
            prediction_method=str(value["prediction_method"]),
            prediction_shape=tuple(value["prediction_shape"]),
            prediction=value["prediction"],
        )
        for name, value in payload["scores"].items()
    }
    return FoldResult(
        experiment_name=str(payload["experiment_name"]),
        model_name=str(payload["key"]["model"]),
        dataset_name=str(payload["key"]["dataset"]),
        outer_fold=int(payload["key"]["outer_fold"]),
        study_name=str(payload["study_name"]),
        best_params=MappingProxyType(dict(payload["best_params"])),
        best_inner_value=float(payload["best_inner_value"]),
        inner_scores=tuple(float(value) for value in payload["inner_scores"]),
        scores=MappingProxyType(scores),
        test_row_ids=payload["test_row_ids"],
        trials=payload["trials"],
        dataset_digest=str(payload["dataset_digest"]),
        split_hash=str(payload["split_hash"]),
    )


class CheckpointStore:
    """Read and write one experiment/config checkpoint directory."""

    def __init__(
        self,
        *,
        experiment_name: str,
        config_hash: str,
        tracking_uri: str,
        root: Path,
    ) -> None:
        self.experiment_name = experiment_name
        self.config_hash = config_hash
        self.tracking_uri = tracking_uri
        self.root = Path(root) / _safe_name(experiment_name) / config_hash
        self.root.mkdir(parents=True, exist_ok=True)
        self._lock_handle = None

    @contextmanager
    def lock(
        self, *, wait: bool = True, poll_seconds: float = 30.0
    ) -> Generator[None]:
        """Hold an exclusive run-level file lock for the duration of the run."""

        if fcntl is None:  # pragma: no cover - target environment is POSIX
            raise CheckpointError("file locking is not supported on this platform")
        lock_path = self.root / "run.lock"
        handle = lock_path.open("a+")
        try:
            while True:
                try:
                    fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
                    break
                except BlockingIOError:
                    if not wait:
                        raise CheckpointError(
                            f"another process is running {self.experiment_name!r}; "
                            "use --no-wait to fail instead of waiting"
                        ) from None
                    _LOGGER.info(
                        "another process is running %s; waiting for the run lock",
                        self.experiment_name,
                    )
                    time.sleep(poll_seconds)
            self._lock_handle = handle
            yield
        finally:
            if self._lock_handle is not None:
                fcntl.flock(self._lock_handle.fileno(), fcntl.LOCK_UN)
                self._lock_handle.close()
                self._lock_handle = None
            else:
                handle.close()

    def parent_path(self) -> Path:
        return self.root / "parent.json"

    def load_parent(self) -> ParentState | None:
        path = self.parent_path()
        if not path.is_file():
            return None
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
            state = ParentState(
                run_id=str(payload["run_id"]),
                experiment_name=str(payload["experiment_name"]),
                config_hash=str(payload["config_hash"]),
                tracking_uri=str(payload["tracking_uri"]),
                git_commit=str(payload.get("git_commit", "")),
            )
        except (OSError, ValueError, KeyError, TypeError) as error:
            _LOGGER.warning("ignoring invalid checkpoint parent state: %s", error)
            return None
        if (
            state.experiment_name != self.experiment_name
            or state.config_hash != self.config_hash
            or state.tracking_uri != self.tracking_uri
        ):
            return None
        return state

    def save_parent(self, state: ParentState) -> None:
        payload = {
            "run_id": state.run_id,
            "experiment_name": state.experiment_name,
            "config_hash": state.config_hash,
            "tracking_uri": state.tracking_uri,
            "git_commit": state.git_commit,
        }
        _atomic_json(self.parent_path(), payload)

    def fold_path(self, key: FoldKey) -> Path:
        return (
            self.root
            / "folds"
            / (
                f"{_safe_name(key.dataset_name)}__{_safe_name(key.model_name)}"
                f"__fold{key.outer_fold:02d}.pkl"
            )
        )

    def load_fold(
        self,
        key: FoldKey,
        *,
        dataset_digest: str,
        split_hash: str,
    ) -> FoldResult | None:
        path = self.fold_path(key)
        if not path.is_file():
            return None
        try:
            with path.open("rb") as handle:
                payload = pickle.load(handle)
            if payload.get("version") != _CHECKPOINT_VERSION:
                raise CheckpointError("unsupported checkpoint version")
            saved_key = payload["key"]
            if (
                saved_key["model"] != key.model_name
                or saved_key["dataset"] != key.dataset_name
                or int(saved_key["outer_fold"]) != key.outer_fold
            ):
                raise CheckpointError("checkpoint key does not match the requested fold")
            if payload["dataset_digest"] != dataset_digest:
                raise CheckpointError("dataset digest changed")
            if payload["split_hash"] != split_hash:
                raise CheckpointError("split hash changed")
            return _fold_from_payload(payload)
        except (
            OSError,
            EOFError,
            pickle.UnpicklingError,
            ValueError,
            KeyError,
            TypeError,
        ) as error:
            _LOGGER.warning("ignoring invalid checkpoint for %s: %s", key, error)
            return None

    def save_fold(
        self,
        key: FoldKey,
        fold: FoldResult,
        *,
        dataset_digest: str,
        split_hash: str,
    ) -> None:
        _atomic_pickle(
            self.fold_path(key),
            _fold_payload(
                key,
                fold,
                dataset_digest=dataset_digest,
                split_hash=split_hash,
            ),
        )

    def clear_folds(self) -> None:
        """Remove fold records while keeping the parent completion marker."""

        folds = self.root / "folds"
        if folds.is_dir():
            for path in folds.iterdir():
                if path.is_file():
                    path.unlink(missing_ok=True)

    def clear_state(self) -> None:
        """Remove fold and parent state while keeping the run lock file."""

        self.parent_path().unlink(missing_ok=True)
        self.clear_folds()
