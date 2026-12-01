from typing import Optional, List

from pydantic import BaseModel, Field

from backend.models.user import UserRole


# Registration request
class RegisterRequest(BaseModel):

    full_name: str = Field(min_length=2, max_length=150)

    email: str = Field(min_length=5, max_length=255)

    phone: Optional[str] = Field(default=None, max_length=20)

    password: str = Field(min_length=8, max_length=128)

    role: UserRole

    city: Optional[str] = Field(default=None, max_length=100)

    skills: Optional[List[str]] = None


# Login request
class LoginRequest(BaseModel):

    email: str = Field(min_length=5, max_length=255)

    password: str = Field(min_length=8, max_length=128)


# User information returned by API
class UserResponse(BaseModel):

    id: int

    full_name: str

    email: str

    role: UserRole

    is_verified: bool


# Authentication response
class AuthResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"

    user: UserResponse