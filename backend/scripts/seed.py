import asyncio
import os
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), "..", "src"))

from ecommerce.apps.account.services import User
from ecommerce.core.database import get_async_session


async def create_admin_user(session):
    created = await User.ensure_admin_user(session=session)
    if created:
        print(f"Admin user created: {created.username}")
    else:
        print("Admin user already exists — nothing to do")


async def main():
    async for session in get_async_session():
        await create_admin_user(session)


if __name__ == "__main__":
    asyncio.run(main())
