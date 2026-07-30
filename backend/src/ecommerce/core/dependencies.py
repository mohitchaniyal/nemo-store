from typing import Annotated

from fastapi import Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session
from sqlmodel.ext.asyncio.session import AsyncSession

from ecommerce.apps.account.models import Users

from .database import get_async_session, get_sync_session
from .security import get_current_user

# Create a reusable dependency type
SyncSessionDep = Annotated[Session, Depends(get_sync_session)]

AsyncSessionDep = Annotated[AsyncSession, Depends(get_async_session)]


GetCurrentUserDep = Annotated[Users, Depends(get_current_user)]

OAuthLoginDep = Annotated[OAuth2PasswordRequestForm, Depends()]
