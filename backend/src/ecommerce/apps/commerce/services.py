from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import selectinload
from sqlmodel import col, select
from sqlmodel.ext.asyncio.session import AsyncSession

from ecommerce.apps.catalog.models import ProductImages, Products
from ecommerce.apps.account.models import Users
from ecommerce.apps.commerce.models import CartItem, Order, OrderItem, PaymentSettings, SiteSettings, WishlistItem
from ecommerce.apps.commerce.schemas import (
    CartItemIn,
    CartItemOut,
    CartSyncIn,
    OrderCreate,
    OrderItemOut,
    OrderOut,
    OrderStatusUpdate,
    PaymentSettingsOut,
    PaymentSettingsUpdate,
    SiteSettingsOut,
    SiteSettingsUpdate,
    WishlistItemOut,
)
from ecommerce.common.enums import OrderStatus


def _sorted_images(images: list[ProductImages]) -> list[ProductImages]:
    return sorted(
        [img for img in images if img.is_active and not img.is_deleted],
        key=lambda i: i.sort_order,
    )


def _primary_image(product: Products) -> str | None:
    images = _sorted_images(product.images or [])
    return images[0].image_path if images else None


async def _get_active_product(session: AsyncSession, product_id: int) -> Products:
    statement = (
        select(Products)
        .where(
            Products.id == product_id,
            Products.is_active == True,
            Products.is_deleted == False,
        )
        .options(selectinload(Products.images))
    )
    product = (await session.exec(statement)).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
        )
    return product


def _cart_item_out(item: CartItem, product: Products) -> CartItemOut:
    return CartItemOut(
        id=item.id,
        product_id=product.id,
        quantity=item.quantity,
        title=product.title,
        discounted_price=product.discounted_price,
        actual_price=product.actual_price,
        primary_image=_primary_image(product),
        slug=product.slug,
    )


def _wishlist_item_out(item: WishlistItem, product: Products) -> WishlistItemOut:
    return WishlistItemOut(
        id=item.id,
        product_id=product.id,
        title=product.title,
        discounted_price=product.discounted_price,
        actual_price=product.actual_price,
        primary_image=_primary_image(product),
        slug=product.slug,
    )


def _order_out(order: Order, username: str | None = None) -> OrderOut:
    return OrderOut(
        id=order.id,
        status=order.status,
        total_amount=order.total_amount,
        shipping_address=order.shipping_address,
        phone=order.phone,
        notes=order.notes,
        payment_proof_path=order.payment_proof_path or "",
        created_at=order.created_at,
        user_id=order.user_id,
        username=username,
        items=[
            OrderItemOut(
                id=oi.id,
                product_id=oi.product_id,
                product_title=oi.product_title,
                unit_price=oi.unit_price,
                quantity=oi.quantity,
            )
            for oi in (order.items or [])
            if not oi.is_deleted
        ],
    )


