from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Literal

from backend.models.worker_skill import WorkerSkill
from backend.models.service import Service

from backend.database.database import get_db
from backend.models.user import User, UserRole, AccountStatus
from backend.models.worker_profile import (
    WorkerProfile,
    VerificationStatus
)

from backend.core.permissions import require_worker, require_admin


router = APIRouter(
    prefix="/workers",
    tags=["Worker Management"]
)


# ==========================================
# WORKER PROFILE UPDATE SCHEMA
# ==========================================

class WorkerProfileUpdate(BaseModel):

    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    city: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    experience_years: int | None = Field(
        default=None,
        ge=0,
        le=60
    )

    max_service_distance: Literal[
        5, 10, 15, 20, 30
    ] | None = None

    latitude: float | None = Field(
        default=None,
        ge=-90,
        le=90
    )

    longitude: float | None = Field(
        default=None,
        ge=-180,
        le=180
    )


# ==========================================
# WORKER SKILLS UPDATE SCHEMA
# ==========================================

class WorkerSkillsUpdate(BaseModel):

    skills: list[str] = Field(min_length=1)


# ==========================================
# ADMIN SKILL SCHEMA
# ==========================================

class WorkerSkillCreate(BaseModel):

    service_id: int = Field(gt=0)

    skill_level: Literal[
        "beginner",
        "intermediate",
        "advanced",
        "expert"
    ] = "intermediate"

    experience_years: int = Field(
        default=0,
        ge=0
    )


# ==========================================
# WORKER: VIEW OWN PROFILE
# ==========================================

@router.get("/me")
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_worker)
):

    profile = db.query(WorkerProfile).filter(
        WorkerProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Worker profile not found."
        )

    return {
        "worker_id": profile.id,
        "user_id": current_user.id,
        "full_name": current_user.full_name,
        "city": profile.city,
        "state": profile.state,
        "skills": profile.skills or [],
        "experience_years": profile.experience_years or 0,
        "max_service_distance": profile.max_service_distance or 15,
        "bio": profile.bio,
        "service_area": profile.service_area,
        "latitude": profile.latitude,
        "longitude": profile.longitude,
        "is_available": profile.is_available,
        "verification_status": profile.verification_status.value,
        "completed_jobs": profile.completed_jobs,
        "average_rating": profile.average_rating,
        "total_reviews": profile.total_reviews
    }


# ==========================================
# WORKER: UPDATE OWN PROFILE
# ==========================================

@router.patch("/me/profile")
def update_my_profile(
    data: WorkerProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_worker)
):

    profile = db.query(WorkerProfile).filter(
        WorkerProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Worker profile not found."
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No profile information provided."
        )

    if "full_name" in updates:

        full_name = updates["full_name"]

        if full_name is None or not full_name.strip():
            raise HTTPException(
                status_code=400,
                detail="Full name cannot be empty."
            )

        current_user.full_name = full_name.strip()

    if "city" in updates:

        city = updates["city"]

        if city is None or not city.strip():
            raise HTTPException(
                status_code=400,
                detail="City cannot be empty."
            )

        profile.city = city.strip()

    if "experience_years" in updates:

        if updates["experience_years"] is None:
            raise HTTPException(
                status_code=400,
                detail="Experience cannot be empty."
            )

        profile.experience_years = updates["experience_years"]

    if "max_service_distance" in updates:

        if updates["max_service_distance"] is None:
            raise HTTPException(
                status_code=400,
                detail="Maximum working distance cannot be empty."
            )

                profile.max_service_distance = updates[
            "max_service_distance"
        ]

    if "latitude" in updates:
        profile.latitude = updates["latitude"]

    if "longitude" in updates:
        profile.longitude = updates["longitude"]
    db.commit()

    db.refresh(profile)
    db.refresh(current_user)

    return {
        "message": "Worker profile updated successfully.",
        "full_name": current_user.full_name,
        "city": profile.city,
        "experience_years": profile.experience_years,
        "max_service_distance": profile.max_service_distance,
        "latitude": profile.latitude,
        "longitude": profile.longitude
    }


