import csv
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, aliased

from backend.models.user import User
from backend.models.service import Service
from backend.models.service_request import ServiceRequest
from backend.models.job_offer import JobOffer, OfferStatus
from backend.models.worker_profile import WorkerProfile
from backend.database.database import get_db
from backend.core.permissions import require_admin


router = APIRouter(
    prefix="/admin",
    tags=["Admin Analytics"]
)


# ==========================================
# PROJECT PATHS
# ==========================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RESULTS_DIR = PROJECT_ROOT / "ai_engine" / "results"


# ==========================================
# CSV READER
# ==========================================

def read_csv(filename: str):

    file_path = RESULTS_DIR / filename

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Dataset not found: {filename}"
        )

    try:
        with open(
            file_path,
            "r",
            newline="",
            encoding="utf-8"
        ) as file:

            reader = csv.DictReader(file)
            return list(reader)

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to read {filename}: {str(error)}"
        )


# ==========================================
# ADMIN: LIVE SERVICE REQUEST MONITORING
# ==========================================

@router.get("/live-requests")
def get_live_service_requests(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):

    CustomerUser = aliased(User)
    WorkerUser = aliased(User)

    AcceptedOffer = aliased(JobOffer)

    total = db.query(ServiceRequest).count()

    results = (
        db.query(
            ServiceRequest,
            CustomerUser.full_name.label("customer_name"),
            Service.service_name.label("service_name"),
            WorkerUser.full_name.label("worker_name")
        )
        .join(
            CustomerUser,
            ServiceRequest.customer_id == CustomerUser.id
        )
        .join(
            Service,
            ServiceRequest.service_id == Service.id
        )
        .outerjoin(
            AcceptedOffer,
            (AcceptedOffer.request_id == ServiceRequest.id)
            & (AcceptedOffer.offer_status == OfferStatus.ACCEPTED)
        )
        .outerjoin(
            WorkerProfile,
            AcceptedOffer.worker_id == WorkerProfile.id
        )
        .outerjoin(
            WorkerUser,
            WorkerProfile.user_id == WorkerUser.id
        )
        .order_by(ServiceRequest.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    requests = []

    for row in results:

        request = row[0]

        requests.append({
            "request_id": request.id,
            "customer_id": request.customer_id,
            "customer_name": row.customer_name,
            "service_name": row.service_name,
            "description": request.description,
            "address": request.address,
            "city": request.city,
            "latitude": request.latitude,
            "longitude": request.longitude,
            "preferred_radius_km": request.preferred_radius_km,
            "assigned_worker": row.worker_name,
            "status": request.status.value,
            "created_at": (
                request.created_at.isoformat()
                if request.created_at else None
            ),
            "updated_at": (
                request.updated_at.isoformat()
                if request.updated_at else None
            )
        })

    return {
        "data_type": "live_database",
        "total": total,
        "limit": limit,
        "offset": offset,
        "requests": requests
    }


# ==========================================
# ADMIN: SIMULATION OVERVIEW
# ==========================================

@router.get("/simulation/overview")
def simulation_overview(
    current_user: User = Depends(require_admin)
):

    workers = read_csv("workers.csv")
    requests = read_csv("requests.csv")
    households = read_csv("households.csv")
    proposed = read_csv("proposed_results.csv")
    baseline = read_csv("baseline_results.csv")

    return {
        "data_type": "synthetic_simulation",
        "workers": len(workers),
        "requests": len(requests),
        "households": len(households),
        "proposed_results": len(proposed),
        "baseline_results": len(baseline)
    }


# ==========================================
# ADMIN: SIMULATED HOUSEHOLDS
# ==========================================

@router.get("/simulation/households")
def get_simulated_households(
    limit: int = Query(default=100, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_admin)
):

    households = read_csv("households.csv")

    return {
        "data_type": "synthetic_demo",
        "total": len(households),
        "limit": limit,
        "offset": offset,
        "households": households[offset:offset + limit]
    }


# ==========================================
# ADMIN: SIMULATED WORKERS
# ==========================================

@router.get("/simulation/workers")
def simulated_workers(
    limit: int = Query(default=200, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_admin)
):

    workers = read_csv("workers.csv")

    return {
        "data_type": "synthetic_simulation",
        "total": len(workers),
        "items": workers[offset:offset + limit]
    }


# ==========================================
# ADMIN: SIMULATED SERVICE REQUESTS
# ==========================================

@router.get("/simulation/requests")
def simulated_requests(
    limit: int = Query(default=100, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_admin)
):

    requests = read_csv("requests.csv")

    return {
        "data_type": "synthetic_simulation",
        "total": len(requests),
        "items": requests[offset:offset + limit]
    }


# ==========================================
# ADMIN: AI PERFORMANCE COMPARISON
# ==========================================

@router.get("/simulation/performance")
def simulation_performance(
    current_user: User = Depends(require_admin)
):

    summary = read_csv("comparison_summary.csv")

    return {
        "data_type": "synthetic_simulation",
        "metrics": summary
    }


# ==========================================
# ADMIN: WORKER UTILIZATION
# ==========================================

@router.get("/simulation/utilization")
def simulation_utilization(
    current_user: User = Depends(require_admin)
):

    utilization = read_csv("worker_utilization.csv")

    return {
        "data_type": "synthetic_simulation",
        "total_workers": len(utilization),
        "items": utilization
    }