from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, Field, ConfigDict

from backend.models.service_request import RequestStatus


class ServiceRequestCreate(BaseModel):

    service_id: Optional[int] = Field(
        default=None,
        gt=0
    )

    description: str = Field(
        min_length=5,
        max_length=2000
    )

    language: str = Field(
        default="English",
        max_length=20
    )

    address: str = Field(
        min_length=5,
        max_length=500
    )

    city: str = Field(
        min_length=2,
        max_length=100
    )

    latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    preferred_radius_km: Literal[2, 5, 10, 15, 25] = 10

    preferred_date: Optional[datetime] = None

    confirm_ai_prediction: bool = False


class ServiceRequestResponse(BaseModel):

    id: int
    customer_id: int
    service_id: int
    description: str
    language: str
    address: str
    city: str

    latitude: Optional[float]
    longitude: Optional[float]

    preferred_radius_km: float

    preferred_date: Optional[datetime]

    status: RequestStatus

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)