class CartService:
    @staticmethod
    async def list_cart(session: AsyncSession, user_id: int) -> list[CartItemOut]:
        statement = select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.is_deleted == False,
            CartItem.is_active == True,
        )
        items = (await session.exec(statement)).all()
        result = []
        for item in items:
            product = await _get_active_product(session, item.product_id)
            result.append(_cart_item_out(item, product))
        return result

    @staticmethod
    async def add_item(
        session: AsyncSession, user_id: int, data: CartItemIn
    ) -> CartItemOut:
        product = await _get_active_product(session, data.product_id)
        if product.quantity < data.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Not enough stock available",
            )

        existing = (
            await session.exec(
                select(CartItem).where(
                    CartItem.user_id == user_id,
                    CartItem.product_id == data.product_id,
                    CartItem.is_deleted == False,
                )
            )
        ).first()

        if existing:
            existing.quantity += data.quantity
            existing.is_active = True
            session.add(existing)
            await session.commit()
            await session.refresh(existing)
            return _cart_item_out(existing, product)

        item = CartItem(
            user_id=user_id,
            product_id=data.product_id,
            quantity=data.quantity,
        )
        session.add(item)
        await session.commit()
        await session.refresh(item)
        return _cart_item_out(item, product)

    @staticmethod
    async def update_quantity(
        session: AsyncSession, user_id: int, item_id: int, quantity: int
    ) -> CartItemOut:
        item = await session.get(CartItem, item_id)
        if not item or item.is_deleted or item.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found"
            )
        product = await _get_active_product(session, item.product_id)
        if product.quantity < quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Not enough stock available",
            )
        item.quantity = quantity
        session.add(item)
        await session.commit()
        await session.refresh(item)
        return _cart_item_out(item, product)

    @staticmethod
    async def remove_item(session: AsyncSession, user_id: int, item_id: int) -> dict:
        item = await session.get(CartItem, item_id)
        if not item or item.is_deleted or item.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found"
            )
        item.is_deleted = True
        item.is_active = False
        session.add(item)
        await session.commit()
        return {"detail": "Removed from cart"}

    @staticmethod
    async def clear_cart(session: AsyncSession, user_id: int) -> None:
        statement = select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.is_deleted == False,
        )
        items = (await session.exec(statement)).all()
        for item in items:
            item.is_deleted = True
            item.is_active = False
            session.add(item)
        await session.commit()

    @staticmethod
    async def sync_cart(
        session: AsyncSession, user_id: int, data: CartSyncIn
    ) -> list[CartItemOut]:
        for guest_item in data.items:
            try:
                await CartService.add_item(session, user_id, guest_item)
            except HTTPException:
                continue
        return await CartService.list_cart(session, user_id)


class WishlistService:
    @staticmethod
    async def list_wishlist(
        session: AsyncSession, user_id: int
    ) -> list[WishlistItemOut]:
        statement = select(WishlistItem).where(
            WishlistItem.user_id == user_id,
            WishlistItem.is_deleted == False,
            WishlistItem.is_active == True,
        )
        items = (await session.exec(statement)).all()
        result = []
        for item in items:
            try:
                product = await _get_active_product(session, item.product_id)
                result.append(_wishlist_item_out(item, product))
            except HTTPException:
                continue
        return result

    @staticmethod
    async def add_item(
        session: AsyncSession, user_id: int, product_id: int
    ) -> WishlistItemOut:
        product = await _get_active_product(session, product_id)
        existing = (
            await session.exec(
                select(WishlistItem).where(
                    WishlistItem.user_id == user_id,
                    WishlistItem.product_id == product_id,
                    WishlistItem.is_deleted == False,
                )
            )
        ).first()
        if existing:
            return _wishlist_item_out(existing, product)

        item = WishlistItem(user_id=user_id, product_id=product_id)
        session.add(item)
        await session.commit()
        await session.refresh(item)
        return _wishlist_item_out(item, product)

    @staticmethod
    async def remove_item(
        session: AsyncSession, user_id: int, product_id: int
    ) -> dict:
        item = (
            await session.exec(
                select(WishlistItem).where(
                    WishlistItem.user_id == user_id,
                    WishlistItem.product_id == product_id,
                    WishlistItem.is_deleted == False,
                )
            )
        ).first()
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Wishlist item not found",
            )
        item.is_deleted = True
        item.is_active = False
        session.add(item)
        await session.commit()
        return {"detail": "Removed from wishlist"}

    @staticmethod
    async def toggle(
        session: AsyncSession, user_id: int, product_id: int
    ) -> dict:
        existing = (
            await session.exec(
                select(WishlistItem).where(
                    WishlistItem.user_id == user_id,
                    WishlistItem.product_id == product_id,
                    WishlistItem.is_deleted == False,
                )
            )
        ).first()
        if existing:
            await WishlistService.remove_item(session, user_id, product_id)
            return {"wishlisted": False}
        await WishlistService.add_item(session, user_id, product_id)
        return {"wishlisted": True}


