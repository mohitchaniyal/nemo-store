import re
import uuid
from typing import Sequence
from sqlmodel import select, col
from sqlmodel.ext.asyncio.session import AsyncSession
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload

from ecommerce.apps.catalog.models import (
    Categories,
    Products,
    Banners,
    ProductImages,
    ProductFeedback,
)
from ecommerce.apps.account.models import Users
from ecommerce.apps.catalog.schemas import (
    CategoryCreate,
    CategoryUpdate,
    ProductCreate,
    ProductUpdate,
    ProductRead,
    ProductImageBase,
    ProductImageCreate,
    ProductImageUpdate,
    ProductImageRead,
    BannerCreate,
    BannerUpdate,
    FeedbackCreate,
    FeedbackRead,
    SearchResponse,
    SearchProductItem,
    SearchCategoryItem,
)


def create_slug(title: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", title).strip("-").lower()


def _normalize_sku(sku: str) -> str:
    return re.sub(r"[^a-zA-Z0-9\-]+", "-", sku).strip("-")


def _auto_sku(slug: str, product_id: int) -> str:
    base = (slug or "sku").strip("-") or "sku"
    return f"{base}{product_id}"


def _sorted_images(images: list[ProductImages]) -> list[ProductImages]:
    return sorted(
        [img for img in images if img.is_active and not img.is_deleted],
        key=lambda i: i.sort_order,
    )


def _product_to_read(product: Products) -> ProductRead:
    images = _sorted_images(product.images or [])
    feedbacks = [
        f for f in (product.feedbacks or []) if f.is_active and not f.is_deleted
    ]
    avg = None
    if feedbacks:
        avg = round(sum(f.rating for f in feedbacks) / len(feedbacks), 1)

    primary = images[0].image_path if images else None
    category_name = product.category.title if product.category else None

    return ProductRead(
        id=product.id,
        title=product.title,
        description=product.description,
        slug=product.slug,
        sku=product.sku or "",
        sort_order=product.sort_order,
        actual_price=product.actual_price,
        discounted_price=product.discounted_price,
        quantity=product.quantity,
        is_featured=product.is_featured,
        category_id=product.category_id or 0,
        is_active=product.is_active,
        length=product.length,
        breadth=product.breadth,
        height=product.height,
        weight=product.weight,
        images=[
            ProductImageRead(
                id=img.id,
                title=img.title,
                slug=img.slug,
                image_path=img.image_path,
                sort_order=img.sort_order,
                product_id=img.product_id,
                is_active=img.is_active,
            )
            for img in images
        ],
        primary_image=primary,
        category_name=category_name,
        avg_rating=avg,
        feedback_count=len(feedbacks),
    )


async def _load_product(session: AsyncSession, product_id: int) -> Products | None:
    statement = (
        select(Products)
        .where(Products.id == product_id)
        .options(
            selectinload(Products.images),
            selectinload(Products.feedbacks),
            selectinload(Products.category),
        )
    )
    result = await session.exec(statement)
    return result.first()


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
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category with this title/slug already exists",
            )

    @staticmethod
    async def get_categories(session: AsyncSession) -> Sequence[Categories]:
        statement = select(Categories).where(
            Categories.is_active == True, Categories.is_deleted == False
        )
        result = await session.exec(statement)
        return result.all()

    @staticmethod
    async def get_category(session: AsyncSession, category_id: int) -> Categories:
        category = await session.get(Categories, category_id)
        if not category or not category.is_active or category.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
            )
        return category

    @staticmethod
    async def update_category(
        session: AsyncSession, category_id: int, data: CategoryUpdate
    ) -> Categories:
        category = await session.get(Categories, category_id)
        if not category or category.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
            )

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
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category with this title/slug already exists",
            )

    @staticmethod
    async def delete_category(session: AsyncSession, category_id: int) -> dict:
        category = await session.get(Categories, category_id)
        if not category or category.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
            )

        category.is_deleted = True
        category.is_active = False
        session.add(category)
        await session.commit()
        return {"detail": "Category deleted successfully"}


