import csv
from pathlib import Path

# ==========================================
# CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[1]
RESULTS_DIR = BASE_DIR / "results"

WORKERS_FILE = RESULTS_DIR / "workers.csv"

PROPOSED_FILE = RESULTS_DIR / "proposed_results.csv"
BASELINE_FILE = RESULTS_DIR / "baseline_results.csv"

SUMMARY_FILE = RESULTS_DIR / "comparison_summary.csv"
UTILIZATION_FILE = RESULTS_DIR / "worker_utilization.csv"


# ==========================================
# LOAD CSV
# ==========================================

def load_csv(filename):

    with open(filename, newline="", encoding="utf-8") as file:
        return list(csv.DictReader(file))


# ==========================================
# JAIN'S FAIRNESS INDEX
# ==========================================

def calculate_jain_fairness(job_counts):

    total = sum(job_counts)
    squared_sum = sum(x ** 2 for x in job_counts)

    if squared_sum == 0:
        return 0.0

    return (total ** 2) / (
        len(job_counts) * squared_sum
    )


# ==========================================
# EVALUATE ONE ALGORITHM
# ==========================================

def evaluate_algorithm(results, worker_ids):

    total_requests = len(results)

    accepted = [
        row for row in results
        if row["status"] == "accepted"
    ]

    unmatched = total_requests - len(accepted)

    # Total offers sent
    offers_sent = sum(
        int(row["offers_sent"])
        for row in results
    )

    # Request coverage
    request_coverage = (
        len(accepted) / total_requests * 100
        if total_requests else 0
    )

    # Actual offer acceptance rate
    offer_acceptance_rate = (
        len(accepted) / offers_sent * 100
        if offers_sent else 0
    )

    # Mean travel distance
    distances = [
        float(row["distance_km"])
        for row in accepted
    ]

    mean_distance = (
        sum(distances) / len(distances)
        if distances else 0
    )

    # Count jobs for all workers
    job_counts = {
        worker_id: 0
        for worker_id in worker_ids
    }

    for row in accepted:

        worker_id = int(row["worker_id"])
        job_counts[worker_id] += 1

    # Jain's fairness index
    fairness = calculate_jain_fairness(
        list(job_counts.values())
    )

    return {
        "total_requests": total_requests,
        "accepted_requests": len(accepted),
        "unmatched_requests": unmatched,

        "request_coverage_percent": round(
            request_coverage, 2
        ),

        "offer_acceptance_rate_percent": round(
            offer_acceptance_rate, 2
        ),

        "mean_travel_distance_km": round(
            mean_distance, 2
        ),

        "total_offers_sent": offers_sent,

        "jain_fairness_index": round(
            fairness, 4
        ),

        "job_counts": job_counts
    }


# ==========================================
# MAIN EVALUATION
# ==========================================

def main():

    workers = load_csv(WORKERS_FILE)

    proposed = load_csv(PROPOSED_FILE)
    baseline = load_csv(BASELINE_FILE)

    worker_ids = [
        int(worker["worker_id"])
        for worker in workers
    ]

    proposed_metrics = evaluate_algorithm(
        proposed,
        worker_ids
    )

    baseline_metrics = evaluate_algorithm(
        baseline,
        worker_ids
    )

    print("\n====================================")
    print("       SEVASETU EVALUATION")
    print("====================================")

    print("\nPROPOSED MATCHER")

    for key, value in proposed_metrics.items():

        if key != "job_counts":
            print(f"{key}: {value}")

    print("\nNEAREST-AVAILABLE BASELINE")

    for key, value in baseline_metrics.items():

        if key != "job_counts":
            print(f"{key}: {value}")

    # SAVE COMPARISON SUMMARY

    metric_names = [
        "total_requests",
        "accepted_requests",
        "unmatched_requests",
        "request_coverage_percent",
        "offer_acceptance_rate_percent",
        "mean_travel_distance_km",
        "total_offers_sent",
        "jain_fairness_index"
    ]

    with open(
        SUMMARY_FILE,
        "w",
        newline="",
        encoding="utf-8"
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "metric",
                "proposed",
                "baseline"
            ]
        )

        writer.writeheader()

        for metric in metric_names:

            writer.writerow({
                "metric": metric,
                "proposed": proposed_metrics[metric],
                "baseline": baseline_metrics[metric]
            })

    # SAVE WORKER UTILIZATION

    with open(
        UTILIZATION_FILE,
        "w",
        newline="",
        encoding="utf-8"
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "worker_id",
                "proposed_jobs",
                "baseline_jobs"
            ]
        )

        writer.writeheader()

        for worker_id in worker_ids:

            writer.writerow({
                "worker_id": worker_id,
                "proposed_jobs": proposed_metrics[
                    "job_counts"
                ][worker_id],
                "baseline_jobs": baseline_metrics[
                    "job_counts"
                ][worker_id]
            })

    print("\n====================================")
    print("EVALUATION COMPLETED")
    print("====================================")

    print("Saved:", SUMMARY_FILE)
    print("Saved:", UTILIZATION_FILE)


if __name__ == "__main__":
    main()