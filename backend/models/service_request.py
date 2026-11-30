from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    Float,
    ForeignKey,
    Enum
)

import enum

from backend.database.database import Base


class RequestStatus(str, enum.Enum):

    PENDING = "pending"
    MATCHING = "matching"
    ACCEPTED = "accepted"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


class ServiceRequest(Base):

    __tablename__ = "service_requests"

    id = Column(Integer, primary_key=True, index=True)

    customer_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    service_id = Column(
        Integer,
        ForeignKey("services.id"),
        nullable=False
    )

    description = Column(Text, nullable=False)

    language = Column(String(20), default="English")

    address = Column(String(500), nullable=False)

    city = Column(String(100), nullable=False)

    latitude = Column(Float, nullable=True)

    longitude = Column(Float, nullable=True)

    preferred_radius_km = Column(
        Float,
        nullable=False,
        default=10.0
    )

    preferred_date = Column(
        DateTime(timezone=True),
        nullable=True
    )

    status = Column(
        Enum(RequestStatus),
        default=RequestStatus.PENDING,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    def __repr__(self):

        return (
            f"<ServiceRequest("
            f"id={self.id}, "
            f"customer_id={self.customer_id}, "
            f"status='{self.status.value}')>"
        )