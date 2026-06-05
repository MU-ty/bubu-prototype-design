from pydantic import BaseModel, Field


class RegisterBody(BaseModel):
    account: str = Field(min_length=2, max_length=64)
    password: str = Field(min_length=6, max_length=128)
    name: str = Field(min_length=1, max_length=100)
    role: str = Field(pattern="^(teacher|student)$")
    schoolName: str | None = None


class LoginBody(BaseModel):
    account: str
    password: str
    deviceType: str = "teacher"


class AuthResponse(BaseModel):
    accessToken: str
    tokenType: str = "Bearer"
    user: dict
