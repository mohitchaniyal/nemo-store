from fastapi import APIRouter

from ecommerce.core.config import get_settings
from ecommerce.core.dependencies import (
    AsyncSessionDep,
    GetCurrentUserDep,
    OAuthLoginDep,
)

from .schemas import (
    GoogleClientOut,
    GoogleOAuthIn,
    LoginPostIn,
    LoginPostOut,
    UserPostIn,
    UserPostOut,
)
from .services import User

account_router = APIRouter(
    prefix="/accounts", tags=["User Authentication/Authorization"]
)


@account_router.post("/", response_model=UserPostOut)
async def create_user(session: AsyncSessionDep, payload: UserPostIn):
    await User.raise_409_on_username_exist(
        session=session, username=payload.username
    )
    await User.raise_409_on_number_exist(session=session, phone=payload.phone)
    await User.raise_409_on_email_exist(session=session, email=payload.email)

    user = await User.create_user(
        session=session,
        firstname=payload.firstname,
        lastname=payload.lastname,
        username=payload.username,
        password=payload.password,
        phone=payload.phone,
        email=payload.email,
    )
    return user


@account_router.get("/", response_model=UserPostOut)
async def get_user(
    user: GetCurrentUserDep,
    session: AsyncSessionDep,
):
    return user


@account_router.post("/login", response_model=LoginPostOut)
async def login(payload: OAuthLoginDep, session: AsyncSessionDep):
    token = await User.login_user(
        session=session,
        payload=LoginPostIn(
            username=payload.username, password=payload.password
        ),
    )
    return token


@account_router.get("/oauth/google/client-id", response_model=GoogleClientOut)
async def google_client_id():
    return GoogleClientOut(client_id=get_settings().google_client_id)


@account_router.post("/oauth/google", response_model=LoginPostOut)
async def google_oauth_login(payload: GoogleOAuthIn, session: AsyncSessionDep):
    return await User.login_with_google(
        session=session, credential=payload.credential
    )
