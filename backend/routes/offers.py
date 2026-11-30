from datetime import datetime, timezone, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.database.database import get_db
from backend.models.user import User
from backend.models.worker_profile import WorkerProfile
from backend.models.service_request import ServiceRequest, RequestStatus
from backend.models.job_offer import JobOffer, OfferStatus
from backend.models.booking import Booking, BookingStatus
from backend.core.permissions import require_customer, require_worker

from ai_engine.allocation.worker_matching import find_matching_workers


router = APIRouter(prefix="/offers", tags=["Job Offers"])


# ==========================================
# RESPONSE MODEL
# ==========================================

class OfferDecision(BaseModel):
    decision: Literal["accepted", "rejected"]


# ==========================================
# HELPER: AUTOMATIC WORKER ALLOCATION
# Retained for the existing /start endpoint
# ==========================================

def offer_next_worker(db: Session, service_request: ServiceRequest):

    recommendations = find_matching_workers(
        db=db,
        service_id=service_request.service_id,
        customer_latitude=service_request.latitude,
        customer_longitude=service_request.longitude,
        customer_city=service_request.city,
        preferred_radius_km=service_request.preferred_radius_km
    )

    previous_offers = db.query(JobOffer).filter(
        JobOffer.request_id == service_request.id
    ).all()

    already_offered = {
        offer.worker_id for offer in previous_offers
    }

    for worker in recommendations:

        if worker["worker_id"] in already_offered:
            continue

        new_offer = JobOffer(
            request_id=service_request.id,
            worker_id=worker["worker_id"],
            allocation_score=worker["matching_score"],
            offer_status=OfferStatus.PENDING,
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30)
        )

        db.add(new_offer)
        db.flush()

        return {
            "offer_created": True,
            "offer_id": new_offer.id,
            "worker_id": worker["worker_id"],
            "worker_name": worker["worker_name"],
            "matching_score": worker["matching_score"]
        }

    service_request.status = RequestStatus.EXPIRED

    return {
        "offer_created": False,
        "message": "No more eligible workers are available."
    }


# ==========================================
# CUSTOMER: START AUTOMATIC ALLOCATION
# ==========================================

@router.post("/request/{request_id}/start")
def start_worker_allocation(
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
            detail="Request not found."
        )

    if service_request.status not in [
        RequestStatus.PENDING,
        RequestStatus.MATCHING
    ]:
        raise HTTPException(
            status_code=400,
            detail="This request cannot start allocation."
        )

    existing_booking = db.query(Booking).filter(
        Booking.request_id == request_id
    ).first()

    if existing_booking:
        raise HTTPException(
            status_code=400,
            detail="A booking already exists for this request."
        )

    existing_pending = db.query(JobOffer).filter(
        JobOffer.request_id == request_id,
        JobOffer.offer_status == OfferStatus.PENDING
    ).first()

    if existing_pending:
        raise HTTPException(
            status_code=400,
            detail="A worker offer is already pending."
        )

    try:

        service_request.status = RequestStatus.MATCHING

        result = offer_next_worker(db, service_request)

        db.commit()

        if not result["offer_created"]:
            return result

        return {
            "message": "Job offer sent successfully.",
            "request_id": request_id,
            "offer_id": result["offer_id"],
            "worker_id": result["worker_id"],
            "worker_name": result["worker_name"],
            "matching_score": result["matching_score"]
        }

    except Exception:
        db.rollback()
        raise


# ==========================================
# WORKER: VIEW PENDING OFFERS
# ==========================================

