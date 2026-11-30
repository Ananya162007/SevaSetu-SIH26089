
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


class ServiceCreate(BaseModel):

    service_name: str = Field(
        min_length=2,
        max_length=100
    )

    description: Optional[str] = Field(
        default=None,
        max_length=1000
    )

    category: str = Field(
        min_length=2,
        max_length=100
    )


class ServiceUpdate(BaseModel):

    service_name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    description: Optional[str] = Field(
        default=None,
        max_length=1000
    )

    category: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    is_active: Optional[bool] = None


class ServiceResponse(BaseModel):

    id: int
    service_name: str
    description: Optional[str]
    category: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
