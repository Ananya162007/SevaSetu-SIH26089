import csv
from pathlib import Path

import matplotlib.pyplot as plt


# ==========================================
# CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[1]

RESULTS_DIR = BASE_DIR / "results"

SUMMARY_FILE = RESULTS_DIR / "comparison_summary.csv"

GRAPHS_DIR = RESULTS_DIR / "graphs"

GRAPHS_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ==========================================
# LOAD EVALUATION RESULTS
# ==========================================

def load_metrics():

    metrics = {}

    with open(
        SUMMARY_FILE,
        newline="",
        encoding="utf-8"
    ) as file:

        reader = csv.DictReader(file)

        for row in reader:

            metrics[row["metric"]] = {
                "Proposed Matcher": float(row["proposed"]),
                "Nearest-Available Baseline": float(row["baseline"])
            }

    return metrics


# ==========================================
# GENERATE BAR GRAPH
# ==========================================

def create_comparison_graph(
    metrics,
    metric_name,
    title,
    ylabel,
    filename
):

    algorithms = [
        "Proposed Matcher",
        "Nearest-Available Baseline"
    ]

    values = [
        metrics[metric_name][algorithm]
        for algorithm in algorithms
    ]

    plt.figure(figsize=(9, 6))

    bars = plt.bar(
        algorithms,
        values,
        width=0.5
    )

    plt.title(
        title,
        fontsize=15,
        fontweight="bold"
    )

    plt.ylabel(
        ylabel,
        fontsize=12
    )

    plt.xlabel(
        "Matching Algorithm",
        fontsize=12
    )

    plt.xticks(rotation=8)

    plt.grid(
        axis="y",
        linestyle="--",
        alpha=0.4
    )

    for bar, value in zip(bars, values):

        plt.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height(),
            f"{value:.2f}",
            ha="center",
            va="bottom",
            fontsize=11
        )

    plt.tight_layout()

    output_path = GRAPHS_DIR / filename

    plt.savefig(
        output_path,
        dpi=300,
        bbox_inches="tight"
    )

    plt.close()

    print("Generated:", output_path)


# ==========================================
# MAIN
# ==========================================

def main():

    metrics = load_metrics()

    print("\n====================================")
    print("SEVASETU GRAPH GENERATION")
    print("====================================")

    create_comparison_graph(
        metrics,
        "request_coverage_percent",
        "Request Coverage Comparison",
        "Request Coverage (%)",
        "request_coverage.png"
    )

    create_comparison_graph(
        metrics,
        "offer_acceptance_rate_percent",
        "Offer Acceptance Rate Comparison",
        "Offer Acceptance Rate (%)",
        "offer_acceptance_rate.png"
    )

    create_comparison_graph(
        metrics,
        "mean_travel_distance_km",
        "Mean Travel Distance Comparison",
        "Mean Distance (km)",
        "mean_travel_distance.png"
    )

    create_comparison_graph(
        metrics,
        "jain_fairness_index",
        "Worker Allocation Fairness Comparison",
        "Jain's Fairness Index",
        "worker_fairness.png"
    )

    print("\n====================================")
    print("ALL GRAPHS GENERATED SUCCESSFULLY")
    print("====================================")


if __name__ == "__main__":
    main()