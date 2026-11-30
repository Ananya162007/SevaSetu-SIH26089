import csv
from pathlib import Path

import matplotlib.pyplot as plt


# Project directories
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Find the actual experimental comparison CSV
csv_files = list(PROJECT_ROOT.rglob("comparison_summary.csv"))

# Exclude unnecessary folders
csv_files = [
    f for f in csv_files
    if ".venv" not in f.parts
    and "node_modules" not in f.parts
    and "dist" not in f.parts
]

if not csv_files:
    raise FileNotFoundError(
        "Could not find comparison_summary.csv in the project."
    )

CSV_PATH = csv_files[0]

# Output directories
OUTPUT_DIRECTORIES = [
    PROJECT_ROOT / "frontend" / "public" / "graphs",
    CSV_PATH.parent / "graph"
]

for directory in OUTPUT_DIRECTORIES:
    directory.mkdir(parents=True, exist_ok=True)


# Read experimental results
with open(CSV_PATH, "r", newline="", encoding="utf-8") as file:
    reader = csv.DictReader(file)
    results = {
        row["metric"]: {
            "proposed": float(row["proposed"]),
            "baseline": float(row["baseline"])
        }
        for row in reader
    }


# Graph configuration
graphs = [
    {
        "metric": "request_coverage_percent",
        "filename": "request_coverage.png",
        "title": "Request Coverage Comparison",
        "ylabel": "Request Coverage (%)",
        "description": "Percentage of service requests successfully covered."
    },
    {
        "metric": "offer_acceptance_rate_percent",
        "filename": "offer_acceptance_rate.png",
        "title": "Offer Acceptance Rate",
        "ylabel": "Acceptance Rate (%)",
        "description": "Percentage of offers accepted by workers."
    },
    {
        "metric": "mean_travel_distance_km",
        "filename": "mean_travel_distance.png",
        "title": "Mean Travel Distance",
        "ylabel": "Travel Distance (km)",
        "description": "Average distance travelled for service allocation."
    },
    {
        "metric": "jain_fairness_index",
        "filename": "worker_fairness.png",
        "title": "Worker Allocation Fairness",
        "ylabel": "Jain Fairness Index",
        "description": "Fairness of workload distribution among workers."
    }
]


def generate_bar_chart(graph):
    metric = graph["metric"]

    if metric not in results:
        raise ValueError(f"Missing metric in CSV: {metric}")

    baseline = results[metric]["baseline"]
    proposed = results[metric]["proposed"]

    labels = ["Baseline Algorithm", "Proposed Algorithm"]
    values = [baseline, proposed]

    fig, ax = plt.subplots(figsize=(9, 5))

    bars = ax.bar(
        labels,
        values,
        width=0.5,
        edgecolor="black"
    )

    ax.set_title(
        graph["title"],
        fontsize=16,
        fontweight="bold",
        pad=18
    )

    ax.set_ylabel(graph["ylabel"], fontsize=11)
    ax.set_ylim(0, max(values) * 1.20 if max(values) > 0 else 1)

    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.set_axisbelow(True)

    # Display exact values above each bar
    for bar, value in zip(bars, values):
        ax.annotate(
            f"{value:g}",
            xy=(bar.get_x() + bar.get_width() / 2, bar.get_height()),
            xytext=(0, 7),
            textcoords="offset points",
            ha="center",
            fontsize=12,
            fontweight="bold"
        )

    plt.figtext(
        0.5,
        0.01,
        graph["description"],
        ha="center",
        fontsize=9
    )

    plt.tight_layout(rect=[0, 0.06, 1, 1])

    for directory in OUTPUT_DIRECTORIES:
        output_path = directory / graph["filename"]
        fig.savefig(output_path, dpi=200, bbox_inches="tight")
        print(f"Generated: {output_path}")

    plt.close(fig)


# Generate all four graphs
for graph in graphs:
    generate_bar_chart(graph)

print("\nSUCCESS: All four comparison bar charts generated!")