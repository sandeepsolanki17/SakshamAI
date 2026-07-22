from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.core.security import create_access_token
from app.db.models import UserModel
from app.auth.schemas import UserLogin, AuthResponse, UserOut
from app.auth.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login", response_model=AuthResponse)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    # Look up user by email or by requested role (demo mode)
    query = select(UserModel).where(UserModel.email == credentials.email)
    result = await db.execute(query)
    user = result.scalar_one_or_none()

    if user is None and credentials.role:
        # If user email not found, search by role for demo mode instant login
        query_role = select(UserModel).where(UserModel.role == credentials.role)
        result_role = await db.execute(query_role)
        user = result_role.scalar_one_or_none()

    if user is None:
        # Fallback to default operator user for demo mode
        result_default = await db.execute(select(UserModel).where(UserModel.id == "u-op"))
        user = result_default.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    token = create_access_token(subject=user.id)
    return AuthResponse(token=token, user=UserOut.model_validate(user))

@router.get("/me", response_model=UserOut)
async def me(current_user: UserModel = Depends(get_current_user)):
    return UserOut.model_validate(current_user)
