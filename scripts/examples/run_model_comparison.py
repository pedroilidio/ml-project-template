"""Run the benchmark and save a Friedman/Nemenyi critical-difference diagram."""

from __future__ import annotations

import argparse
from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import pandas as pd
from matplotlib import pyplot as plt

from mlproject.config import load_config
from mlproject.evaluation import compare_models
from mlproject.experiments import prepare_experiment, run_and_log
from mlproject.plotting import plot_critical_difference

REPO_ROOT = Path(__file__).resolve().parents[2]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", default="config/benchmark")
    parser.add_argument("--experiment", default="benchmark")
    parser.add_argument("--metric", default="accuracy")
    parser.add_argument("--tracking-uri", default=None)
    parser.add_argument("--output-dir", default=str(REPO_ROOT / "reports" / "benchmark"))
    parser.add_argument(
        "--upload-artifacts",
        action="store_true",
        help="Upload per-fold trials and prediction arrays to MLflow (can be large).",
    )
    args = parser.parse_args()

    config = load_config(args.config)
    prepared = prepare_experiment(config, args.experiment, root=REPO_ROOT)
    tracked = run_and_log(
        prepared,
        tracking_uri=args.tracking_uri,
        upload_artifacts=args.upload_artifacts,
    )
    result = tracked.result

    scores = pd.DataFrame(
        index=list(prepared.selection.datasets),
        columns=list(prepared.selection.models),
        dtype=float,
    )
    for aggregate in result.aggregates:
        if aggregate.metric_name == args.metric:
            scores.loc[aggregate.dataset_name, aggregate.model_name] = aggregate.mean

    if scores.isna().any().any():
        raise ValueError(f"missing {args.metric!r} scores for some model/dataset combinations")

    comparison = compare_models(
        scores,
        higher_is_better=config.metrics[args.metric].higher_is_better,
    )
    output = Path(args.output_dir)
    output.mkdir(parents=True, exist_ok=True)
    scores.to_csv(output / "mean_scores.csv")
    comparison.average_ranks.rename("average_rank").to_csv(output / "average_ranks.csv")
    comparison.nemenyi_pvalues.to_csv(output / "nemenyi_pvalues.csv")
    (output / "friedman_test.txt").write_text(
        f"statistic={comparison.friedman_statistic:.12g}\n"
        f"p_value={comparison.friedman_pvalue:.12g}\n",
        encoding="utf-8",
    )

    figure = plot_critical_difference(
        comparison.average_ranks,
        comparison.nemenyi_pvalues,
        title=f"{args.experiment}: {args.metric}",
    )
    figure.savefig(output / "critical_difference.pdf", bbox_inches="tight")
    figure.savefig(output / "critical_difference.png", bbox_inches="tight", dpi=300)
    plt.close(figure)

    print(f"MLflow run_id: {tracked.run_id}")
    print(f"Friedman statistic: {comparison.friedman_statistic:.6g}")
    print(f"Friedman p-value: {comparison.friedman_pvalue:.6g}")
    print("Average ranks:")
    print(comparison.average_ranks.to_string())
    print(f"Wrote {output}")


if __name__ == "__main__":
    main()