class ProductService:
    @staticmethod
    async def _add_images(
        session: AsyncSession, product: Products, images: list[ProductImageBase]
    ):
        for img_data in images:
            slug = create_slug(f"{product.slug}-{img_data.title}-{img_data.sort_order}")
            image = ProductImages(
                title=img_data.title,
                slug=slug,
                image_path=img_data.image_path,
                sort_order=img_data.sort_order,
                product_id=product.id,
            )
            session.add(image)

    @staticmethod
    async def create_product(session: AsyncSession, data: ProductCreate) -> ProductRead:
        payload = data.model_dump(exclude={"images"})
        slug = create_slug(data.title)
        sku = _normalize_sku(payload.pop("sku", "") or "")
        product = Products(
            **payload, slug=slug, sku=sku or f"tmp-{uuid.uuid4().hex[:12]}"
        )
        session.add(product)
        try:
            await session.commit()
            await session.refresh(product)
        except IntegrityError:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product with this title, slug, or SKU already exists",
            )

        if not sku:
            product.sku = _auto_sku(slug, product.id)
            session.add(product)
            try:
                await session.commit()
                await session.refresh(product)
            except IntegrityError:
                await session.rollback()
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Product with this SKU already exists",
                )

        if data.images:
            await ProductService._add_images(session, product, data.images)
            try:
                await session.commit()
            except IntegrityError:
                await session.rollback()
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Failed to add product images (duplicate slug)",
                )

        product = await _load_product(session, product.id)
        return _product_to_read(product)

    @staticmethod
    async def get_products(
        session: AsyncSession,
        skip: int = 0,
        limit: int = 10,
        category_id: int | None = None,
    ) -> list[ProductRead]:
        statement = (
            select(Products)
            .where(Products.is_active == True, Products.is_deleted == False)
            .options(
                selectinload(Products.images),
                selectinload(Products.feedbacks),
                selectinload(Products.category),
            )
            .offset(skip)
            .limit(limit)
        )
        if category_id is not None:
            statement = statement.where(Products.category_id == category_id)

        result = await session.exec(statement)
        return [_product_to_read(p) for p in result.all()]

    @staticmethod
    async def get_product(session: AsyncSession, product_id: int) -> ProductRead:
        product = await _load_product(session, product_id)
        if not product or not product.is_active or product.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )
        return _product_to_read(product)

    @staticmethod
    async def update_product(
        session: AsyncSession, product_id: int, data: ProductUpdate
    ) -> ProductRead:
        product = await session.get(Products, product_id)
        if not product or product.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )

        update_data = data.model_dump(exclude_unset=True)
        if "title" in update_data:
            update_data["slug"] = create_slug(update_data["title"])
        if "sku" in update_data:
            sku = _normalize_sku(update_data["sku"] or "")
            if not sku:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="SKU cannot be empty",
                )
            update_data["sku"] = sku

        for key, value in update_data.items():
            setattr(product, key, value)

        session.add(product)
        try:
            await session.commit()
        except IntegrityError:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product with this title, slug, or SKU already exists",
            )

        product = await _load_product(session, product_id)
        return _product_to_read(product)

    @staticmethod
    async def delete_product(session: AsyncSession, product_id: int) -> dict:
        product = await session.get(Products, product_id)
        if not product or product.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )

        product.is_deleted = True
        product.is_active = False
        session.add(product)
        await session.commit()
        return {"detail": "Product deleted successfully"}


