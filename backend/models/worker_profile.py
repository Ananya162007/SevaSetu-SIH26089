from datetime import datetime, timezone
import enum

from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Text,
    Enum,
    JSON
)

from backend.database.database import Base


class VerificationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class WorkerProfile(Base):

    __tablename__ = "worker_profiles"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    # Professional Information
    experience_years = Column(Integer, default=0)

    bio = Column(Text, nullable=True)

    certification_details = Column(Text, nullable=True)

    skills = Column(JSON, nullable=False, default=list)

    # Service Location
    city = Column(String(100), nullable=False)

    state = Column(String(100), nullable=True)

    service_area = Column(String(255), nullable=True)

    latitude = Column(Float, nullable=True)

    longitude = Column(Float, nullable=True)

    # Maximum Working Distance (KM)
    max_service_distance = Column(
        Integer,
        nullable=False,
        default=15,
        server_default="15"
    )

    # Availability
    is_available = Column(Boolean, default=True)

    # Admin Verification
    verification_status = Column(
        Enum(VerificationStatus),
        default=VerificationStatus.PENDING,
        nullable=False
    )

    # Performance Information
    completed_jobs = Column(Integer, default=0)

    average_rating = Column(Float, default=0.0)

    total_reviews = Column(Integer, default=0)

    # Workload Information
    active_jobs = Column(Integer, default=0)

    # Account Timestamps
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
            f"<WorkerProfile("
            f"id={self.id}, "
            f"user_id={self.user_id}, "
            f"city='{self.city}')>"
        )