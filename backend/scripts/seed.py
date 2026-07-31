import asyncio
import os
import sys
from decimal import Decimal

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'src'))

from ecommerce.core.database import get_async_session
from ecommerce.core.config import get_settings
import pandas as pd
settings = get_settings()




async def main():
    async for session in get_async_session():
        await create_admin_user(session)
        await create_categories(session)
        await create_banners(session)


async def create_admin_user(session):
    from ecommerce.apps.account.services import User as UsersService
    from ecommerce.common.enums import Role
    
    # Optional: check if admin already exists to prevent duplicate error on re-run
    
    admin_user = await UsersService.create_user(
        session=session,
        firstname=settings.ADMIN_FIRSTNAME,
        lastname=settings.ADMIN_LASTNAME,
        email=settings.ADMIN_EMAIL,
        password=settings.ADMIN_PASSWORD,
        phone=settings.ADMIN_PHONE,
        username=settings.ADMIN_USERNAME,
        role=Role.Admin
    )
    session.add(admin_user)
    await session.commit()


async def create_categories(session):
    from ecommerce.apps.catalog.services import CategoryService
    from ecommerce.apps.catalog.schemas import CategoryCreate

    categories = [
        "Action Figures",
        "Custom Jewelry",
        "Cosplay Props",
        "Miniatures",
        "Home Decor",
        "Prototyping",
        "Art Sculptures",
        "Mechanical Parts",
        "Keychains",
        "Phone Stands"
    ]
    
    db_categories = []
    for i, title in enumerate(categories):
        category = await CategoryService.create_category(
            session=session,
            data=CategoryCreate(
                title=title,
                sort_order=i+1,
                image_path="http://localhost:8000/static/images/categories/action-figures.jpg",
            )   
        )
        db_categories.append(category)
        session.add(category)
        
    # We don't necessarily need to commit twice, but doing it ensures IDs are generated
    await session.commit()

    products = [
        {
            "title": "Superhero Action Figure",
            "description": "High detail 3D printed action figure painted in vibrant colors.",
            "category_id": db_categories[0].id,
            "actual_price": Decimal("120.00"),
            "discounted_price": Decimal("99.99"),
            "quantity": 50,
            "is_featured": True,
            "sort_order": 1
        },
        {
            "title": "Anime Character Figurine",
            "description": "Premium 3D printed anime character with custom stand.",
            "category_id": db_categories[0].id,
            "actual_price": Decimal("150.00"),
            "discounted_price": Decimal("135.00"),
            "quantity": 30,
            "is_featured": False,
            "sort_order": 2
        },
        {
            "title": "Abstract Geometric Ring",
            "description": "3D printed resin ring featuring abstract geometry.",
            "category_id": db_categories[1].id,
            "actual_price": Decimal("45.00"),
            "discounted_price": Decimal("35.00"),
            "quantity": 100,
            "is_featured": True,
            "sort_order": 1
        },
        {
            "title": "Master Sword Replica",
            "description": "Life-sized cosplay prop printed in durable PETG.",
            "category_id": db_categories[2].id,
            "actual_price": Decimal("250.00"),
            "discounted_price": Decimal("199.99"),
            "quantity": 10,
            "is_featured": True,
            "sort_order": 1
        },
        {
            "title": "DnD Orc Miniature",
            "description": "Highly detailed 28mm miniature for tabletop gaming.",
            "category_id": db_categories[3].id,
            "actual_price": Decimal("15.00"),
            "discounted_price": Decimal("12.00"),
            "quantity": 200,
            "is_featured": False,
            "sort_order": 1
        },
        {
            "title": "Low Poly Planter",
            "description": "Minimalist home decor planter for succulents.",
            "category_id": db_categories[4].id,
            "actual_price": Decimal("25.00"),
            "discounted_price": Decimal("20.00"),
            "quantity": 75,
            "is_featured": True,
            "sort_order": 1
        },
        {
            "title": "Custom Gear Assembly",
            "description": "Functional mechanical gear assembly for prototyping.",
            "category_id": db_categories[5].id,
            "actual_price": Decimal("60.00"),
            "discounted_price": Decimal("55.00"),
            "quantity": 15,
            "is_featured": False,
            "sort_order": 1
        },
        {
            "title": "Modern Art Bust",
            "description": "3D printed artistic bust using marble-like PLA.",
            "category_id": db_categories[6].id,
            "actual_price": Decimal("85.00"),
            "discounted_price": Decimal("70.00"),
            "quantity": 25,
            "is_featured": True,
            "sort_order": 1
        },
        {
            "title": "Custom Name Keychain",
            "description": "Personalized 3D printed keychain.",
            "category_id": db_categories[8].id,
            "actual_price": Decimal("10.00"),
            "discounted_price": Decimal("8.00"),
            "quantity": 500,
            "is_featured": False,
            "sort_order": 1
        },
        {
            "title": "Octopus Phone Stand",
            "description": "Cute and flexible phone stand shaped like an octopus.",
            "category_id": db_categories[9].id,
            "actual_price": Decimal("18.00"),
            "discounted_price": Decimal("15.00"),
            "quantity": 120,
            "is_featured": True,
            "sort_order": 1
        }
    ]

    from ecommerce.apps.catalog.services import ProductService
    from ecommerce.apps.catalog.schemas import ProductCreate

    for product in products:
        product_model = await ProductService.create_product(
            session=session,
            data=ProductCreate( 
                title=product["title"],
                description=product["description"],
                category_id=product["category_id"],
                actual_price=product["actual_price"],
                discounted_price=product["discounted_price"],
                quantity=product["quantity"],
                is_featured=product["is_featured"],
                sort_order=product["sort_order"],
            ),
        )
        session.add(product_model)
    await session.commit()

async def create_banners(session):
    from ecommerce.apps.catalog.services import BannerService
    from ecommerce.apps.catalog.schemas import BannerCreate
    df = pd.read_csv("src/ecommerce/static/Mapings/mappings.csv")
    for index, row in df.iterrows():
        banner = await BannerService.create_banner(
            session=session,
            data=BannerCreate( 
                title=row["title"],
                screen=row["screen"],
                image_path=row["image_path"],
                sort_order=row["sort_order"],
            ),
        )
        session.add(banner)
    await session.commit()
    

if __name__ == "__main__":

    asyncio.run(main())