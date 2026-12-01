
import math

from backend.models.user import User, UserRole, AccountStatus
from backend.models.worker_profile import (
    WorkerProfile,
    VerificationStatus
)
from backend.models.worker_skill import WorkerSkill
from backend.models.service import Service


SERVICE_SKILL_MAPPING = {
    "plumbing": "plumber",
    "plumber": "plumber",

    "electrical": "electrician",
    "electrical work": "electrician",
    "electrician": "electrician",

    "carpentry": "carpenter",
    "carpenter": "carpenter",

    "cleaning": "cleaner",
    "cleaner": "cleaner",

    "painting": "painter",
    "painter": "painter",

    "ac repair": "ac technician",
    "ac technician": "ac technician",

    "gardening": "gardener",
    "gardener": "gardener",

    "pest control": "pest control",
    "appliance repair": "appliance repair",
}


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


def find_matching_workers(
    db,
    service_id,
    customer_latitude=None,
    customer_longitude=None,
    customer_city=None,
    preferred_radius_km=None
):

    service = db.query(Service).filter(
        Service.id == service_id,
        Service.is_active == True
    ).first()

    if not service:
        return []

    service_name = service.service_name.strip().lower()
    required_skill = SERVICE_SKILL_MAPPING.get(service_name)

    workers = (
        db.query(WorkerProfile, User)
        .join(User, WorkerProfile.user_id == User.id)
        .filter(
            WorkerProfile.is_available == True,
            WorkerProfile.verification_status == VerificationStatus.APPROVED,
            User.role == UserRole.WORKER,
            User.status == AccountStatus.ACTIVE
        )
        .all()
    )

    legacy_skills = db.query(WorkerSkill).filter(
        WorkerSkill.service_id == service_id
    ).all()

    legacy_skill_map = {
        skill.worker_id: skill
        for skill in legacy_skills
    }

    recommendations = []

    has_customer_location = (
        customer_latitude is not None
        and customer_longitude is not None
    )

    for profile, user in workers:

        legacy_skill = legacy_skill_map.get(profile.id)

        # Check registered skills
        registered_skills = profile.skills or []

        normalized_skills = [
            str(skill).strip().lower()
            for skill in registered_skills
        ]

        new_skill_match = (
            required_skill is not None
            and required_skill in normalized_skills
        )

        # Check legacy skills
        legacy_skill_match = legacy_skill is not None

        if not new_skill_match and not legacy_skill_match:
            continue

        # Skill level
        if legacy_skill_match:

            skill_level = (
                legacy_skill.skill_level or "intermediate"
            )

            skill_experience = (
                legacy_skill.experience_years or 0
            )

            skill_source = "WorkerSkill database"

        else:

            skill_level = "intermediate"
            skill_experience = profile.experience_years or 0
            skill_source = "Worker registration"

        skill_levels = {
            "beginner": 50,
            "intermediate": 75,
            "advanced": 90,
            "expert": 100
        }

        skill_score = skill_levels.get(
            skill_level.lower(),
            60
        )

        # Calculate distance only when both GPS locations exist
        distance = None

        if (
            has_customer_location
            and profile.latitude is not None
            and profile.longitude is not None
        ):

            distance = calculate_distance(
                customer_latitude,
                customer_longitude,
                profile.latitude,
                profile.longitude
            )

        # Customer preferred radius
        if (
            preferred_radius_km is not None
            and distance is not None
            and distance > preferred_radius_km
        ):
            continue

        # Worker's maximum service distance
        max_distance = profile.max_service_distance

        if (
            max_distance is not None
            and distance is not None
            and distance > max_distance
        ):
            continue

        # If GPS is unavailable, use city matching
        if (
            distance is None
            and customer_city
            and profile.city
            and customer_city.strip().lower()
            != profile.city.strip().lower()
        ):
            continue

        # Availability score
        availability_score = 100

        # Distance score
        if distance is not None:

            distance_score = max(
                0,
                100 - (distance / 25 * 100)
            )

        elif (
            customer_city
            and profile.city
            and profile.city.strip().lower()
            == customer_city.strip().lower()
        ):

            distance_score = 70

        else:

            distance_score = 30

        # Reliability score
        rating = profile.average_rating or 0
        completed_jobs = profile.completed_jobs or 0

        rating_score = min(
            max(rating / 5 * 100, 0),
            100
        )

        completed_job_score = min(
            completed_jobs / 50 * 100,
            100
        )

        reliability_score = (
            rating_score * 0.8
            + completed_job_score * 0.2
        )

        # Workload score
        active_jobs = profile.active_jobs or 0

        workload_score = max(
            0,
            100 - (active_jobs * 25)
        )

        # Certification score
        certification_score = (
            100 if profile.certification_details else 0
        )

        # Final weighted score
        final_score = (
            skill_score * 0.30
            + availability_score * 0.20
            + distance_score * 0.15
            + reliability_score * 0.15
            + workload_score * 0.15
            + certification_score * 0.05
        )

        recommendations.append({

            "worker_id": profile.id,
            "user_id": user.id,
            "worker_name": user.full_name,
            "city": profile.city,
            "skill_level": skill_level,
            "skill_source": skill_source,

            "experience_years": max(
                profile.experience_years or 0,
                skill_experience
            ),

            "rating": rating,
            "completed_jobs": completed_jobs,
            "active_jobs": active_jobs,

            "distance_km": (
                round(distance, 2)
                if distance is not None
                else None
            ),

            "matching_score": round(final_score, 2)
        })

    recommendations.sort(
        key=lambda worker: worker["matching_score"],
        reverse=True
    )

    return recommendations
