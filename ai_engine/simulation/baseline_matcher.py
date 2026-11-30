from ai_engine.simulation.utility_matcher import calculate_distance


def rank_nearest_workers(workers, request):

    eligible_workers = []

    for worker in workers:

        if worker["verification_status"] != "approved":
            continue

        if not worker["is_available"]:
            continue

        if request["service_id"] not in worker["skills"]:
            continue

        distance = calculate_distance(
            request["latitude"],
            request["longitude"],
            worker["latitude"],
            worker["longitude"]
        )

        eligible_workers.append({
            "request_id": request["request_id"],
            "worker_id": worker["worker_id"],
            "service_id": request["service_id"],
            "distance_km": round(distance, 2)
        })

    eligible_workers.sort(
        key=lambda item: (
            item["distance_km"],
            item["worker_id"]
        )
    )

    return eligible_workers


def find_nearest_worker(workers, request):

    candidates = rank_nearest_workers(
        workers,
        request
    )

    if not candidates:
        return None

    return candidates[0]