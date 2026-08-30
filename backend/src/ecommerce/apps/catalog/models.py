from decimal import Decimal
from typing import Annotated, Optional

from pydantic import StringConstraints
from sqlmodel import Field, Relationship

from ecommerce.common.base_model import BaseModel

TITLE_CONSTRAINT = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=3, max_length=30),
]


class Categories(BaseModel, table=True):
    title: TITLE_CONSTRAINT
    slug: str = Field(unique=True, index=True)
    sort_order: int
    image_path: str
    products: list["Products"] = Relationship(back_populates="category")


class Products(BaseModel, table=True):
    title: TITLE_CONSTRAINT
    description: str
    slug: str = Field(unique=True, index=True)
    sku: str = Field(default="", unique=True, index=True)
    sort_order: int
    actual_price: Decimal
    discounted_price: Decimal
    quantity: int
    is_featured: bool
    # Package dimensions for Velocity (cm / kg)
    length: float = Field(default=20.0)
    breadth: float = Field(default=15.0)
    height: float = Field(default=10.0)
    weight: float = Field(default=0.5)
    category_id: int | None = Field(default=None, foreign_key="categories.id")
    category: Optional[Categories] = Relationship(back_populates="products")
    images: list["ProductImages"] = Relationship(back_populates="product")
    feedbacks: list["ProductFeedback"] = Relationship(back_populates="product")


class ProductImages(BaseModel, table=True):
    title: TITLE_CONSTRAINT
    slug: str = Field(unique=True, index=True)
    image_path: str
    sort_order: int = Field(default=0)
    product_id: int | None = Field(default=None, foreign_key="products.id")
    product: Optional[Products] = Relationship(back_populates="images")


class ProductFeedback(BaseModel, table=True):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=1, max_length=1000)
    product_id: int | None = Field(default=None, foreign_key="products.id")
    user_id: int | None = Field(default=None, foreign_key="users.id")
    product: Optional[Products] = Relationship(back_populates="feedbacks")


class Banners(BaseModel, table=True):
    title: TITLE_CONSTRAINT
    slug: str = Field(unique=True, index=True)
    screen: str
    image_path: str
    sort_order: int
