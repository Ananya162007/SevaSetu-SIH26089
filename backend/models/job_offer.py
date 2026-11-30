from datetime import datetime, timezone

import enum

from sqlalchemy import (
    Column,
    Integer,
    DateTime,
    ForeignKey,
    Enum,
    Float
)

from backend.database.database import Base


class OfferStatus(str, enum.Enum):

    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    EXPIRED = "expired"
    CANCELLED = "cancelled"


class JobOffer(Base):

    __tablename__ = "job_offers"

    id = Column(Integer, primary_key=True, index=True)

    request_id = Column(
        Integer,
        ForeignKey("service_requests.id"),
        nullable=False
    )

    worker_id = Column(
        Integer,
        ForeignKey("worker_profiles.id"),
        nullable=False
    )

    allocation_score = Column(Float, nullable=True)

    offer_status = Column(
        Enum(OfferStatus),
        default=OfferStatus.PENDING,
        nullable=False
    )

    offered_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    responded_at = Column(DateTime(timezone=True), nullable=True)

    expires_at = Column(DateTime(timezone=True), nullable=True)

    def __repr__(self):

        return (
            f"<JobOffer("
            f"id={self.id}, "
            f"request_id={self.request_id}, "
            f"worker_id={self.worker_id}, "
            f"status='{self.offer_status.value}')>"
        )
        