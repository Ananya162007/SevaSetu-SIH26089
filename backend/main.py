import os

from backend.database.database import SessionLocal, initialize_database
from backend.models.user import User, UserRole, AccountStatus
from backend.core.security import hash_password

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.routes.auth import router as auth_router
from backend.routes.services import router as services_router
from backend.routes.requests import router as requests_router
from backend.routes.ai import router as ai_router
from backend.routes.matching import router as matching_router
from backend.routes.workers import router as workers_router
from backend.routes.offers import router as offers_router
from backend.routes.bookings import router as bookings_router
from backend.routes.reviews import router as reviews_router
from backend.routes.admin import router as admin_router

app = FastAPI(
    title="SIH26089 Service Platform API",
    description="Intelligent Service Discovery and Fair Workforce Allocation Platform",
    version="1.0.0"
)

# SECURE ADMIN ACCOUNT INITIALIZATION

def initialize_admin():

    admin_name = os.getenv("ADMIN_NAME")
    admin_email = os.getenv("ADMIN_EMAIL")
    admin_password = os.getenv("ADMIN_PASSWORD")

    # Skip if credentials are not configured
    if not all([admin_name, admin_email, admin_password]):
        print("Admin initialization skipped: credentials not configured.")
        return

    db = SessionLocal()

    try:
        email = admin_email.strip().lower()

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("Admin account already exists. No changes made.")
            return

        if len(admin_password) < 8:
            raise ValueError("Admin password must contain at least 8 characters.")

        admin = User(
            full_name=admin_name.strip(),
            email=email,
            phone=None,
            hashed_password=hash_password(admin_password),
            role=UserRole.ADMIN,
            status=AccountStatus.ACTIVE,
            is_verified=True
        )

        db.add(admin)
        db.commit()

        print("ADMIN ACCOUNT CREATED SUCCESSFULLY!")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


# CORS CONFIGURATION
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://sevasetu-frontend-z2vf.onrender.com",
    "https://sevasetu-frontend-eight.vercel.app",
    os.getenv("FRONTEND_URL"),
]

allowed_origins = [
    origin for origin in allowed_origins if origin
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REGISTER API ROUTERS

app.include_router(auth_router)
app.include_router(services_router)
app.include_router(requests_router)
app.include_router(ai_router)
app.include_router(matching_router)
app.include_router(workers_router)
app.include_router(offers_router)
app.include_router(bookings_router)
app.include_router(reviews_router)
app.include_router(admin_router)


# HOME ROUTE

@app.get("/")
def home():
    return {
        "message": "SIH26089 Backend is Running!",
        "status": "online"
    }


# HEALTH CHECK

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "database": "configured",
        "authentication": "enabled",
        "service_management": "enabled",
        "worker_management": "enabled"
    }
# INITIALIZE ADMIN ON BACKEND STARTUP

@app.on_event("startup")
def startup_event():
    initialize_database()
    initialize_admin()