from typing import Annotated

from pydantic import EmailStr, StringConstraints
from pydantic_extra_types.phone_numbers import PhoneNumber
from sqlmodel import Field

from ecommerce.common.base_model import BaseModel
from ecommerce.common.enums import Role

NAME_CONSTRAINT = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=3, max_length=10, to_lower=True
    ),
]

USERNAME_CONSTRAINT = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=3, max_length=20, to_lower=True
    ),
]


class IndianPhone(PhoneNumber):
    phone_format = "E164"


PASSWORD_CONSTRAINT = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=5, max_length=16),
]


class Users(BaseModel, table=True):
    firstname: NAME_CONSTRAINT
    lastname: NAME_CONSTRAINT
    password: PASSWORD_CONSTRAINT
    role: Role = Field(default=Role.Customer)
    email: EmailStr = Field(index=True, unique=True)
    username: USERNAME_CONSTRAINT
    phone: IndianPhone | None = Field(default=None, index=True, unique=True)

