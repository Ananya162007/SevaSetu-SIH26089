from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    Enum
)

from backend.database.database import Base

import enum


# ==========================================
# USER ROLES
# ==========================================

class UserRole(str, enum.Enum):
    CUSTOMER = "customer"
    WORKER = "worker"
    ADMIN = "admin"


# ==========================================
# USER ACCOUNT STATUS
# ==========================================

class AccountStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"
    PENDING = "pending"


# ==========================================
# USER DATABASE MODEL
# ==========================================

class User(Base):

    __tablename__ = "users"

    # Primary Key
    id = Column(Integer, primary_key=True, index=True)

    # Personal Information
    full_name = Column(String(150), nullable=False)

    email = Column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    phone = Column(
        String(20),
        unique=True,
        nullable=True
    )

    # Authentication
    hashed_password = Column(String(255), nullable=False)

    # Role
    role = Column(
        Enum(UserRole),
        nullable=False
    )

    # Account Status
    status = Column(
        Enum(AccountStatus),
        default=AccountStatus.ACTIVE,
        nullable=False
    )

    # Account Verification
    is_verified = Column(Boolean, default=False)

    # Account Creation Time
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    # Account Update Time
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    def __repr__(self):
        return (
            f"<User(id={self.id}, "
            f"name='{self.full_name}', "
            f"role='{self.role.value}')>"
        )