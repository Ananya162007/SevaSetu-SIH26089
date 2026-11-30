from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database.database import get_db

from backend.models.user import User
from backend.models.booking import Booking, BookingStatus
from backend.models.worker_profile import WorkerProfile
from backend.models.service_request import ServiceRequest, RequestStatus

from backend.core.permissions import require_customer, require_worker


router = APIRouter(
    prefix="/bookings",
    tags=["Booking Management"]
)


# ==========================================
# HELPER: FORMAT BOOKING RESPONSE
# ==========================================

def format_booking(booking, service_request):

    return {
        "booking_id": booking.id,
        "request_id": booking.request_id,
        "customer_id": booking.customer_id,
        "worker_id": booking.worker_id,
        "booking_status": booking.booking_status.value,
        "service_address": booking.service_address,
        "payment_status": booking.payment_status,
        "agreed_price": booking.agreed_price,
        "booking_date": booking.booking_date,
        "service_description": service_request.description,
        "service_id": service_request.service_id,
        "city": service_request.city
    }


# ==========================================
# CUSTOMER: VIEW OWN BOOKINGS
# ==========================================

@router.get("/customer/my-bookings")
def get_customer_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    results = (
        db.query(Booking, ServiceRequest)
        .join(
            ServiceRequest,
            Booking.request_id == ServiceRequest.id
        )
        .filter(
            Booking.customer_id == current_user.id
        )
        .all()
    )

    return [
        format_booking(booking, service_request)
        for booking, service_request in results
    ]


# ==========================================
# CUSTOMER: VIEW SPECIFIC BOOKING
# ==========================================

@router.get("/customer/{booking_id}")
def get_customer_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    result = (
        db.query(Booking, ServiceRequest)
        .join(
            ServiceRequest,
            Booking.request_id == ServiceRequest.id
        )
        .filter(
            Booking.id == booking_id,
            Booking.customer_id == current_user.id
        )
        .first()
    )

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Booking not found."
        )

    booking, service_request = result

    return format_booking(booking, service_request)


# ==========================================
# WORKER: VIEW ASSIGNED BOOKINGS
# ==========================================

@router.get("/worker/my-bookings")
def get_worker_bookings(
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

    results = (
        db.query(Booking, ServiceRequest)
        .join(
            ServiceRequest,
            Booking.request_id == ServiceRequest.id
        )
        .filter(
            Booking.worker_id == profile.id
        )
        .all()
    )

    return [
        format_booking(booking, service_request)
        for booking, service_request in results
    ]


# ==========================================
# WORKER: START SERVICE
# ==========================================

@router.patch("/{booking_id}/start")
def start_service(
    booking_id: int,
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

    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.worker_id == profile.id
    ).first()

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found."
        )

    if booking.booking_status != BookingStatus.CONFIRMED:
        raise HTTPException(
            status_code=400,
            detail="Only confirmed bookings can be started."
        )

    try:
        booking.booking_status = BookingStatus.IN_PROGRESS

        service_request = db.query(ServiceRequest).filter(
            ServiceRequest.id == booking.request_id
        ).first()

        if not service_request:
            raise HTTPException(
                status_code=404,
                detail="Service request not found."
            )

        service_request.status = RequestStatus.IN_PROGRESS

        db.commit()

        return {
            "message": "Service started successfully.",
            "booking_id": booking.id,
            "booking_status": booking.booking_status.value
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise


# ==========================================
# WORKER: COMPLETE SERVICE
# ==========================================

@router.patch("/{booking_id}/complete")
def complete_service(
    booking_id: int,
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

    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.worker_id == profile.id
    ).first()

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found."
        )

    if booking.booking_status != BookingStatus.IN_PROGRESS:
        raise HTTPException(
            status_code=400,
            detail="Only ongoing bookings can be completed."
        )

    try:
        from datetime import datetime, timezone

        booking.booking_status = BookingStatus.COMPLETED
        booking.completed_at = datetime.now(timezone.utc)

        service_request = db.query(ServiceRequest).filter(
            ServiceRequest.id == booking.request_id
        ).first()

        if not service_request:
            raise HTTPException(
                status_code=404,
                detail="Service request not found."
            )

        service_request.status = RequestStatus.COMPLETED

        profile.completed_jobs += 1
        profile.active_jobs = max(0, profile.active_jobs - 1)
        profile.is_available = True

        db.commit()

        return {
            "message": "Service completed successfully.",
            "booking_id": booking.id,
            "booking_status": booking.booking_status.value,
            "worker_available": profile.is_available,
            "completed_jobs": profile.completed_jobs
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise