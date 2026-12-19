"""Command-line entry point for experiment preflight and runs."""

from __future__ import annotations

import argparse
import shlex
import sys
from pathlib import Path

from mlproject.config import load_config

from .outputs import write_experiment_outputs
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
    parser.add_argument(
        "--no-resume",
        action="store_true",
        help="Ignore an existing checkpoint and start a fresh run.",
    )
    parser.add_argument(
        "--no-wait",
        action="store_true",
        help="Fail instead of waiting for another process holding the run lock.",
    )
    parser.add_argument(
        "--checkpoint-dir",
        type=Path,
        default=None,
        help="Checkpoint directory (default: runs/checkpoints).",
    )
    parser.add_argument(
        "--jobs",
        type=int,
        default=1,
        help="Number of worker processes for independent folds (default: 1).",
    )
    parser.add_argument(
        "--output-dir",
        default=None,
        help=(
            "Directory for result CSV and critical-difference files; "
            "defaults to <root>/reports/<experiment>."
        ),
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
            resume=not args.no_resume,
            checkpoint_dir=args.checkpoint_dir,
            wait_for_lock=not args.no_wait,
            jobs=args.jobs,
            run_command=shlex.join(getattr(sys, "orig_argv", [sys.executable, *sys.argv])),
        )
    except Exception as error:
        print(f"experiment failed: {error}", file=sys.stderr)
        return 1

    result = tracked.result
    print(
        f"experiment complete: {result.experiment_name} (run_id={tracked.run_id}); "
        f"resumed={tracked.resumed_folds}, executed={tracked.executed_folds}"
    )
    for aggregate in result.aggregates:
        print(
            f"  {aggregate.model_name} / {aggregate.dataset_name} / "
            f"{aggregate.metric_name}: {aggregate.mean:.6g} "
            f"± {aggregate.std:.6g} (n={aggregate.n_folds})"
        )

    output_dir = (
        Path(args.output_dir)
        if args.output_dir is not None
        else Path(args.root) / "reports" / experiment_name
    )
    try:
        outputs = write_experiment_outputs(
            result,
            config,
            output_dir,
            run_id=tracked.run_id,
        )
    except Exception as error:
        print(f"results output failed: {error}", file=sys.stderr)
        return 1

    print(f"results written to {outputs.directory}")
    for path in (
        outputs.manifest,
        outputs.results_csv,
        outputs.folds_csv,
        outputs.critical_difference_scores_csv,
        outputs.average_ranks_csv,
        outputs.nemenyi_pvalues_csv,
        outputs.friedman_test,
    ):
        if path is not None:
            print(f"  {path}")
    for path in outputs.critical_difference:
        print(f"  {path}")
    if not outputs.critical_difference:
        print(
            "critical-difference diagram skipped: requires at least three models and two datasets"
        )
    return 0
