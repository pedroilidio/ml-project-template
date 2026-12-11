"""Command-line entry point for experiment preflight and runs."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from mlproject.config import load_config

from .preflight import run_preflight
from .prepared import prepare_experiment
from .tracking import run_and_log


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Run a configured ML experiment.")
    parser.add_argument(
        "--config",
        default="config/classification",
        help="Configuration file or directory (default: config/classification).",
    )
    parser.add_argument(
        "--experiment",
        default=None,
        help="Experiment name; required when the configuration has several.",
    )
    parser.add_argument(
        "--root",
        default=".",
        help="Root against which dataset paths are resolved (default: current directory).",
    )
    parser.add_argument(
        "--no-preflight",
        action="store_true",
        help="Run only static preflight checks.",
    )
    parser.add_argument(
        "--preflight-only",
        action="store_true",
        help="Run preflight and exit without starting the experiment.",
    )
    parser.add_argument(
        "--tracking-uri",
        default=None,
        help="MLflow tracking URI; defaults to MLFLOW_TRACKING_URI or sqlite:///mlflow.db.",
    )
    parser.add_argument(
        "--upload-artifacts",
        action="store_true",
        help="Upload per-fold trials and prediction arrays to MLflow (can be large).",
    )
    return parser


def _experiment_name(config, requested: str | None) -> str:
    if requested is not None:
        if requested not in config.experiments:
            raise ValueError(f"unknown experiment {requested!r}")
        return requested
    if len(config.experiments) != 1:
        raise ValueError(
            "configuration must contain exactly one experiment or --experiment must be given"
        )
    return next(iter(config.experiments))


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        config = load_config(args.config)
        experiment_name = _experiment_name(config, args.experiment)
        prepared = prepare_experiment(config, experiment_name, root=Path(args.root))
        report = run_preflight(prepared, dynamic=not args.no_preflight)
    except Exception as error:
        print(f"preflight failed: {error}", file=sys.stderr)
        return 1

    print(
        f"preflight passed: experiment={report.experiment_name} "
        f"models={list(report.models)} datasets={list(report.datasets)} "
        f"metrics={list(report.metrics)}"
    )
    for check in report.checks:
        print(
            f"  {check.model} / {check.dataset} / {check.metric}: "
            f"{check.value:.6g} via {check.prediction_method} "
            f"shape={check.prediction_shape}"
        )

    if args.preflight_only:
        return 0

    try:
        tracked = run_and_log(
            prepared,
            tracking_uri=args.tracking_uri,
            upload_artifacts=args.upload_artifacts,
        )
    except Exception as error:
        print(f"experiment failed: {error}", file=sys.stderr)
        return 1

    result = tracked.result
    print(f"experiment complete: {result.experiment_name} (run_id={tracked.run_id})")
    for aggregate in result.aggregates:
        print(
            f"  {aggregate.model_name} / {aggregate.dataset_name} / "
            f"{aggregate.metric_name}: {aggregate.mean:.6g} "
            f"± {aggregate.std:.6g} (n={aggregate.n_folds})"
        )
    return 0
