from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, Field

from ecommerce.common.enums import OrderStatus


Price = Annotated[Decimal, Field(max_digits=10, decimal_places=2)]


class CartItemIn(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1)


class CartSyncIn(BaseModel):
    """Merge guest (localStorage) cart into the user's DB cart on login."""
    items: list[CartItemIn] = []


class CartItemOut(BaseModel):
    id: int
    product_id: int
    quantity: int
    title: str
    discounted_price: Price
    actual_price: Price | None = None
    primary_image: str | None = None
    slug: str | None = None


class WishlistItemIn(BaseModel):
    product_id: int


class WishlistItemOut(BaseModel):
    id: int
    product_id: int
    title: str
    discounted_price: Price
    actual_price: Price | None = None
    primary_image: str | None = None
    slug: str | None = None


class OrderCreate(BaseModel):
    shipping_name: str = Field(min_length=2, max_length=100)
    shipping_address: str = Field(min_length=5, max_length=500)
    shipping_city: str = Field(min_length=2, max_length=100)
    shipping_state: str = Field(min_length=2, max_length=100)
    shipping_pincode: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")
    shipping_country: str = Field(default="India", max_length=60)
    phone: str = Field(min_length=8, max_length=20)
    notes: str = Field(default="", max_length=500)
    payment_proof_path: str = Field(min_length=1, max_length=500)
    # Optional: place order from guest cart payload when syncing at checkout
    items: list[CartItemIn] | None = None


class OrderItemOut(BaseModel):
    id: int
    product_id: int
    product_title: str
    unit_price: Price
    quantity: int


class OrderOut(BaseModel):
    id: int
    status: OrderStatus
    total_amount: Price
    shipping_address: str
    shipping_name: str = ""
    shipping_city: str = ""
    shipping_state: str = ""
    shipping_pincode: str = ""
    shipping_country: str = "India"
    phone: str
    notes: str
    payment_proof_path: str = ""
    velocity_order_id: str = ""
    velocity_shipment_id: str = ""
    awb_code: str = ""
    courier_name: str = ""
    label_url: str = ""
    track_url: str = ""
    created_at: datetime
    items: list[OrderItemOut] = []
    user_id: int | None = None
    username: str | None = None


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class ServiceabilityIn(BaseModel):
    pincode: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")
    payment_mode: str = Field(default="prepaid")


class PaymentSettingsOut(BaseModel):
    id: int
    barcode_image_path: str
    upi_id: str
    instructions: str


class PaymentSettingsUpdate(BaseModel):
    barcode_image_path: str = Field(min_length=1, max_length=500)
    upi_id: str = Field(default="", max_length=100)
    instructions: str = Field(default="", max_length=1000)


class SiteSettingsOut(BaseModel):
    id: int
    announcement_text: str
    announcement_enabled: bool


class SiteSettingsUpdate(BaseModel):
    announcement_text: str = Field(default="", max_length=200)
    announcement_enabled: bool = True

