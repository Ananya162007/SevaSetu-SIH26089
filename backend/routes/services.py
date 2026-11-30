
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from backend.database.database import get_db
from backend.models.service import Service
from backend.models.user import User
from backend.schemas.service import (
    ServiceCreate,
    ServiceUpdate,
    ServiceResponse
)
from backend.core.permissions import require_admin


router = APIRouter(
    prefix="/services",
    tags=["Service Management"]
)


# ------------------------------------------------
# GET ALL ACTIVE SERVICES
# ------------------------------------------------

@router.get("/", response_model=list[ServiceResponse])
def get_all_services(
    db: Session = Depends(get_db)
):
    services = db.query(Service).filter(
        Service.is_active == True
    ).order_by(Service.service_name).all()

    return services


# ------------------------------------------------
# GET SERVICE BY ID
# ------------------------------------------------

@router.get("/{service_id}", response_model=ServiceResponse)
def get_service(
    service_id: int,
    db: Session = Depends(get_db)
):
    service = db.query(Service).filter(
        Service.id == service_id,
        Service.is_active == True
    ).first()

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Service not found."
        )

    return service


# ------------------------------------------------
# CREATE NEW SERVICE (ADMIN ONLY)
# ------------------------------------------------

@router.post(
    "/",
    response_model=ServiceResponse,
    status_code=status.HTTP_201_CREATED
)
def create_service(
    data: ServiceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    service_name = data.service_name.strip()

    existing_service = db.query(Service).filter(
        Service.service_name == service_name
    ).first()

    if existing_service:
        raise HTTPException(
            status_code=409,
            detail="This service already exists."
        )

    new_service = Service(
        service_name=service_name,
        description=data.description,
        category=data.category.strip(),
        is_active=True
    )

    try:
        db.add(new_service)
        db.commit()
        db.refresh(new_service)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="This service already exists."
        )

    return new_service


# ------------------------------------------------
# UPDATE SERVICE (ADMIN ONLY)
# ------------------------------------------------

@router.put(
    "/{service_id}",
    response_model=ServiceResponse
)
def update_service(
    service_id: int,
    data: ServiceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    service = db.query(Service).filter(
        Service.id == service_id
    ).first()

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Service not found."
        )

    update_data = data.model_dump(exclude_unset=True)

    if "service_name" in update_data:
        update_data["service_name"] = update_data["service_name"].strip()

        duplicate = db.query(Service).filter(
            Service.service_name == update_data["service_name"],
            Service.id != service_id
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Another service already uses this name."
            )

    if "category" in update_data and update_data["category"] is not None:
        update_data["category"] = update_data["category"].strip()

    try:
        for field, value in update_data.items():
            setattr(service, field, value)

        db.commit()
        db.refresh(service)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Service update conflicts with existing data."
        )

    return service
