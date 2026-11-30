from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    Float,
    Text,
    DateTime,
    ForeignKey,
    UniqueConstraint
)

from backend.database.database import Base


class Review(Base):

    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)

    booking_id = Column(
        Integer,
        ForeignKey("bookings.id"),
        unique=True,
        nullable=False
    )

    customer_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    worker_id = Column(
        Integer,
        ForeignKey("worker_profiles.id"),
        nullable=False
    )

    rating = Column(
        Float,
        nullable=False
    )

    comment = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    __table_args__ = (
        UniqueConstraint(
            "booking_id",
            "customer_id",
            name="unique_booking_customer_review"
        ),
    )

    def __repr__(self):

        return (
            f"<Review("
            f"id={self.id}, "
            f"rating={self.rating}, "
            f"worker_id={self.worker_id})>"
        )