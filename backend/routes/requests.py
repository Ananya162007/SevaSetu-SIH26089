from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.service import Service
from backend.models.service_request import ServiceRequest, RequestStatus
from backend.models.user import User
from backend.schemas.service_request import (
    ServiceRequestCreate,
    ServiceRequestResponse
)
from backend.core.permissions import require_customer

from ai_engine.classification.classifier import classify_service


router = APIRouter(
    prefix="/requests",
    tags=["Customer Service Requests"]
)


# AI prediction to database service name mapping
SERVICE_NAME_MAPPING = {
    "ac repair": "AC Technician",
    "appliance repair": "Appliance Repair",
    "carpentry": "Carpenter",
    "cleaning": "Cleaner",
    "electrical": "Electrician",
    "painting": "Painter",
    "pest control": "Pest Control",
    "plumbing": "Plumber",
}


# CREATE A SERVICE REQUEST
@router.post(
    "/",
    response_model=ServiceRequestResponse,
    status_code=status.HTTP_201_CREATED
)
def create_service_request(
    data: ServiceRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    # AI-BASED SERVICE SELECTION
    if data.service_id is None:

        result = classify_service(data.description)

        predicted_service = result["predicted_service"]
        confidence = result["confidence"]

        if not data.confirm_ai_prediction:
            raise HTTPException(
                status_code=409,
                detail={
                    "message": "Please confirm the AI-predicted service.",
                    "predicted_service": predicted_service,
                    "confidence": confidence
                }
            )

        database_service_name = SERVICE_NAME_MAPPING.get(
            predicted_service.strip().lower(),
            predicted_service.strip()
        )

        service = db.query(Service).filter(
            Service.service_name == database_service_name,
            Service.is_active == True
        ).first()

    # MANUAL SERVICE SELECTION
    else:

        service = db.query(Service).filter(
            Service.id == data.service_id,
            Service.is_active == True
        ).first()

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Selected or predicted service does not exist or is inactive."
        )

    new_request = ServiceRequest(
        customer_id=current_user.id,
        service_id=service.id,
        description=data.description.strip(),
        language=data.language.strip(),
        address=data.address.strip(),
        city=data.city.strip(),
        latitude=data.latitude,
        longitude=data.longitude,
        preferred_radius_km=data.preferred_radius_km,
        preferred_date=data.preferred_date,
        status=RequestStatus.PENDING
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return new_request


# VIEW ALL REQUESTS OF LOGGED-IN CUSTOMER
@router.get(
    "/",
    response_model=list[ServiceRequestResponse]
)
def get_my_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    requests = db.query(ServiceRequest).filter(
        ServiceRequest.customer_id == current_user.id
    ).order_by(
        ServiceRequest.created_at.desc()
    ).all()

    return requests


# VIEW A PARTICULAR REQUEST
@router.get(
    "/{request_id}",
    response_model=ServiceRequestResponse
)
def get_request_details(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id,
        ServiceRequest.customer_id == current_user.id
    ).first()

    if not service_request:
        raise HTTPException(
            status_code=404,
            detail="Service request not found."
        )

    return service_request


# CANCEL A PENDING REQUEST
@router.patch(
    "/{request_id}/cancel",
    response_model=ServiceRequestResponse
)
def cancel_service_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id,
        ServiceRequest.customer_id == current_user.id
    ).first()

    if not service_request:
        raise HTTPException(
            status_code=404,
            detail="Service request not found."
        )

    if service_request.status != RequestStatus.PENDING:
        raise HTTPException(
            status_code=400,
            detail="Only pending requests can be cancelled."
        )

    service_request.status = RequestStatus.CANCELLED

    db.commit()
    db.refresh(service_request)

    return service_request