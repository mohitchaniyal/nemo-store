from decimal import Decimal
from pydantic import BaseModel,Field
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
    pass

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
