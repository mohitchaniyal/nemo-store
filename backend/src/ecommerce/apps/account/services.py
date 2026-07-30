from fastapi import HTTPException, status
from fastapi.concurrency import run_in_threadpool
from sqlmodel import select
from ecommerce.common.enums import Role

from ecommerce.core.security import (
    create_access_token,
    get_password_hash,
    verify_password,
)

from .models import Users
from .schemas import LoginPostIn, LoginPostOut


class User:
    @staticmethod
    async def create_user(
        *,
        session,
        firstname: str,
        lastname: str,
        password: str,
        username: str,
        phone: str,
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

    # @staticmethod
    # async def get_user_by_username_or_404(*, session, username: str):
    #     statement = select(Users).where(Users.username == username)
    #     user = await session.exec(statement)
    #     user = user.first()
    #     if not user:
    #         raise HTTPException(
    #             status_code=status.HTTP_404_NOT_FOUND,
    #             detail="User Not Found",
    #         )
    #     return user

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
