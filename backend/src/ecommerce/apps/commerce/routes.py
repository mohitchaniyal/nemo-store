from fastapi import APIRouter, BackgroundTasks, Depends, status, HTTPException

from ecommerce.common.enums import Role
from ecommerce.core.dependencies import AsyncSessionDep, GetCurrentUserDep
from ecommerce.core.email import get_email_client

from .schemas import (
    CartItemIn,
    CartItemOut,
    CartItemUpdate,
    CartSyncIn,
    WishlistItemIn,
    WishlistItemOut,
    OrderCreate,
    OrderOut,
    OrderStatusUpdate,
    PaymentSettingsOut,
    PaymentSettingsUpdate,
    SiteSettingsOut,
    SiteSettingsUpdate,
)
from .services import (
    CartService,
    WishlistService,
    OrderService,
    PaymentSettingsService,
    SiteSettingsService,
)

commerce_router = APIRouter(tags=["Commerce"])


def require_admin(current_user: GetCurrentUserDep):
    if current_user.role != Role.Admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to perform this action.",
        )
    return current_user


# --- Cart (requires login for DB persistence) ---

@commerce_router.get("/cart/", response_model=list[CartItemOut])
async def get_cart(session: AsyncSessionDep, user: GetCurrentUserDep):
    return await CartService.list_cart(session, user.id)


@commerce_router.post(
    "/cart/", response_model=CartItemOut, status_code=status.HTTP_201_CREATED
)
async def add_to_cart(
    data: CartItemIn, session: AsyncSessionDep, user: GetCurrentUserDep
):
    return await CartService.add_item(session, user.id, data)


@commerce_router.post("/cart/sync", response_model=list[CartItemOut])
async def sync_cart(
    data: CartSyncIn, session: AsyncSessionDep, user: GetCurrentUserDep
):
    """Merge guest localStorage cart into the user's DB cart after login."""
    return await CartService.sync_cart(session, user.id, data)


@commerce_router.patch("/cart/{item_id}", response_model=CartItemOut)
async def update_cart_item(
    item_id: int,
    data: CartItemUpdate,
    session: AsyncSessionDep,
    user: GetCurrentUserDep,
):
    return await CartService.update_quantity(session, user.id, item_id, data.quantity)


@commerce_router.delete("/cart/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_cart_item(
    item_id: int, session: AsyncSessionDep, user: GetCurrentUserDep
):
    await CartService.remove_item(session, user.id, item_id)


@commerce_router.delete("/cart/", status_code=status.HTTP_204_NO_CONTENT)
async def clear_cart(session: AsyncSessionDep, user: GetCurrentUserDep):
    await CartService.clear_cart(session, user.id)


# --- Wishlist (login required) ---

@commerce_router.get("/wishlist/", response_model=list[WishlistItemOut])
async def get_wishlist(session: AsyncSessionDep, user: GetCurrentUserDep):
    return await WishlistService.list_wishlist(session, user.id)


@commerce_router.post(
    "/wishlist/", response_model=WishlistItemOut, status_code=status.HTTP_201_CREATED
)
async def add_to_wishlist(
    data: WishlistItemIn, session: AsyncSessionDep, user: GetCurrentUserDep
):
    return await WishlistService.add_item(session, user.id, data.product_id)


@commerce_router.post("/wishlist/toggle")
async def toggle_wishlist(
    data: WishlistItemIn, session: AsyncSessionDep, user: GetCurrentUserDep
):
    return await WishlistService.toggle(session, user.id, data.product_id)


@commerce_router.delete(
    "/wishlist/{product_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def remove_from_wishlist(
    product_id: int, session: AsyncSessionDep, user: GetCurrentUserDep
):
    await WishlistService.remove_item(session, user.id, product_id)


# --- Orders (login required) ---

@commerce_router.post(
    "/orders/", response_model=OrderOut, status_code=status.HTTP_201_CREATED
)
async def place_order(
    data: OrderCreate,
    session: AsyncSessionDep,
    user: GetCurrentUserDep,
    background_tasks: BackgroundTasks,
):
    order = await OrderService.create_order(session, user.id, data)
    background_tasks.add_task(get_email_client().notify_admin_new_order, order)
    return order


@commerce_router.get("/orders/", response_model=list[OrderOut])
async def list_my_orders(session: AsyncSessionDep, user: GetCurrentUserDep):
    return await OrderService.list_orders(session, user.id)


@commerce_router.get(
    "/admin/orders/",
    response_model=list[OrderOut],
    dependencies=[Depends(require_admin)],
)
async def list_all_orders(session: AsyncSessionDep):
    return await OrderService.list_all_orders(session)


@commerce_router.get("/orders/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: int, session: AsyncSessionDep, user: GetCurrentUserDep
):
    return await OrderService.get_order(
        session, user.id, order_id, is_admin=user.role == Role.Admin
    )


@commerce_router.post("/orders/{order_id}/cancel", response_model=OrderOut)
async def cancel_order(
    order_id: int, session: AsyncSessionDep, user: GetCurrentUserDep
):
    return await OrderService.cancel_order(session, user.id, order_id)


@commerce_router.patch(
    "/orders/{order_id}/status",
    response_model=OrderOut,
    dependencies=[Depends(require_admin)],
)
async def update_order_status(
    order_id: int, data: OrderStatusUpdate, session: AsyncSessionDep
):
    return await OrderService.update_status(session, order_id, data)


# --- Payment settings (manual barcode / QR) ---

@commerce_router.get("/payment-settings/", response_model=PaymentSettingsOut)
async def get_payment_settings(session: AsyncSessionDep, user: GetCurrentUserDep):
    return await PaymentSettingsService.get(session)


@commerce_router.put(
    "/admin/payment-settings/",
    response_model=PaymentSettingsOut,
    dependencies=[Depends(require_admin)],
)
async def update_payment_settings(
    data: PaymentSettingsUpdate, session: AsyncSessionDep
):
    return await PaymentSettingsService.update(session, data)


# --- Site settings (header announcement) ---

@commerce_router.get("/site-settings/", response_model=SiteSettingsOut)
async def get_site_settings(session: AsyncSessionDep):
    return await SiteSettingsService.get(session)


@commerce_router.put(
    "/admin/site-settings/",
    response_model=SiteSettingsOut,
    dependencies=[Depends(require_admin)],
)
async def update_site_settings(
    data: SiteSettingsUpdate, session: AsyncSessionDep
):
    return await SiteSettingsService.update(session, data)
