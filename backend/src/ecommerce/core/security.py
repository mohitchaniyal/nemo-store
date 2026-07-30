from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, SecurityScopes
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash
from sqlmodel.ext.asyncio.session import AsyncSession

# from sqlmodel.ext.asyncio.session import AsyncSession
from ecommerce.apps.account.models import Users

from .config import get_settings
from .database import get_async_session

# from .dependencies import AsyncSessionDep

ACCESS_TOKEN_EXPIRE_MINUTES = 60
JWT_ALGORITHM = "HS256"

security_scheme = OAuth2PasswordBearer(tokenUrl="/api/accounts/login")
password_hash = PasswordHash.recommended()


def create_access_token(
    *, subject: str, scopes: list[str], expires_delta: timedelta | None = None
) -> str:
    expires_at = datetime.now(UTC) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {"sub": subject, "exp": expires_at, "scope": " ".join(scopes)}

    return jwt.encode(
        payload,
        get_settings().JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


def get_password_hash(password: str) -> str:
    return password_hash.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hash.verify(plain_password, hashed_password)


# def get_current_user(
#     token: Annotated[str, Depends(security_scheme)],
#     session: Annotated[Session, Depends(get_session)],
# ) -> models.User:
#     settings = get_settings()
#     credentials_exception = HTTPException(
#         status_code=status.HTTP_401_UNAUTHORIZED,
#         detail="Could not validate credentials.",
#         headers={"WWW-Authenticate": "Bearer"},
#     )

#     try:
#         payload = jwt.decode(
#             token,
#             settings.JWT_SECRET_KEY,
#             algorithms=[JWT_ALGORITHM],
#         )
#         user_id_str: str | None = payload.get("sub")
#         if user_id_str is None:
#             raise credentials_exception
#         user_id = int(user_id_str)
#     except (InvalidTokenError, ValueError) as exc:
#         raise credentials_exception from exc

#     user = session.get(models.User, user_id)
#     if user is None or not user.is_active:
#         raise credentials_exception
#     return user


async def get_current_user(
    security_scopes: SecurityScopes,
    token: Annotated[str, Depends(security_scheme)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
) -> Users:
    if security_scopes.scopes:
        authenticate_value = f'Bearer scope="{security_scopes.scope_str}"'
    else:
        authenticate_value = "Bearer"

    settings = get_settings()

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
        )
        user_id_str: str | None = payload.get("sub")
        if user_id_str is None:
            raise credentials_exception

        user_id = int(user_id_str)
        scope: str = payload.get("scope", "")
        token_scopes = scope.split(" ")

    except (InvalidTokenError, ValueError) as exc:
        raise credentials_exception from exc

    user = await session.get(Users, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Bad Request"
        )

    for scope in security_scopes.scopes:
        if scope not in token_scopes:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not enough permissions",
                headers={"WWW-Authenticate": authenticate_value},
            )
    return user
