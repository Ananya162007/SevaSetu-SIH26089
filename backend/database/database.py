
import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


# Database location
BASE_DIR = Path(__file__).resolve().parent

DATABASE_PATH = BASE_DIR / "sih_platform.db"


# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL")

if DATABASE_URL:
    # Support Neon PostgreSQL
    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace(
            "postgres://",
            "postgresql+psycopg://",
            1
        )
    elif DATABASE_URL.startswith("postgresql://"):
        DATABASE_URL = DATABASE_URL.replace(
            "postgresql://",
            "postgresql+psycopg://",
            1
        )

    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_size=2,
        max_overflow=0,
        echo=False
    )

else:
    # Local development continues using SQLite
    DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"

    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        echo=False
    )


# Database session
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


# Base class for database models
Base = declarative_base()


# Database connection dependency
def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


# Create database tables
def create_database():
    Base.metadata.create_all(bind=engine)


# Import models before creating tables
def initialize_database():
    from backend.models import Service
    from backend import models

    Base.metadata.create_all(bind=engine)

    # Default service catalogue
    default_services = [
        {
            "service_name": "AC Technician",
            "description": "Air conditioner installation, repair, maintenance and servicing.",
            "category": "AC Repair"
        },
        {
            "service_name": "Plumber",
            "description": "Tap repair, pipe leakage, drainage and plumbing assistance.",
            "category": "Plumbing"
        },
        {
            "service_name": "Electrician",
            "description": "Electrical repairs, wiring and appliance assistance.",
            "category": "Electrical Work"
        },
        {
            "service_name": "Cleaner",
            "description": "Home cleaning and general cleaning assistance.",
            "category": "Cleaning"
        },
        {
            "service_name": "Painter",
            "description": "Wall painting, interior painting and home painting services.",
            "category": "Painting"
        },
        {
            "service_name": "Gardener",
            "description": "Garden maintenance, plant care and landscaping assistance.",
            "category": "Gardening"
        },
        {
            "service_name": "Carpenter",
            "description": "Furniture repair, woodwork, door fitting and cabinet installation.",
            "category": "Carpentry"
        },
        {
            "service_name": "Pest Control",
            "description": "Treatment and prevention of termites, cockroaches, mosquitoes and other household pests.",
            "category": "Pest Control"
        },
        {
            "service_name": "Appliance Repair",
            "description": "Repair and maintenance of household appliances such as washing machines, refrigerators and microwaves.",
            "category": "Appliance Repair"
        }
    ]

    db = SessionLocal()

    try:
        for service_data in default_services:

            existing_service = db.query(Service).filter(
                Service.service_name == service_data["service_name"]
            ).first()

            if not existing_service:
                db.add(Service(**service_data))

        db.commit()

        print("DEFAULT SERVICES INITIALIZED SUCCESSFULLY!", flush=True)

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