# ==========================================
# WORKER: UPDATE AVAILABILITY
# ==========================================

@router.patch("/availability")
def update_availability(
    is_available: bool,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_worker)
):

    profile = db.query(WorkerProfile).filter(
        WorkerProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Worker profile not found."
        )

    profile.is_available = is_available

    db.commit()
    db.refresh(profile)

    return {
        "message": "Availability updated successfully.",
        "is_available": profile.is_available
    }


# ==========================================
# WORKER: UPDATE OWN SKILLS
# ==========================================

@router.patch("/me/skills")
def update_my_skills(
    data: WorkerSkillsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_worker)
):

    allowed_skills = {
        "AC Technician",
        "Electrician",
        "Plumber",
        "Carpenter",
        "Painter",
        "Cleaner",
        "Gardener"
    }

    selected_skills = list(dict.fromkeys(data.skills))

    invalid_skills = [
        skill for skill in selected_skills
        if skill not in allowed_skills
    ]

    if invalid_skills:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid skills: {', '.join(invalid_skills)}"
        )

    profile = db.query(WorkerProfile).filter(
        WorkerProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Worker profile not found."
        )

    profile.skills = selected_skills

    db.commit()
    db.refresh(profile)

    return {
        "message": "Skills updated successfully.",
        "skills": profile.skills
    }


# ==========================================
# ADMIN: VIEW ALL WORKERS
# ==========================================

@router.get("/admin/all")
def get_all_workers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):

    workers = (
        db.query(WorkerProfile, User)
        .join(User, WorkerProfile.user_id == User.id)
        .filter(User.role == UserRole.WORKER)
        .all()
    )

    return [
        {
            "worker_id": profile.id,
            "user_id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "city": profile.city,
            "skills": profile.skills or [],
            "experience_years": profile.experience_years,
            "max_service_distance": profile.max_service_distance or 15,
            "verification_status": profile.verification_status.value,
            "is_available": profile.is_available
        }
        for profile, user in workers
    ]


# ==========================================
# ADMIN: APPROVE OR REJECT WORKER
# ==========================================

@router.patch("/admin/{worker_id}/verification")
def update_worker_verification(
    worker_id: int,
    decision: VerificationStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):

    profile = db.query(WorkerProfile).filter(
        WorkerProfile.id == worker_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Worker not found."
        )

    user = db.query(User).filter(
        User.id == profile.user_id
    ).first()

    if not user or user.role != UserRole.WORKER:
        raise HTTPException(
            status_code=404,
            detail="Worker account not found."
        )

    profile.verification_status = decision

    if decision == VerificationStatus.APPROVED:
        user.status = AccountStatus.ACTIVE
        user.is_verified = True

    elif decision == VerificationStatus.REJECTED:
        user.is_verified = False

    db.commit()

    return {
        "message": f"Worker {decision.value} successfully.",
        "worker_id": profile.id,
        "verification_status": profile.verification_status.value
    }


# ==========================================
# ADMIN: ASSIGN WORKER SKILL
# ==========================================

@router.post("/admin/{worker_id}/skills")
def assign_worker_skill(
    worker_id: int,
    data: WorkerSkillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):

    profile = db.query(WorkerProfile).filter(
        WorkerProfile.id == worker_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Worker not found."
        )

    service = db.query(Service).filter(
        Service.id == data.service_id,
        Service.is_active == True
    ).first()

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Active service not found."
        )

    skill = db.query(WorkerSkill).filter(
        WorkerSkill.worker_id == worker_id,
        WorkerSkill.service_id == data.service_id
    ).first()

    if skill:

        skill.skill_level = data.skill_level
        skill.experience_years = data.experience_years

    else:

        skill = WorkerSkill(
            worker_id=worker_id,
            service_id=data.service_id,
            skill_level=data.skill_level,
            experience_years=data.experience_years
        )

        db.add(skill)

    db.commit()

    return {
        "message": "Worker skill assigned successfully.",
        "worker_id": worker_id,
        "service_id": data.service_id,
        "skill_level": data.skill_level
    }