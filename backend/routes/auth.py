from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from backend.database.database import get_db
from backend.models.user import User, UserRole, AccountStatus
from backend.models.worker_profile import (
    WorkerProfile,
    VerificationStatus
)
from backend.core.permissions import (
    require_customer,
    require_worker,
    require_admin
)
from backend.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    AuthResponse,
    UserResponse
)
from backend.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# ------------------------------------------------
# USER REGISTRATION
# ------------------------------------------------

@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()

    # Prevent public admin registration
    if data.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Admin accounts cannot be created through public registration."
        )

    # Worker city validation
    if data.role == UserRole.WORKER and not data.city:
        raise HTTPException(
            status_code=400,
            detail="City is required for worker registration."
        )

    # Worker skills validation
    if data.role == UserRole.WORKER and not data.skills:
        raise HTTPException(
            status_code=400,
            detail="Please select at least one worker skill."
        )

    # Check existing email
    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email is already registered."
        )

    # Check existing phone
    if data.phone:
        existing_phone = db.query(User).filter(
            User.phone == data.phone
        ).first()

        if existing_phone:
            raise HTTPException(
                status_code=409,
                detail="Phone number is already registered."
            )

    try:
        # Create user
        new_user = User(
            full_name=data.full_name.strip(),
            email=email,
            phone=data.phone,
            hashed_password=hash_password(data.password),
            role=data.role,
            status=AccountStatus.ACTIVE,
            is_verified=False
        )

        db.add(new_user)
        db.flush()

        # Create worker profile with selected skills
        if data.role == UserRole.WORKER:

            worker_profile = WorkerProfile(
                user_id=new_user.id,
                city=data.city.strip(),
                skills=data.skills,
                verification_status=VerificationStatus.PENDING
            )

            db.add(worker_profile)

        # Save user and worker profile
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email or phone number is already registered."
        )

    except Exception:
        db.rollback()
        raise

    # Generate JWT token
    token = create_access_token({
        "sub": str(new_user.id),
        "role": new_user.role.value
    })

    return AuthResponse(
        access_token=token,
        user=UserResponse(
            id=new_user.id,
            full_name=new_user.full_name,
            email=new_user.email,
            role=new_user.role,
            is_verified=new_user.is_verified
        )
    )


# ------------------------------------------------
# USER LOGIN
# ------------------------------------------------

@router.post(
    "/login",
    response_model=AuthResponse
)
def login_user(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    if user.status != AccountStatus.ACTIVE:
        raise HTTPException(
            status_code=403,
            detail="Your account is not active. Contact administrator."
        )

    token = create_access_token({
        "sub": str(user.id),
        "role": user.role.value
    })

    return AuthResponse(
        access_token=token,
        user=UserResponse(
            id=user.id,
            full_name=user.full_name,
            email=user.email,
            role=user.role,
            is_verified=user.is_verified
        )
    )


# ------------------------------------------------
# GET CURRENT USER PROFILE
# ------------------------------------------------

@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role.value,
        "is_verified": current_user.is_verified
    }


# ------------------------------------------------
# ROLE-BASED ACCESS TEST ROUTES
# ------------------------------------------------

@router.get("/test/customer")
def customer_access(
    current_user: User = Depends(require_customer)
):
    return {
        "message": "Customer access granted",
        "user": current_user.full_name,
        "role": current_user.role.value
    }


@router.get("/test/worker")
def worker_access(
    current_user: User = Depends(require_worker)
):
    return {
        "message": "Worker access granted",
        "user": current_user.full_name,
        "role": current_user.role.value
    }


@router.get("/test/admin")
def admin_access(
    current_user: User = Depends(require_admin)
):
    return {
        "message": "Admin access granted",
        "user": current_user.full_name,
        "role": current_user.role.value
    }