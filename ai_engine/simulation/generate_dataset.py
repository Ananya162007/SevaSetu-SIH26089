import csv
import random
from pathlib import Path

# ==========================================
# CONFIGURATION
# ==========================================

RANDOM_SEED = 42

TOTAL_WORKERS = 200
TOTAL_REQUESTS = 1000

OUTPUT_DIR = Path(__file__).resolve().parents[1] / "results"

WORKERS_FILE = OUTPUT_DIR / "workers.csv"
REQUESTS_FILE = OUTPUT_DIR / "requests.csv"

random.seed(RANDOM_SEED)

# ==========================================
# SERVICE CATEGORIES
# ==========================================

SERVICES = {
    1: "Plumbing",
    2: "Electrical",
    3: "Carpentry",
    4: "Cleaning",
    5: "Painting",
    6: "AC Repair",
    7: "Appliance Repair",
    8: "Gardening",
    9: "Pest Control"
}

CITIES = {
    "Ludhiana": (30.9010, 75.8573),
    "Jalandhar": (31.3260, 75.5762),
    "Phagwara": (31.2240, 75.7708),
    "Amritsar": (31.6340, 74.8723),
    "Patiala": (30.3398, 76.3869)
}

SKILL_LEVELS = [
    "beginner",
    "intermediate",
    "advanced",
    "expert"
]

AVAILABILITY_OPTIONS = [True, False]

# ==========================================
# HELPER: GENERATE GPS COORDINATES
# ==========================================

def generate_location(city):

    latitude, longitude = CITIES[city]

    return (
        round(latitude + random.uniform(-0.035, 0.035), 6),
        round(longitude + random.uniform(-0.035, 0.035), 6)
    )


# ==========================================
# GENERATE WORKERS
# ==========================================

def generate_workers():

    workers = []

    for worker_id in range(1, TOTAL_WORKERS + 1):

        city = random.choice(list(CITIES.keys()))

        latitude, longitude = generate_location(city)

        # Each worker can have multiple service skills
        number_of_skills = random.randint(1, 4)

        selected_services = random.sample(
            list(SERVICES.keys()),
            number_of_skills
        )

        worker = {
            "worker_id": worker_id,
            "city": city,
            "latitude": latitude,
            "longitude": longitude,
            "experience_years": random.randint(0, 20),
            "is_available": random.choice(AVAILABILITY_OPTIONS),
            "active_jobs": random.randint(0, 4),
            "completed_jobs": random.randint(0, 200),
            "average_rating": round(
                random.uniform(2.5, 5.0), 2
            ),
            "verification_status": "approved",
            "skills": selected_services,
            "skill_levels": {}
        }

        for service_id in selected_services:

            worker["skill_levels"][service_id] = random.choice(
                SKILL_LEVELS
            )

        workers.append(worker)

    return workers


# ==========================================
# GENERATE SERVICE REQUESTS
# ==========================================

def generate_requests():

    requests = []

    city_names = list(CITIES.keys())

    for request_id in range(1, TOTAL_REQUESTS + 1):

        city = random.choice(city_names)

        latitude, longitude = generate_location(city)

        service_id = random.choice(list(SERVICES.keys()))

        request = {
            "request_id": request_id,
            "service_id": service_id,
            "service_name": SERVICES[service_id],
            "city": city,
            "latitude": latitude,
            "longitude": longitude
        }

        requests.append(request)

    return requests


# ==========================================
# SAVE WORKERS CSV
# ==========================================

def save_workers(workers):

    with open(
        WORKERS_FILE,
        "w",
        newline="",
        encoding="utf-8"
    ) as file:

        fieldnames = [
            "worker_id",
            "city",
            "latitude",
            "longitude",
            "experience_years",
            "is_available",
            "active_jobs",
            "completed_jobs",
            "average_rating",
            "verification_status",
            "skills",
            "skill_levels"
        ]

        writer = csv.DictWriter(
            file,
            fieldnames=fieldnames
        )

        writer.writeheader()

        for worker in workers:

            row = worker.copy()

            row["skills"] = "|".join(
                map(str, worker["skills"])
            )

            row["skill_levels"] = "|".join(
                f"{key}:{value}"
                for key, value in worker["skill_levels"].items()
            )

            writer.writerow(row)


# ==========================================
# SAVE REQUESTS CSV
# ==========================================

def save_requests(requests):

    with open(
        REQUESTS_FILE,
        "w",
        newline="",
        encoding="utf-8"
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "request_id",
                "service_id",
                "service_name",
                "city",
                "latitude",
                "longitude"
            ]
        )

        writer.writeheader()
        writer.writerows(requests)


# ==========================================
# MAIN EXECUTION
# ==========================================

def main():

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    workers = generate_workers()
    requests = generate_requests()

    save_workers(workers)
    save_requests(requests)

    print("\n====================================")
    print("       SEVASETU DATASET CREATED")
    print("====================================")

    print(f"Workers generated : {len(workers)}")
    print(f"Requests generated: {len(requests)}")
    print(f"Service categories: {len(SERVICES)}")

    print("\nFiles saved:")

    print(WORKERS_FILE)
    print(REQUESTS_FILE)

    print("\nDataset generation successful!")


if __name__ == "__main__":
    main()