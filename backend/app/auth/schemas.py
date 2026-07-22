from pydantic import BaseModel, EmailStr
from typing import Optional

class UserLogin(BaseModel):
    email: EmailStr
    role: Optional[str] = None  # Optional role parameter for demo sign in

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserOut(BaseModel):
    id: str
    name: str
    role: str
    org: str
    email: str

    class Config:
        from_attributes = True

class AuthResponse(BaseModel):
    token: str
    user: UserOut
