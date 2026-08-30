from fastapi import HTTPException, status
from fastapi.concurrency import run_in_threadpool
from sqlmodel import select
from ecommerce.common.enums import Role
import re
import secrets

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from ecommerce.core.config import get_settings
from ecommerce.core.security import (
    create_access_token,
    get_password_hash,
    verify_password,
)

from .models import Users
from .schemas import LoginPostIn, LoginPostOut


def _fit_name(value: str | None, fallback: str) -> str:
    raw = (value or "").strip().lower()
    letters = "".join(ch for ch in raw if ch.isalpha())
    base = letters or fallback
    if len(base) < 3:
        base = base + fallback
    return base[:10]


def _username_from_email(email: str) -> str:
    local = email.split("@", 1)[0].lower()
    cleaned = re.sub(r"[^a-z0-9]", "", local) or "user"
    return cleaned[:20]


class User:
    @staticmethod
    async def create_user(
        *,
        session,
        firstname: str,
        lastname: str,
        password: str,
        username: str,
        phone: str | None,
        email: str,
        role: Role = Role.Customer,
    ) -> Users:
        hashed_password = await run_in_threadpool(get_password_hash, password)
        user = Users(
            firstname=firstname,
            lastname=lastname,
            password=hashed_password,
            username=username,
            phone=phone,
            email=email,
            role=role,
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return user

    @staticmethod
    async def ensure_admin_user(*, session) -> Users | None:
        """Create the configured admin user if username/email are not taken."""
        settings = get_settings()
        username = settings.ADMIN_USERNAME.strip().lower()
        email = settings.ADMIN_EMAIL.strip().lower()

        existing = (
            await session.exec(
                select(Users).where(
                    (Users.username == username) | (Users.email == email)
                )
            )
        ).first()
        if existing:
            return None

        return await User.create_user(
            session=session,
            firstname=settings.ADMIN_FIRSTNAME.strip(),
            lastname=settings.ADMIN_LASTNAME.strip(),
            email=email,
            password=settings.ADMIN_PASSWORD.strip(),
            phone=settings.ADMIN_PHONE.strip(),
            username=username,
            role=Role.Admin,
        )

    @staticmethod
    async def raise_409_on_email_exist(*, session, email: str):
        statement = select(Users).where(Users.email == email)
        user = await session.exec(statement)
        if user.first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email Already Registered",
            )

    @staticmethod
    async def raise_409_on_number_exist(*, session, phone: str):
        statement = select(Users).where(Users.phone == phone)
        user = await session.exec(statement)
        if user.first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Number Already Registered",
            )

    @staticmethod
    async def raise_409_on_username_exist(*, session, username: str):
        statement = select(Users).where(Users.username == username)
        user = await session.exec(statement)
        if user.first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="username Already Registered",
            )

    @staticmethod
    async def get_user_or_404(*, session, user_id: int):
        statement = select(Users).where(Users.id == user_id)
        user = await session.exec(statement)
        user = user.first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User Not Found",
            )
        return user

    @staticmethod
    async def get_user_by_username_or_404(*, session, username: str):
        statement = select(Users).where(Users.username == username)
        user = await session.exec(statement)
        user = user.first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User Not Found",
            )
        return user

    @staticmethod
    async def get_user_by_email_or_404(*, session, email: str):
        statement = select(Users).where(Users.email == email)
        user = await session.exec(statement)
        user = user.first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User Not Found",
            )
        return user

    @staticmethod
    async def get_user_by_email(*, session, email: str) -> Users | None:
        statement = select(Users).where(Users.email == email)
        return (await session.exec(statement)).first()

    @staticmethod
    async def get_user_by_phone_or_404(*, session, phone: str):
        statement = select(Users).where(Users.phone == phone)
        user = await session.exec(statement)
        user = user.first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User Not Found",
            )
        return user

    @staticmethod
    async def _unique_username(*, session, email: str) -> str:
        base = _username_from_email(email)
        if len(base) < 3:
            base = (base + "user")[:3]
        candidate = base[:20]
        suffix = 0
        while True:
            existing = (
                await session.exec(select(Users).where(Users.username == candidate))
            ).first()
            if not existing:
                return candidate
            suffix += 1
            tail = str(suffix)
            candidate = f"{base[: 20 - len(tail)]}{tail}"

    @staticmethod
    def _verify_google_credential(credential: str) -> dict:
        settings = get_settings()
        try:
            return google_id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                settings.google_client_id,
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid Google credential",
            ) from exc

    @staticmethod
    async def login_with_google(*, session, credential: str) -> LoginPostOut:
        payload = await run_in_threadpool(User._verify_google_credential, credential)

        email = (payload.get("email") or "").strip().lower()
        if not email or not payload.get("email_verified", False):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google account email is not verified",
            )

        user = await User.get_user_by_email(session=session, email=email)
        if not user:
            given = payload.get("given_name") or payload.get("name")
            family = payload.get("family_name")
            username = await User._unique_username(session=session, email=email)
            random_password = secrets.token_urlsafe(12)[:16]
            user = await User.create_user(
                session=session,
                firstname=_fit_name(given, "user"),
                lastname=_fit_name(family, "google"),
                username=username,
                password=random_password,
                phone=None,
                email=email,
            )

        access_token = create_access_token(
            subject=str(user.id), scopes=[user.role]
        )
        return LoginPostOut(access_token=access_token)

    @staticmethod
    async def login_user(*, session, payload: LoginPostIn) -> LoginPostOut:
        if payload.username:
            user: Users = await User.get_user_by_username_or_404(
                session=session, username=payload.username
            )
        elif payload.email:
            user: Users = await User.get_user_by_email_or_404(
                session=session, email=payload.email
            )
        elif payload.phonumber:
            user: Users = await User.get_user_by_phone_or_404(
                session=session, phone=payload.phonumber
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username, email, or phone is required",
            )

        if verify_password(
            plain_password=payload.password, hashed_password=user.password
        ):
            access_token = create_access_token(
                subject=str(user.id), scopes=[user.role]
            )
            return LoginPostOut(access_token=access_token)

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Username or Password Incorrect",
        )