class ProductImageService:
    @staticmethod
    async def create_image(
        session: AsyncSession, data: ProductImageCreate
    ) -> ProductImageRead:
        product = await session.get(Products, data.product_id)
        if not product or product.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )

        slug = create_slug(f"{product.slug}-{data.title}-{data.sort_order}")
        image = ProductImages(
            title=data.title,
            slug=slug,
            image_path=data.image_path,
            sort_order=data.sort_order,
            product_id=data.product_id,
        )
        session.add(image)
        try:
            await session.commit()
            await session.refresh(image)
        except IntegrityError:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image with this slug already exists",
            )

        return ProductImageRead(
            id=image.id,
            title=image.title,
            slug=image.slug,
            image_path=image.image_path,
            sort_order=image.sort_order,
            product_id=image.product_id,
            is_active=image.is_active,
        )

    @staticmethod
    async def get_product_images(
        session: AsyncSession, product_id: int
    ) -> list[ProductImageRead]:
        statement = (
            select(ProductImages)
            .where(
                ProductImages.product_id == product_id,
                ProductImages.is_active == True,
                ProductImages.is_deleted == False,
            )
            .order_by(ProductImages.sort_order)
        )
        result = await session.exec(statement)
        images = result.all()
        return [
            ProductImageRead(
                id=img.id,
                title=img.title,
                slug=img.slug,
                image_path=img.image_path,
                sort_order=img.sort_order,
                product_id=img.product_id,
                is_active=img.is_active,
            )
            for img in images
        ]

    @staticmethod
    async def update_image(
        session: AsyncSession, image_id: int, data: ProductImageUpdate
    ) -> ProductImageRead:
        image = await session.get(ProductImages, image_id)
        if not image or image.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Image not found"
            )

        update_data = data.model_dump(exclude_unset=True)
        if "title" in update_data:
            update_data["slug"] = create_slug(
                f"{update_data['title']}-{image.product_id}-{update_data.get('sort_order', image.sort_order)}"
            )

        for key, value in update_data.items():
            setattr(image, key, value)

        session.add(image)
        try:
            await session.commit()
            await session.refresh(image)
        except IntegrityError:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Image slug conflict",
            )

        return ProductImageRead(
            id=image.id,
            title=image.title,
            slug=image.slug,
            image_path=image.image_path,
            sort_order=image.sort_order,
            product_id=image.product_id,
            is_active=image.is_active,
        )

    @staticmethod
    async def delete_image(session: AsyncSession, image_id: int) -> dict:
        image = await session.get(ProductImages, image_id)
        if not image or image.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Image not found"
            )

        image.is_deleted = True
        image.is_active = False
        session.add(image)
        await session.commit()
        return {"detail": "Image deleted successfully"}


class FeedbackService:
    @staticmethod
    async def create_feedback(
        session: AsyncSession,
        product_id: int,
        user_id: int,
        data: FeedbackCreate,
    ) -> FeedbackRead:
        product = await session.get(Products, product_id)
        if not product or product.is_deleted or not product.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )

        existing = await session.exec(
            select(ProductFeedback).where(
                ProductFeedback.product_id == product_id,
                ProductFeedback.user_id == user_id,
                ProductFeedback.is_deleted == False,
            )
        )
        if existing.first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You have already reviewed this product",
            )

        feedback = ProductFeedback(
            rating=data.rating,
            comment=data.comment,
            product_id=product_id,
            user_id=user_id,
        )
        session.add(feedback)
        await session.commit()
        await session.refresh(feedback)

        user = await session.get(Users, user_id)
        return FeedbackRead(
            id=feedback.id,
            rating=feedback.rating,
            comment=feedback.comment,
            product_id=feedback.product_id,
            user_id=feedback.user_id,
            username=user.username if user else None,
            created_at=feedback.created_at,
            is_active=feedback.is_active,
        )

    @staticmethod
    async def get_feedbacks(
        session: AsyncSession, product_id: int
    ) -> list[FeedbackRead]:
        statement = (
            select(ProductFeedback)
            .where(
                ProductFeedback.product_id == product_id,
                ProductFeedback.is_active == True,
                ProductFeedback.is_deleted == False,
            )
            .order_by(col(ProductFeedback.created_at).desc())
        )
        result = await session.exec(statement)
        feedbacks = result.all()

        items = []
        for fb in feedbacks:
            user = await session.get(Users, fb.user_id) if fb.user_id else None
            items.append(
                FeedbackRead(
                    id=fb.id,
                    rating=fb.rating,
                    comment=fb.comment,
                    product_id=fb.product_id,
                    user_id=fb.user_id or 0,
                    username=user.username if user else None,
                    created_at=fb.created_at,
                    is_active=fb.is_active,
                )
            )
        return items

    @staticmethod
    async def delete_feedback(
        session: AsyncSession, feedback_id: int, user_id: int, is_admin: bool
    ) -> dict:
        feedback = await session.get(ProductFeedback, feedback_id)
        if not feedback or feedback.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Feedback not found"
            )
        if not is_admin and feedback.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own feedback",
            )

        feedback.is_deleted = True
        feedback.is_active = False
        session.add(feedback)
        await session.commit()
        return {"detail": "Feedback deleted successfully"}