@router.get("/worker/my-offers")
def get_my_offers(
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

    offers = db.query(JobOffer, ServiceRequest).join(
        ServiceRequest,
        JobOffer.request_id == ServiceRequest.id
    ).filter(
        JobOffer.worker_id == profile.id,
        JobOffer.offer_status == OfferStatus.PENDING
    ).all()

    return [
        {
            "offer_id": offer.id,
            "request_id": request.id,
            "service_id": request.service_id,
            "description": request.description,
            "city": request.city,
            "address": request.address,
            "matching_score": offer.allocation_score,
            "expires_at": offer.expires_at
        }
        for offer, request in offers
    ]


# ==========================================
# WORKER: ACCEPT OR REJECT OFFER
# ==========================================

@router.post("/{offer_id}/respond")
def respond_to_offer(
    offer_id: int,
    data: OfferDecision,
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

    offer = db.query(JobOffer).filter(
        JobOffer.id == offer_id,
        JobOffer.worker_id == profile.id
    ).first()

    if not offer:
        raise HTTPException(
            status_code=404,
            detail="Offer not found."
        )

    if offer.offer_status != OfferStatus.PENDING:
        raise HTTPException(
            status_code=400,
            detail="Offer is no longer pending."
        )

    now = datetime.now(timezone.utc)

    expires_at = offer.expires_at

    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == offer.request_id
    ).first()

    if not service_request:
        raise HTTPException(
            status_code=404,
            detail="Request not found."
        )

    try:

        # EXPIRED OFFER

        if expires_at and expires_at <= now:

            offer.offer_status = OfferStatus.EXPIRED
            offer.responded_at = now

            service_request.status = RequestStatus.MATCHING

            db.commit()

            return {
                "message": "Offer expired. Customer can select another professional."
            }

        # REJECT OFFER

        if data.decision == "rejected":

            offer.offer_status = OfferStatus.REJECTED
            offer.responded_at = now

            service_request.status = RequestStatus.MATCHING

            db.commit()

            return {
                "message": "Offer rejected. Customer can select another professional."
            }

        # ACCEPT OFFER

        if not profile.is_available:
            raise HTTPException(
                status_code=400,
                detail="You are currently unavailable."
            )

        existing_booking = db.query(Booking).filter(
            Booking.request_id == service_request.id
        ).first()

        if existing_booking:
            raise HTTPException(
                status_code=400,
                detail="This request has already been booked."
            )

        offer.offer_status = OfferStatus.ACCEPTED
        offer.responded_at = now

        booking = Booking(
            request_id=service_request.id,
            customer_id=service_request.customer_id,
            worker_id=profile.id,
            booking_status=BookingStatus.CONFIRMED,
            service_address=service_request.address
        )

        db.add(booking)

        service_request.status = RequestStatus.ACCEPTED

        profile.active_jobs = (profile.active_jobs or 0) + 1
        profile.is_available = False

        # CANCEL OTHER PENDING OFFERS

        other_offers = db.query(JobOffer).filter(
            JobOffer.request_id == service_request.id,
            JobOffer.id != offer.id,
            JobOffer.offer_status == OfferStatus.PENDING
        ).all()

        for other_offer in other_offers:
            other_offer.offer_status = OfferStatus.CANCELLED

        db.flush()

        booking_id = booking.id

        db.commit()

        return {
            "message": "Job accepted and booking created successfully.",
            "booking_id": booking_id,
            "request_id": service_request.id,
            "worker_id": profile.id,
            "booking_status": booking.booking_status.value
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise


# ==========================================
# CUSTOMER: SELECT A PROFESSIONAL
# ==========================================

@router.post("/request/{request_id}/select/{worker_id}")
def select_worker(
    request_id: int,
    worker_id: int,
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

    if service_request.status not in [
        RequestStatus.PENDING,
        RequestStatus.MATCHING
    ]:
        raise HTTPException(
            status_code=400,
            detail="This request cannot accept a worker selection."
        )

    existing_booking = db.query(Booking).filter(
        Booking.request_id == request_id
    ).first()

    if existing_booking:
        raise HTTPException(
            status_code=400,
            detail="This request already has a booking."
        )

    pending_offer = db.query(JobOffer).filter(
        JobOffer.request_id == request_id,
        JobOffer.offer_status == OfferStatus.PENDING
    ).first()

    if pending_offer:
        raise HTTPException(
            status_code=400,
            detail="An offer is already waiting for a worker."
        )
    recommendations = find_matching_workers(
        db=db,
        service_id=service_request.service_id,
        customer_latitude=service_request.latitude,
        customer_longitude=service_request.longitude,
        customer_city=service_request.city,
        preferred_radius_km=service_request.preferred_radius_km
    )
    selected_worker = next(
        (
            worker for worker in recommendations
            if worker["worker_id"] == worker_id
        ),
        None
    )

    if not selected_worker:
        raise HTTPException(
            status_code=400,
            detail="Selected worker is not eligible for this request."
        )

    previous_offer = db.query(JobOffer).filter(
        JobOffer.request_id == request_id,
        JobOffer.worker_id == worker_id
    ).first()

    if previous_offer:
        raise HTTPException(
            status_code=400,
            detail="You have already sent an offer to this worker."
        )

    try:

        new_offer = JobOffer(
            request_id=request_id,
            worker_id=worker_id,
            allocation_score=selected_worker["matching_score"],
            offer_status=OfferStatus.PENDING,
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30)
        )

        db.add(new_offer)

        service_request.status = RequestStatus.MATCHING

        db.commit()
        db.refresh(new_offer)

        return {
            "message": "Offer sent to your selected professional.",
            "offer_id": new_offer.id,
            "request_id": request_id,
            "worker_id": worker_id,
            "worker_name": selected_worker["worker_name"],
            "matching_score": selected_worker["matching_score"]
        }

    except Exception:
        db.rollback()
        raise