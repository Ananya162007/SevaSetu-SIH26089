
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database.database import get_db
from backend.models.user import User
from backend.models.booking import Booking, BookingStatus
from backend.models.review import Review
from backend.models.worker_profile import WorkerProfile
from backend.core.permissions import require_customer


router = APIRouter(
    prefix="/reviews",
    tags=["Customer Reviews and Ratings"]
)


class ReviewCreate(BaseModel):
    rating: float = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=2000)


# ==========================================
# CUSTOMER: GET MY REVIEWS
# ==========================================

@router.get("/customer/my-reviews")
def get_my_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):
    reviews = db.query(Review).filter(
        Review.customer_id == current_user.id
    ).all()

    return [
        {
            "review_id": review.id,
            "booking_id": review.booking_id,
            "worker_id": review.worker_id,
            "rating": review.rating,
            "comment": review.comment
        }
        for review in reviews
    ]


# ==========================================
# CUSTOMER: SUBMIT REVIEW
# ==========================================

@router.post("/booking/{booking_id}")
def submit_review(
    booking_id: int,
    data: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_customer)
):

    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.customer_id == current_user.id
    ).first()

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found."
        )

    if booking.booking_status != BookingStatus.COMPLETED:
        raise HTTPException(
            status_code=400,
            detail="You can review only completed services."
        )

    existing_review = db.query(Review).filter(
        Review.booking_id == booking_id
    ).first()

    if existing_review:
        raise HTTPException(
            status_code=400,
            detail="A review already exists for this booking."
        )

    worker_profile = db.query(WorkerProfile).filter(
        WorkerProfile.id == booking.worker_id
    ).first()

    if not worker_profile:
        raise HTTPException(
            status_code=404,
            detail="Worker profile not found."
        )

    try:
        review = Review(
            booking_id=booking.id,
            customer_id=current_user.id,
            worker_id=booking.worker_id,
            rating=data.rating,
            comment=data.comment
        )

        db.add(review)
        db.flush()

        average_rating, total_reviews = db.query(
            func.avg(Review.rating),
            func.count(Review.id)
        ).filter(
            Review.worker_id == booking.worker_id
        ).first()

        worker_profile.average_rating = round(
            float(average_rating or 0), 2
        )

        worker_profile.total_reviews = total_reviews

        db.commit()
        db.refresh(review)

        return {
            "message": "Review submitted successfully.",
            "review_id": review.id,
            "booking_id": booking.id,
            "worker_id": booking.worker_id,
            "rating": review.rating,
            "comment": review.comment,
            "worker_average_rating": worker_profile.average_rating,
            "total_reviews": worker_profile.total_reviews
        }

    except Exception:
        db.rollback()
        raise
