import math

# ==========================================
# CONFIGURATION
# ==========================================

SKILL_WEIGHTS = {
    "beginner": 50,
    "intermediate": 75,
    "advanced": 90,
    "expert": 100
}

MAX_DISTANCE_KM = 25

SKILL_WEIGHT = 0.45
DISTANCE_WEIGHT = 0.35
AVAILABILITY_WEIGHT = 0.20


# ==========================================
# DISTANCE CALCULATION
# ==========================================

def calculate_distance(lat1, lon1, lat2, lon2):

    earth_radius = 6371

    lat1, lon1, lat2, lon2 = map(
        math.radians,
        [lat1, lon1, lat2, lon2]
    )

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    c = 2 * math.atan2(
        math.sqrt(a),
        math.sqrt(1 - a)
    )

    return earth_radius * c


# ==========================================
# SKILL COMPATIBILITY
# ==========================================

def calculate_skill_score(worker, service_id):

    skill_levels = worker["skill_levels"]

    level = skill_levels.get(service_id)

    if level is None:
        return 0

    return SKILL_WEIGHTS.get(level, 50)


# ==========================================
# DISTANCE UTILITY
# ==========================================

def calculate_distance_score(distance_km):

    score = max(
        0,
        100 * (1 - distance_km / MAX_DISTANCE_KM)
    )

    return score


# ==========================================
# AVAILABILITY UTILITY
# ==========================================

def calculate_availability_score(worker):

    if not worker["is_available"]:
        return 0

    active_jobs = int(worker["active_jobs"])

    return max(
        0,
        100 - (active_jobs * 12.5)
    )


# ==========================================
# PROPOSED MATCHING ALGORITHM
# ==========================================

def find_best_matches(
    workers,
    request,
    top_n=10
):

    recommendations = []

    for worker in workers:

        # ELIGIBILITY CHECK

        if worker["verification_status"] != "approved":
            continue

        if not worker["is_available"]:
            continue

        skill_score = calculate_skill_score(
            worker,
            request["service_id"]
        )

        if skill_score == 0:
            continue

        # DISTANCE

        distance = calculate_distance(
            request["latitude"],
            request["longitude"],
            worker["latitude"],
            worker["longitude"]
        )

        distance_score = calculate_distance_score(
            distance
        )

        # AVAILABILITY

        availability_score = calculate_availability_score(
            worker
        )

        # FINAL UTILITY

        utility_score = (
            skill_score * SKILL_WEIGHT
            + distance_score * DISTANCE_WEIGHT
            + availability_score * AVAILABILITY_WEIGHT
        )

        recommendations.append({
            "request_id": request["request_id"],
            "worker_id": worker["worker_id"],
            "service_id": request["service_id"],
            "skill_score": round(skill_score, 2),
            "distance_km": round(distance, 2),
            "distance_score": round(distance_score, 2),
            "availability_score": round(
                availability_score, 2
            ),
            "utility_score": round(utility_score, 2)
        })

    # HIGHEST UTILITY FIRST

    recommendations.sort(
        key=lambda item: (
            -item["utility_score"],
            item["distance_km"],
            item["worker_id"]
        )
    )

    return recommendations[:top_n]