from pydantic import BaseModel, EmailStr
from pydantic_extra_types.phone_numbers import PhoneNumber

from ecommerce.common.enums import Role

from .models import (
    NAME_CONSTRAINT,
    PASSWORD_CONSTRAINT,
    USERNAME_CONSTRAINT,
    IndianPhone,
)


class UserPostIn(BaseModel):
    firstname: NAME_CONSTRAINT
    lastname: NAME_CONSTRAINT
    password: PASSWORD_CONSTRAINT
    username: USERNAME_CONSTRAINT
    phone: IndianPhone
    email: EmailStr


class UserPostOut(BaseModel):
    firstname: str
    lastname: str
    username: str
    phone: str | None = None
    email: str
    role: Role


class LoginPostIn(BaseModel):
    username: str | None = None
    email: None | EmailStr = None
    phonumber: None | PhoneNumber = None
    password: str


class LoginPostOut(BaseModel):
    access_token: str


class GoogleOAuthIn(BaseModel):
    credential: str


class GoogleClientOut(BaseModel):
    client_id: str
