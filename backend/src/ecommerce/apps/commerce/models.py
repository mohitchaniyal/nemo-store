from decimal import Decimal
from typing import Optional

from sqlmodel import Field, Relationship

from ecommerce.common.base_model import BaseModel
from ecommerce.common.enums import OrderStatus


class CartItem(BaseModel, table=True):
    __tablename__ = "cart_items"

    user_id: int = Field(foreign_key="users.id", index=True)
    product_id: int = Field(foreign_key="products.id", index=True)
    quantity: int = Field(default=1, ge=1)


class WishlistItem(BaseModel, table=True):
    __tablename__ = "wishlist_items"

    user_id: int = Field(foreign_key="users.id", index=True)
    product_id: int = Field(foreign_key="products.id", index=True)


class Order(BaseModel, table=True):
    __tablename__ = "orders"

    user_id: int = Field(foreign_key="users.id", index=True)
    status: OrderStatus = Field(default=OrderStatus.PLACED)
    total_amount: Decimal = Field(default=0)
    shipping_address: str = Field(default="")
    shipping_name: str = Field(default="")
    shipping_city: str = Field(default="")
    shipping_state: str = Field(default="")
    shipping_pincode: str = Field(default="")
    shipping_country: str = Field(default="India")
    phone: str = Field(default="")
    notes: str = Field(default="")
    payment_proof_path: str = Field(default="")
    # Velocity Shipping
    velocity_order_id: str = Field(default="")
    velocity_shipment_id: str = Field(default="")
    awb_code: str = Field(default="")
    courier_name: str = Field(default="")
    label_url: str = Field(default="")
    track_url: str = Field(default="")
    items: list["OrderItem"] = Relationship(back_populates="order")


class OrderItem(BaseModel, table=True):
    __tablename__ = "order_items"

    order_id: int | None = Field(default=None, foreign_key="orders.id")
    product_id: int = Field(foreign_key="products.id")
    product_title: str
    unit_price: Decimal
    quantity: int = Field(ge=1)
    order: Optional[Order] = Relationship(back_populates="items")


class PaymentSettings(BaseModel, table=True):
    """Singleton store payment config (barcode/QR for manual payments)."""

    __tablename__ = "payment_settings"

    barcode_image_path: str = Field(default="")
    upi_id: str = Field(default="")
    instructions: str = Field(
        default=(
            "Scan the QR / barcode and pay the exact order amount. "
            "Then upload a screenshot of the payment to complete your order."
        )
    )


class SiteSettings(BaseModel, table=True):
    """Singleton storefront settings (header announcement, etc.)."""

    __tablename__ = "site_settings"

    announcement_text: str = Field(
        default="Inauguration Sale – 40% Off on All Products"
    )
    announcement_enabled: bool = Field(default=True)

