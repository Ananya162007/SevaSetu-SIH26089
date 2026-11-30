from datetime import datetime, timezone

import enum

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    Enum
)

from backend.database.database import Base


class ComplaintStatus(str, enum.Enum):

    OPEN = "open"
    UNDER_REVIEW = "under_review"
    RESOLVED = "resolved"
    REJECTED = "rejected"


class Complaint(Base):

    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)

    booking_id = Column(
        Integer,
        ForeignKey("bookings.id"),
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
        nullable=True
    )

    subject = Column(
        String(200),
        nullable=False
    )

    description = Column(
        Text,
        nullable=False
    )

    status = Column(
        Enum(ComplaintStatus),
        default=ComplaintStatus.OPEN,
        nullable=False
    )

    admin_response = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    resolved_at = Column(DateTime(timezone=True), nullable=True)

    def __repr__(self):

        return (
            f"<Complaint("
            f"id={self.id}, "
            f"status='{self.status.value}')>"
        )