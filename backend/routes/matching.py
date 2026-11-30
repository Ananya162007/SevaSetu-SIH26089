from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.service_request import ServiceRequest
from backend.models.user import User
from backend.core.permissions import require_customer

from ai_engine.allocation.worker_matching import find_matching_workers


router = APIRouter(
    prefix="/matching",
    tags=["AI Worker Matching"]
)


@router.get("/request/{request_id}")
def get_worker_recommendations(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    # Find customer's service request
    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id,
        ServiceRequest.customer_id == current_user.id
    ).first()

    if not service_request:
        raise HTTPException(
            status_code=404,
            detail="Service request not found."
        )

    # Find eligible and ranked workers
    recommendations = find_matching_workers(
    db=db,
    service_id=service_request.service_id,
    customer_latitude=service_request.latitude,
    customer_longitude=service_request.longitude,
    customer_city=service_request.city,
    preferred_radius_km=service_request.preferred_radius_km
)

    return {
        "request_id": service_request.id,
        "service_id": service_request.service_id,
        "total_workers_found": len(recommendations),
        "recommendations": recommendations
    }