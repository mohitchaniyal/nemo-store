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
from ecommerce.core.velocity import VelocityError, get_velocity_client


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
        shipping_name=getattr(order, "shipping_name", "") or "",
        shipping_city=getattr(order, "shipping_city", "") or "",
        shipping_state=getattr(order, "shipping_state", "") or "",
        shipping_pincode=getattr(order, "shipping_pincode", "") or "",
        shipping_country=getattr(order, "shipping_country", "") or "India",
        phone=order.phone,
        notes=order.notes,
        payment_proof_path=order.payment_proof_path or "",
        velocity_order_id=getattr(order, "velocity_order_id", "") or "",
        velocity_shipment_id=getattr(order, "velocity_shipment_id", "") or "",
        awb_code=getattr(order, "awb_code", "") or "",
        courier_name=getattr(order, "courier_name", "") or "",
        label_url=getattr(order, "label_url", "") or "",
        track_url=getattr(order, "track_url", "") or "",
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
            shipping_address=data.shipping_address.strip(),
            shipping_name=data.shipping_name.strip(),
            shipping_city=data.shipping_city.strip(),
            shipping_state=data.shipping_state.strip(),
            shipping_pincode=data.shipping_pincode.strip(),
            shipping_country=(data.shipping_country or "India").strip(),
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
        if order.awb_code:
            try:
                await get_velocity_client().cancel_shipments([order.awb_code])
            except VelocityError:
                # Still allow local cancel; admin can retry Velocity cancel
                pass
        order.status = OrderStatus.CANCELED
        session.add(order)
        await session.commit()
        return await OrderService.get_order(session, user_id, order_id)

    @staticmethod
    async def ship_order(
        session: AsyncSession, order_id: int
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
        if order.status == OrderStatus.CANCELED:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot ship a canceled order",
            )
        if order.awb_code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Shipment already created (AWB {order.awb_code})",
            )
        if not order.shipping_pincode or not order.shipping_city:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order is missing structured shipping address (city/pincode)",
            )

        user = await session.get(Users, order.user_id)
        name_parts = (order.shipping_name or "").strip().split(None, 1)
        first_name = name_parts[0] if name_parts else (user.firstname if user else "Customer")
        last_name = name_parts[1] if len(name_parts) > 1 else (user.lastname if user else "")

        phone = "".join(c for c in (order.phone or "") if c.isdigit())
        if phone.startswith("91") and len(phone) > 10:
            phone = phone[-10:]

        line_items = [oi for oi in (order.items or []) if not oi.is_deleted]
        product_ids = {oi.product_id for oi in line_items}
        products_by_id: dict[int, Products] = {}
        if product_ids:
            loaded = (
                await session.exec(
                    select(Products).where(col(Products.id).in_(product_ids))
                )
            ).all()
            products_by_id = {p.id: p for p in loaded}

        items = []
        pkg_weight = 0.0
        pkg_length = 0.0
        pkg_breadth = 0.0
        pkg_height = 0.0
        for oi in line_items:
            product = products_by_id.get(oi.product_id)
            sku = (product.sku if product and product.sku else "") or f"SKU-{oi.product_id}"
            items.append(
                {
                    "name": oi.product_title,
                    "sku": sku,
                    "units": oi.quantity,
                    "selling_price": float(oi.unit_price),
                }
            )
            if product:
                pkg_weight += float(product.weight or 0) * oi.quantity
                pkg_length = max(pkg_length, float(product.length or 0))
                pkg_breadth = max(pkg_breadth, float(product.breadth or 0))
                pkg_height = max(pkg_height, float(product.height or 0))

        if not items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order has no items to ship",
            )

        order_date = order.created_at.strftime("%Y-%m-%d %H:%M")
        client = get_velocity_client()
        try:
            result = await client.create_forward_shipment(
                order_id=f"NIMO-{order.id}",
                order_date=order_date,
                customer_name=first_name,
                customer_last_name=last_name,
                address=order.shipping_address,
                city=order.shipping_city,
                pincode=order.shipping_pincode,
                state=order.shipping_state,
                country=order.shipping_country or "India",
                phone=phone or order.phone,
                email=user.email if user else None,
                items=items,
                sub_total=float(order.total_amount),
                payment_method="PREPAID",
                cod_collectible=0,
                weight=pkg_weight or None,
                length=pkg_length or None,
                breadth=pkg_breadth or None,
                height=pkg_height or None,
            )
        except VelocityError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=exc.message,
            ) from exc

        order.velocity_order_id = result.velocity_order_id
        order.velocity_shipment_id = result.shipment_id
        order.awb_code = result.awb_code
        order.courier_name = result.courier_name
        order.label_url = result.label_url
        order.track_url = result.track_url
        if order.status in (OrderStatus.PLACED, OrderStatus.CONFIRMED):
            order.status = OrderStatus.DISPATCHED
        session.add(order)
        await session.commit()
        return await OrderService.get_order(
            session, order.user_id, order.id, is_admin=True
        )

    @staticmethod
    async def cancel_shipment(session: AsyncSession, order_id: int) -> OrderOut:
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
        if not order.awb_code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No shipment AWB on this order",
            )
        try:
            await get_velocity_client().cancel_shipments([order.awb_code])
        except VelocityError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=exc.message,
            ) from exc

        order.awb_code = ""
        order.velocity_order_id = ""
        order.velocity_shipment_id = ""
        order.courier_name = ""
        order.label_url = ""
        order.track_url = ""
        if order.status == OrderStatus.DISPATCHED:
            order.status = OrderStatus.CONFIRMED
        session.add(order)
        await session.commit()
        return await OrderService.get_order(
            session, order.user_id, order.id, is_admin=True
        )

    @staticmethod
    def _normalize_tracking(awb: str, data: dict) -> dict:
        """Flatten Velocity tracking payload for the storefront."""
        result = (data or {}).get("result") or {}
        entry = result.get(awb) or {}
        tracking_data = entry.get("tracking_data") or entry or {}
        activities_raw = tracking_data.get("shipment_track_activities") or []
        activities = []
        for item in activities_raw:
            if not isinstance(item, dict):
                continue
            activities.append(
                {
                    "date": str(item.get("date") or ""),
                    "activity": str(item.get("activity") or item.get("status") or ""),
                    "location": str(item.get("location") or ""),
                }
            )
        status = (
            tracking_data.get("shipment_status")
            or tracking_data.get("track_status")
            or ""
        )
        if isinstance(status, str):
            status = status.replace("_", " ").strip()
        track_url = str(tracking_data.get("track_url") or "")
        return {
            "status": status or "",
            "track_url": track_url,
            "activities": activities,
            "dry_run": bool((data or {}).get("dry_run")),
        }

    @staticmethod
    def _status_from_tracking(shipment_status: str) -> OrderStatus | None:
        key = (shipment_status or "").lower().replace("_", " ").strip()
        if not key:
            return None
        if "deliver" in key and "out" not in key:
            return OrderStatus.DELIVERED
        if "out for delivery" in key or key == "ofd":
            return OrderStatus.OUT_FOR_DELIVERY
        if "pick" in key or "transit" in key or "dispatch" in key or "shipped" in key:
            return OrderStatus.DISPATCHED
        return None

    @staticmethod
    async def track_order(
        session: AsyncSession, user_id: int, order_id: int, is_admin: bool = False
    ) -> dict:
        order = (
            await session.exec(
                select(Order).where(Order.id == order_id, Order.is_deleted == False)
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
        if not order.awb_code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Shipment not created yet",
            )
        try:
            data = await get_velocity_client().track_shipments([order.awb_code])
        except VelocityError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=exc.message,
            ) from exc

        normalized = OrderService._normalize_tracking(order.awb_code, data)
        if normalized.get("track_url") and not order.track_url:
            order.track_url = normalized["track_url"]
            session.add(order)

        mapped = OrderService._status_from_tracking(normalized.get("status") or "")
        if (
            mapped
            and order.status
            not in (OrderStatus.CANCELED, OrderStatus.DELIVERED)
            and mapped != order.status
        ):
            # Only advance status forward
            order_rank = {
                OrderStatus.PLACED: 0,
                OrderStatus.CONFIRMED: 1,
                OrderStatus.DISPATCHED: 2,
                OrderStatus.OUT_FOR_DELIVERY: 3,
                OrderStatus.DELIVERED: 4,
            }
            if order_rank.get(mapped, -1) > order_rank.get(order.status, -1):
                order.status = mapped
                session.add(order)

        await session.commit()
        await session.refresh(order)

        return {
            "order_id": order.id,
            "order_status": order.status,
            "awb_code": order.awb_code,
            "courier_name": order.courier_name,
            "track_url": order.track_url or normalized.get("track_url") or "",
            "shipment_status": normalized.get("status") or "",
            "activities": normalized.get("activities") or [],
            "dry_run": normalized.get("dry_run", False),
        }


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
