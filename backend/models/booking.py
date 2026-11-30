from datetime import datetime, timezone

import enum

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    ForeignKey,
    Enum,
    Text
)

from backend.database.database import Base


class BookingStatus(str, enum.Enum):

    CONFIRMED = "confirmed"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class Booking(Base):

    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)

    request_id = Column(
        Integer,
        ForeignKey("service_requests.id"),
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

    booking_status = Column(
        Enum(BookingStatus),
        default=BookingStatus.CONFIRMED,
        nullable=False
    )

    agreed_price = Column(Float, nullable=True)

    payment_status = Column(
        String(30),
        default="pending",
        nullable=False
    )

    service_address = Column(String(500), nullable=False)

    notes = Column(Text, nullable=True)

    booking_date = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    completed_at = Column(DateTime(timezone=True), nullable=True)

    def __repr__(self):

        return (
            f"<Booking("
            f"id={self.id}, "
            f"request_id={self.request_id}, "
            f"status='{self.booking_status.value}')>"
        )