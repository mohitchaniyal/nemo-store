from decimal import Decimal
from typing import Annotated

from pydantic import StringConstraints
from sqlmodel import Field, ForeignKey, Relationship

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
    # subcategories: list[SubCategories] = Relationship(back_populates="category")
    products: list[Products] = Relationship(back_populates="category")


# class SubCategories(BaseModel, table=True):
#     title: TITLE_CONSTRAINT
#     slug: str = Field(unique=True, index=True)
#     sort_order: int
#     image_path: str
#     category_id: int | None = Field(default=None, foreign_key="categories.id")
#     category: Categories | None = Relationship(back_populates="subcategories")
#     products: list[Products] = Relationship(back_populates="subcategories")


class Products(BaseModel, table=True):
    title: TITLE_CONSTRAINT
    description: str
    slug: str = Field(unique=True, index=True)
    sort_order: int
    actual_price: Decimal
    discounted_price: Decimal
    quantity: int
    is_featured: bool
    category_id: int | None = Field(default=None, foreign_key="categories.id")
    category: Categories | None = Relationship(back_populates="products")

    # sub_category_id: int | None = Field(
    #     default=None, foreign_key="subcategories.id"
    # )
    # subcategory: SubCategories | None = Relationship(back_populates="products")


class ProductImages(BaseModel, table=True):
    title: TITLE_CONSTRAINT
    slug: str = Field(unique=True, index=True)

class Banners(BaseModel,table=True):
    title: TITLE_CONSTRAINT
    slug: str = Field(unique=True,index=True)
    screen: str
    image_path: str
    sort_order: int
    