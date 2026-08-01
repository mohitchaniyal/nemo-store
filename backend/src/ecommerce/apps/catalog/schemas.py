from decimal import Decimal
from datetime import datetime
from pydantic import BaseModel, Field
from .models import TITLE_CONSTRAINT
from typing import Annotated


Price = Annotated[
    Decimal,
    Field(max_digits=10, decimal_places=2)
]


class CategoryBase(BaseModel):
    title: TITLE_CONSTRAINT
    sort_order: int
    image_path: str


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    title: TITLE_CONSTRAINT | None = None
    sort_order: int | None = None
    image_path: str | None = None
    is_active: bool | None = None


class CategoryRead(CategoryBase):
    id: int
    slug: str
    is_active: bool


class ProductImageBase(BaseModel):
    title: TITLE_CONSTRAINT
    image_path: str
    sort_order: int = 0


class ProductImageCreate(ProductImageBase):
    product_id: int


class ProductImageUpdate(BaseModel):
    title: TITLE_CONSTRAINT | None = None
    image_path: str | None = None
    sort_order: int | None = None
    is_active: bool | None = None


class ProductImageRead(ProductImageBase):
    id: int
    slug: str
    product_id: int
    is_active: bool


class ProductBase(BaseModel):
    title: TITLE_CONSTRAINT
    description: str
    sort_order: int
    actual_price: Price
    discounted_price: Price
    quantity: int
    is_featured: bool
    category_id: int


class ProductCreate(ProductBase):
    images: list[ProductImageBase] = []


class ProductUpdate(BaseModel):
    title: TITLE_CONSTRAINT | None = None
    description: str | None = None
    sort_order: int | None = None
    actual_price: Price | None = None
    discounted_price: Price | None = None
    quantity: int | None = None
    is_featured: bool | None = None
    category_id: int | None = None
    is_active: bool | None = None


class ProductRead(ProductBase):
    id: int
    slug: str
    is_active: bool
    images: list[ProductImageRead] = []
    primary_image: str | None = None
    category_name: str | None = None
    avg_rating: float | None = None
    feedback_count: int = 0


class FeedbackCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=1, max_length=1000)


class FeedbackRead(BaseModel):
    id: int
    rating: int
    comment: str
    product_id: int
    user_id: int
    username: str | None = None
    created_at: datetime
    is_active: bool


class BannerBase(BaseModel):
    title: TITLE_CONSTRAINT
    screen: str
    image_path: str
    sort_order: int


class BannerCreate(BannerBase):
    pass


class BannerUpdate(BaseModel):
    title: TITLE_CONSTRAINT | None = None
    screen: str | None = None
    image_path: str | None = None
    sort_order: int | None = None
    is_active: bool | None = None


class BannerRead(BannerBase):
    id: int
    slug: str
    is_active: bool


class SearchProductItem(BaseModel):
    id: int
    title: str
    slug: str
    type: str = "product"
    primary_image: str | None = None
    discounted_price: Price | None = None


class SearchCategoryItem(BaseModel):
    id: int
    title: str
    slug: str
    type: str = "category"
    image_path: str | None = None


class SearchResponse(BaseModel):
    products: list[SearchProductItem]
    categories: list[SearchCategoryItem]
