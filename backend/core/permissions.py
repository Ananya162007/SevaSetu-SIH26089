
from fastapi import Depends, HTTPException, status

from backend.models.user import User, UserRole
from backend.core.security import get_current_user


def require_customer(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.CUSTOMER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer access only."
        )

    return current_user


def require_worker(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.WORKER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Worker access only."
        )

    return current_user


def require_admin(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access only."
        )

    return current_user