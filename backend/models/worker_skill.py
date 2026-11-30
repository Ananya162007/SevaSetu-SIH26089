from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    DateTime,
    UniqueConstraint
)

from backend.database.database import Base


class WorkerSkill(Base):

    __tablename__ = "worker_skills"

    id = Column(Integer, primary_key=True, index=True)

    worker_id = Column(
        Integer,
        ForeignKey("worker_profiles.id", ondelete="CASCADE"),
        nullable=False
    )

    service_id = Column(
        Integer,
        ForeignKey("services.id", ondelete="CASCADE"),
        nullable=False
    )

    skill_level = Column(
        String(30),
        default="intermediate",
        nullable=False
    )

    experience_years = Column(Integer, default=0)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    __table_args__ = (
        UniqueConstraint(
            "worker_id",
            "service_id",
            name="unique_worker_service_skill"
        ),
    )