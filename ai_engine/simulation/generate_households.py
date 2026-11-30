import csv
import random
from pathlib import Path

# -----------------------------------------
# SEVASETU SYNTHETIC HOUSEHOLD GENERATOR
# -----------------------------------------

RANDOM_SEED = 42
random.seed(RANDOM_SEED)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RESULTS_DIR = PROJECT_ROOT / "ai_engine" / "results"

REQUESTS_FILE = RESULTS_DIR / "requests.csv"
OUTPUT_FILE = RESULTS_DIR / "households.csv"

HOUSEHOLD_SIZES = [1, 2, 3, 4, 5, 6]

def generate_households():

    if not REQUESTS_FILE.exists():
        print("ERROR: requests.csv was not found.")
        return

    households = []

    with open(REQUESTS_FILE, "r", newline="", encoding="utf-8") as file:

        reader = csv.DictReader(file)

        for index, request in enumerate(reader, start=1):

            household = {
                "household_id": f"H{index:04d}",
                "household_name": f"Demo Household {index:04d}",
                "city": request.get("city", "Unknown"),
                "latitude": request.get("latitude", ""),
                "longitude": request.get("longitude", ""),
                "household_size": random.choice(HOUSEHOLD_SIZES),
                "source_request_id": request.get("request_id", ""),
                "data_type": "synthetic_demo"
            }

            households.append(household)

    fieldnames = [
        "household_id",
        "household_name",
        "city",
        "latitude",
        "longitude",
        "household_size",
        "source_request_id",
        "data_type"
    ]

    with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as file:

        writer = csv.DictWriter(file, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(households)

    print("====================================")
    print("SEVASETU HOUSEHOLD DATASET GENERATED")
    print("====================================")
    print(f"Household profiles : {len(households)}")
    print(f"Output file        : {OUTPUT_FILE}")
    print("Data type          : Synthetic demo data")
    print("====================================")


if __name__ == "__main__":
    generate_households()