class OrderService:
    @staticmethod
    async def create_order(
        session: AsyncSession, user_id: int, data: OrderCreate
    ) -> OrderOut:
        # Prefer DB cart; optionally accept guest items at checkout after login
        cart_rows = (
            await session.exec(
                select(CartItem).where(
                    CartItem.user_id == user_id,
                    CartItem.is_deleted == False,
                    CartItem.is_active == True,
                )
            )
        ).all()

        line_inputs: list[tuple[int, int]] = [
            (row.product_id, row.quantity) for row in cart_rows
        ]

        if not line_inputs and data.items:
            for guest in data.items:
                line_inputs.append((guest.product_id, guest.quantity))

        if not line_inputs:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cart is empty",
            )

        proof = (data.payment_proof_path or "").strip()
        if not proof:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Payment screenshot is required",
            )

        order_items: list[OrderItem] = []
        total = Decimal("0")

        for product_id, qty in line_inputs:
            product = await _get_active_product(session, product_id)
            if product.quantity < qty:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Not enough stock for {product.title}",
                )
            line_total = product.discounted_price * qty
            total += line_total
            order_items.append(
                OrderItem(
                    product_id=product.id,
                    product_title=product.title,
                    unit_price=product.discounted_price,
                    quantity=qty,
                )
            )
            product.quantity -= qty
            session.add(product)

        order = Order(
            user_id=user_id,
            status=OrderStatus.PLACED,
            total_amount=total,
            shipping_address=data.shipping_address,
            phone=data.phone,
            notes=data.notes or "",
            payment_proof_path=proof,
        )
        session.add(order)
        await session.commit()
        await session.refresh(order)

        for oi in order_items:
            oi.order_id = order.id
            session.add(oi)

        await CartService.clear_cart(session, user_id)
        await session.commit()

        loaded = await OrderService.get_order(session, user_id, order.id)
        return loaded

    @staticmethod
    async def list_orders(session: AsyncSession, user_id: int) -> list[OrderOut]:
        statement = (
            select(Order)
            .where(
                Order.user_id == user_id,
                Order.is_deleted == False,
            )
            .options(selectinload(Order.items))
            .order_by(col(Order.created_at).desc())
        )
        orders = (await session.exec(statement)).all()
        return [_order_out(o) for o in orders]

    @staticmethod
    async def list_all_orders(session: AsyncSession) -> list[OrderOut]:
        statement = (
            select(Order)
            .where(Order.is_deleted == False)
            .options(selectinload(Order.items))
            .order_by(col(Order.created_at).desc())
        )
        orders = (await session.exec(statement)).all()
        result = []
        for order in orders:
            user = await session.get(Users, order.user_id)
            result.append(
                _order_out(order, username=user.username if user else None)
            )
        return result

    @staticmethod
    async def get_order(
        session: AsyncSession, user_id: int, order_id: int, is_admin: bool = False
    ) -> OrderOut:
        order = (
            await session.exec(
                select(Order)
                .where(Order.id == order_id, Order.is_deleted == False)
                .options(selectinload(Order.items))
            )
        ).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
            )
        if not is_admin and order.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
            )
        user = await session.get(Users, order.user_id)
        return _order_out(order, username=user.username if user else None)

    @staticmethod
    async def update_status(
        session: AsyncSession, order_id: int, data: OrderStatusUpdate
    ) -> OrderOut:
        order = (
            await session.exec(
                select(Order)
                .where(Order.id == order_id, Order.is_deleted == False)
                .options(selectinload(Order.items))
            )
        ).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
            )
        order.status = data.status
        session.add(order)
        await session.commit()
        order = (
            await session.exec(
                select(Order)
                .where(Order.id == order_id)
                .options(selectinload(Order.items))
            )
        ).first()
        user = await session.get(Users, order.user_id)
        return _order_out(order, username=user.username if user else None)

    @staticmethod
    async def cancel_order(
        session: AsyncSession, user_id: int, order_id: int
    ) -> OrderOut:
        order = (
            await session.exec(
                select(Order)
                .where(
                    Order.id == order_id,
                    Order.user_id == user_id,
                    Order.is_deleted == False,
                )
                .options(selectinload(Order.items))
            )
        ).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
            )
        if order.status not in (OrderStatus.PLACED, OrderStatus.CONFIRMED):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order can no longer be canceled",
            )
        order.status = OrderStatus.CANCELED
        session.add(order)
        await session.commit()
        return await OrderService.get_order(session, user_id, order_id)


