import re
from typing import Sequence
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError

from ecommerce.apps.catalog.models import Categories, Products
from ecommerce.apps.catalog.schemas import (
    CategoryCreate, CategoryUpdate, ProductCreate, ProductUpdate
)

def create_slug(title: str) -> str:
    return re.sub(r'[^a-zA-Z0-9]+', '-', title).strip('-').lower()

class CategoryService:
    @staticmethod
    async def create_category(session: AsyncSession, data: CategoryCreate) -> Categories:
        slug = create_slug(data.title)
        category = Categories(**data.model_dump(), slug=slug)
        session.add(category)
        try:
            await session.commit()
            await session.refresh(category)
            return category
        except IntegrityError:
            await session.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category with this title/slug already exists")

    @staticmethod
    async def get_categories(session: AsyncSession) -> Sequence[Categories]:
        statement = select(Categories).where(Categories.is_active == True, Categories.is_deleted == False)
        result = await session.exec(statement)
        return result.all()

    @staticmethod
    async def get_category(session: AsyncSession, category_id: int) -> Categories:
        category = await session.get(Categories, category_id)
        if not category or not category.is_active or category.is_deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        return category

    @staticmethod
    async def update_category(session: AsyncSession, category_id: int, data: CategoryUpdate) -> Categories:
        category = await session.get(Categories, category_id)
        if not category or category.is_deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        
        update_data = data.model_dump(exclude_unset=True)
        if "title" in update_data:
            update_data["slug"] = create_slug(update_data["title"])
            
        for key, value in update_data.items():
            setattr(category, key, value)
            
        session.add(category)
        try:
            await session.commit()
            await session.refresh(category)
            return category
        except IntegrityError:
            await session.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category with this title/slug already exists")

    @staticmethod
    async def delete_category(session: AsyncSession, category_id: int) -> dict:
        category = await session.get(Categories, category_id)
        if not category or category.is_deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        
        category.is_deleted = True
        category.is_active = False
        session.add(category)
        await session.commit()
        return {"detail": "Category deleted successfully"}


class ProductService:
    @staticmethod
    async def create_product(session: AsyncSession, data: ProductCreate) -> Products:
        slug = create_slug(data.title)
        product = Products(**data.model_dump(), slug=slug)
        session.add(product)
        try:
            await session.commit()
            await session.refresh(product)
            return product
        except IntegrityError:
            await session.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product with this title/slug already exists")

    @staticmethod
    async def get_products(session: AsyncSession, skip: int = 0, limit: int = 10) -> Sequence[Products]:
        statement = select(Products).where(Products.is_active == True, Products.is_deleted == False).offset(skip).limit(limit)
        result = await session.exec(statement)
        return result.all()

    @staticmethod
    async def get_product(session: AsyncSession, product_id: int) -> Products:
        product = await session.get(Products, product_id)
        if not product or not product.is_active or product.is_deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        return product

    @staticmethod
    async def update_product(session: AsyncSession, product_id: int, data: ProductUpdate) -> Products:
        product = await session.get(Products, product_id)
        if not product or product.is_deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        
        update_data = data.model_dump(exclude_unset=True)
        if "title" in update_data:
            update_data["slug"] = create_slug(update_data["title"])
            
        for key, value in update_data.items():
            setattr(product, key, value)
            
        session.add(product)
        try:
            await session.commit()
            await session.refresh(product)
            return product
        except IntegrityError:
            await session.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product with this title/slug already exists")

    @staticmethod
    async def delete_product(session: AsyncSession, product_id: int) -> dict:
        product = await session.get(Products, product_id)
        if not product or product.is_deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        
        product.is_deleted = True
        product.is_active = False
        session.add(product)
        await session.commit()
        return {"detail": "Product deleted successfully"}
