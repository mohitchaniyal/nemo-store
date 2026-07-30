from fastapi import APIRouter, Depends, Query, status, HTTPException

from ecommerce.core.dependencies import AsyncSessionDep, GetCurrentUserDep
from ecommerce.common.enums import Role

from .schemas import (
    CategoryCreate, CategoryUpdate, CategoryRead,
    ProductCreate, ProductUpdate, ProductRead
)
from .services import CategoryService, ProductService

catalog_router = APIRouter()

def require_admin(current_user: GetCurrentUserDep):
    if current_user.role != Role.Admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to perform this action."
        )
    return current_user

# --- Categories ---

@catalog_router.post("/categories/", response_model=CategoryRead, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
async def create_category(data: CategoryCreate, session: AsyncSessionDep):
    return await CategoryService.create_category(session, data)

@catalog_router.get("/categories/", response_model=list[CategoryRead])
async def get_categories(session: AsyncSessionDep):
    return await CategoryService.get_categories(session)

@catalog_router.get("/categories/{category_id}", response_model=CategoryRead)
async def get_category(category_id: int, session: AsyncSessionDep):
    return await CategoryService.get_category(session, category_id)

@catalog_router.patch("/categories/{category_id}", response_model=CategoryRead, dependencies=[Depends(require_admin)])
async def update_category(category_id: int, data: CategoryUpdate, session: AsyncSessionDep):
    return await CategoryService.update_category(session, category_id, data)

@catalog_router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
async def delete_category(category_id: int, session: AsyncSessionDep):
    await CategoryService.delete_category(session, category_id)


# --- Products ---

@catalog_router.post("/products/", response_model=ProductRead, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
async def create_product(data: ProductCreate, session: AsyncSessionDep):
    return await ProductService.create_product(session, data)

@catalog_router.get("/products/", response_model=list[ProductRead])
async def get_products(
    session: AsyncSessionDep,
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    return await ProductService.get_products(session, skip=skip, limit=limit)

@catalog_router.get("/products/{product_id}", response_model=ProductRead)
async def get_product(product_id: int, session: AsyncSessionDep):
    return await ProductService.get_product(session, product_id)

@catalog_router.patch("/products/{product_id}", response_model=ProductRead, dependencies=[Depends(require_admin)])
async def update_product(product_id: int, data: ProductUpdate, session: AsyncSessionDep):
    return await ProductService.update_product(session, product_id, data)

@catalog_router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
async def delete_product(product_id: int, session: AsyncSessionDep):
    await ProductService.delete_product(session, product_id)