class SearchService:
    @staticmethod
    async def search(
        session: AsyncSession, q: str, limit: int = 8
    ) -> SearchResponse:
        query = q.strip()
        if len(query) < 1:
            return SearchResponse(products=[], categories=[])

        pattern = f"%{query}%"

        product_stmt = (
            select(Products)
            .where(
                Products.is_active == True,
                Products.is_deleted == False,
                col(Products.title).ilike(pattern),
            )
            .options(selectinload(Products.images))
            .limit(limit)
        )
        products = (await session.exec(product_stmt)).all()

        category_stmt = (
            select(Categories)
            .where(
                Categories.is_active == True,
                Categories.is_deleted == False,
                col(Categories.title).ilike(pattern),
            )
            .limit(limit)
        )
        categories = (await session.exec(category_stmt)).all()

        product_items = []
        for p in products:
            images = _sorted_images(p.images or [])
            product_items.append(
                SearchProductItem(
                    id=p.id,
                    title=p.title,
                    slug=p.slug,
                    primary_image=images[0].image_path if images else None,
                    discounted_price=p.discounted_price,
                )
            )

        category_items = [
            SearchCategoryItem(
                id=c.id,
                title=c.title,
                slug=c.slug,
                image_path=c.image_path,
            )
            for c in categories
        ]

        return SearchResponse(products=product_items, categories=category_items)


class BannerService:
    @staticmethod
    async def create_banner(session: AsyncSession, data: BannerCreate) -> Banners:
        slug = create_slug(data.title)
        banner = Banners(**data.model_dump(), slug=slug)
        session.add(banner)
        try:
            await session.commit()
            await session.refresh(banner)
            return banner
        except IntegrityError:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Banner with this title/slug already exists",
            )

    @staticmethod
    async def get_banners(session: AsyncSession) -> Sequence[Banners]:
        statement = (
            select(Banners)
            .where(Banners.is_active == True, Banners.is_deleted == False)
            .order_by(Banners.sort_order)
        )
        result = await session.exec(statement)
        return result.all()

    @staticmethod
    async def get_banner(session: AsyncSession, banner_id: int) -> Banners:
        banner = await session.get(Banners, banner_id)
        if not banner or not banner.is_active or banner.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Banner not found"
            )
        return banner

    @staticmethod
    async def update_banner(
        session: AsyncSession, banner_id: int, data: BannerUpdate
    ) -> Banners:
        banner = await session.get(Banners, banner_id)
        if not banner or banner.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Banner not found"
            )

        update_data = data.model_dump(exclude_unset=True)
        if "title" in update_data:
            update_data["slug"] = create_slug(update_data["title"])

        for key, value in update_data.items():
            setattr(banner, key, value)

        session.add(banner)
        try:
            await session.commit()
            await session.refresh(banner)
            return banner
        except IntegrityError:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Banner with this title/slug already exists",
            )

    @staticmethod
    async def delete_banner(session: AsyncSession, banner_id: int) -> dict:
        banner = await session.get(Banners, banner_id)
        if not banner or banner.is_deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Banner not found"
            )

        banner.is_deleted = True
        banner.is_active = False
        session.add(banner)
        await session.commit()
        return {"detail": "Banner deleted successfully"}