DEFAULT_PAYMENT_INSTRUCTIONS = (
    "Scan the QR / barcode and pay the exact order amount. "
    "Then upload a screenshot of the payment to complete your order."
)

DEFAULT_ANNOUNCEMENT_TEXT = "Inauguration Sale – 40% Off on All Products"


class PaymentSettingsService:
    @staticmethod
    async def get_or_create(session: AsyncSession) -> PaymentSettings:
        settings = (
            await session.exec(
                select(PaymentSettings).where(PaymentSettings.is_deleted == False)
            )
        ).first()
        if settings:
            return settings

        settings = PaymentSettings(
            barcode_image_path="",
            upi_id="",
            instructions=DEFAULT_PAYMENT_INSTRUCTIONS,
        )
        session.add(settings)
        await session.commit()
        await session.refresh(settings)
        return settings

    @staticmethod
    def _to_out(settings: PaymentSettings) -> PaymentSettingsOut:
        return PaymentSettingsOut(
            id=settings.id,
            barcode_image_path=settings.barcode_image_path or "",
            upi_id=settings.upi_id or "",
            instructions=settings.instructions or "",
        )

    @staticmethod
    async def get(session: AsyncSession) -> PaymentSettingsOut:
        settings = await PaymentSettingsService.get_or_create(session)
        return PaymentSettingsService._to_out(settings)

    @staticmethod
    async def update(
        session: AsyncSession, data: PaymentSettingsUpdate
    ) -> PaymentSettingsOut:
        settings = await PaymentSettingsService.get_or_create(session)
        barcode = (data.barcode_image_path or "").strip()
        if not barcode:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Barcode / QR image is required",
            )
        settings.barcode_image_path = barcode
        settings.upi_id = (data.upi_id or "").strip()
        settings.instructions = (
            (data.instructions or "").strip() or DEFAULT_PAYMENT_INSTRUCTIONS
        )
        session.add(settings)
        await session.commit()
        await session.refresh(settings)
        return PaymentSettingsService._to_out(settings)


class SiteSettingsService:
    @staticmethod
    async def get_or_create(session: AsyncSession) -> SiteSettings:
        settings = (
            await session.exec(
                select(SiteSettings).where(SiteSettings.is_deleted == False)
            )
        ).first()
        if settings:
            return settings

        settings = SiteSettings(
            announcement_text=DEFAULT_ANNOUNCEMENT_TEXT,
            announcement_enabled=True,
        )
        session.add(settings)
        await session.commit()
        await session.refresh(settings)
        return settings

    @staticmethod
    def _to_out(settings: SiteSettings) -> SiteSettingsOut:
        return SiteSettingsOut(
            id=settings.id,
            announcement_text=settings.announcement_text or "",
            announcement_enabled=bool(settings.announcement_enabled),
        )

    @staticmethod
    async def get(session: AsyncSession) -> SiteSettingsOut:
        settings = await SiteSettingsService.get_or_create(session)
        return SiteSettingsService._to_out(settings)

    @staticmethod
    async def update(
        session: AsyncSession, data: SiteSettingsUpdate
    ) -> SiteSettingsOut:
        settings = await SiteSettingsService.get_or_create(session)
        text = (data.announcement_text or "").strip()
        settings.announcement_text = text or DEFAULT_ANNOUNCEMENT_TEXT
        settings.announcement_enabled = bool(data.announcement_enabled)
        session.add(settings)
        await session.commit()
        await session.refresh(settings)
        return SiteSettingsService._to_out(settings)
