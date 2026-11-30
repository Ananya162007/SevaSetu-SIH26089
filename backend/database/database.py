from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


# Database location
BASE_DIR = Path(__file__).resolve().parent

DATABASE_PATH = BASE_DIR / "sih_platform.db"

DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"


# Database engine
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
    from backend.models import User, WorkerProfile

    Base.metadata.create_all(bind=engine)