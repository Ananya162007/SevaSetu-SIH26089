import csv
import hashlib
from pathlib import Path

from ai_engine.simulation.utility_matcher import find_best_matches
from ai_engine.simulation.baseline_matcher import rank_nearest_workers


# ==========================================
# CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[1]
RESULTS_DIR = BASE_DIR / "results"

WORKERS_FILE = RESULTS_DIR / "workers.csv"
REQUESTS_FILE = RESULTS_DIR / "requests.csv"

ACCEPTANCE_PROBABILITY = 0.70
RANDOM_SEED = 42


# ==========================================
# LOAD WORKERS
# ==========================================

def load_workers():

    workers = []

    with open(WORKERS_FILE, newline="", encoding="utf-8") as file:

        reader = csv.DictReader(file)

        for row in reader:

            skills = [
                int(x)
                for x in row["skills"].split("|")
            ]

            skill_levels = {}

            for item in row["skill_levels"].split("|"):

                service_id, level = item.split(":")

                skill_levels[int(service_id)] = level

            workers.append({
                "worker_id": int(row["worker_id"]),
                "city": row["city"],
                "latitude": float(row["latitude"]),
                "longitude": float(row["longitude"]),
                "experience_years": int(row["experience_years"]),
                "is_available": row["is_available"].lower() == "true",
                "active_jobs": int(row["active_jobs"]),
                "completed_jobs": int(row["completed_jobs"]),
                "average_rating": float(row["average_rating"]),
                "verification_status": row["verification_status"],
                "skills": skills,
                "skill_levels": skill_levels
            })

    return workers


# ==========================================
# LOAD REQUESTS
# ==========================================

def load_requests():

    requests = []

    with open(REQUESTS_FILE, newline="", encoding="utf-8") as file:

        reader = csv.DictReader(file)

        for row in reader:

            requests.append({
                "request_id": int(row["request_id"]),
                "service_id": int(row["service_id"]),
                "service_name": row["service_name"],
                "city": row["city"],
                "latitude": float(row["latitude"]),
                "longitude": float(row["longitude"])
            })

    return requests


# ==========================================
# REPRODUCIBLE ACCEPTANCE MODEL
# ==========================================

def worker_accepts(request_id, worker_id):

    key = f"{RANDOM_SEED}-{request_id}-{worker_id}"

    digest = hashlib.sha256(
        key.encode("utf-8")
    ).hexdigest()

    random_value = int(digest[:16], 16) / (16 ** 16)

    return random_value < ACCEPTANCE_PROBABILITY


# ==========================================
# RUN ONE ALGORITHM
# ==========================================

def run_algorithm(workers, requests, algorithm_name):

    results = []

    for request in requests:

        # PROPOSED: RANK BY UTILITY
        if algorithm_name == "Proposed":

            candidates = find_best_matches(
                workers,
                request,
                top_n=len(workers)
            )

        # BASELINE: RANK BY DISTANCE
        else:

            candidates = rank_nearest_workers(
                workers,
                request
            )

        accepted_worker = None
        offers_sent = 0

        # BOTH ALGORITHMS USE THE SAME
        # SEQUENTIAL ACCEPTANCE PROCESS

        for candidate in candidates:

            offers_sent += 1

            if worker_accepts(
                request["request_id"],
                candidate["worker_id"]
            ):

                accepted_worker = candidate
                break

        # SAVE ACCEPTED RESULT

        if accepted_worker:

            results.append({
                "algorithm": algorithm_name,
                "request_id": request["request_id"],
                "service_name": request["service_name"],
                "status": "accepted",
                "worker_id": accepted_worker["worker_id"],
                "offers_sent": offers_sent,
                "distance_km": accepted_worker["distance_km"]
            })

        # SAVE UNMATCHED RESULT

        else:

            results.append({
                "algorithm": algorithm_name,
                "request_id": request["request_id"],
                "service_name": request["service_name"],
                "status": "unmatched",
                "worker_id": "",
                "offers_sent": offers_sent,
                "distance_km": ""
            })

    return results


# ==========================================
# SAVE RESULTS
# ==========================================

def save_results(results, filename):

    output_file = RESULTS_DIR / filename

    fieldnames = [
        "algorithm",
        "request_id",
        "service_name",
        "status",
        "worker_id",
        "offers_sent",
        "distance_km"
    ]

    with open(
        output_file,
        "w",
        newline="",
        encoding="utf-8"
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=fieldnames
        )

        writer.writeheader()
        writer.writerows(results)

    print(f"Saved: {output_file}")


# ==========================================
# MAIN
# ==========================================

def main():

    RESULTS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    workers = load_workers()
    requests = load_requests()

    print("\nSEVASETU EXPERIMENT")
    print("---------------------------")
    print("Workers:", len(workers))
    print("Requests:", len(requests))
    print("Acceptance probability:", ACCEPTANCE_PROBABILITY)

    proposed_results = run_algorithm(
        workers,
        requests,
        "Proposed"
    )

    baseline_results = run_algorithm(
        workers,
        requests,
        "Baseline"
    )

    save_results(
        proposed_results,
        "proposed_results.csv"
    )

    save_results(
        baseline_results,
        "baseline_results.csv"
    )

    print("\nEXPERIMENT COMPLETED")
    print("---------------------------")
    print("Proposed results:", len(proposed_results))
    print("Baseline results:", len(baseline_results))


if __name__ == "__main__":
    main()