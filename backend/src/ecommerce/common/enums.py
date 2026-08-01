from enum import StrEnum


class Role(StrEnum):
    Customer = "customer"
    STAFF = "staff"
    Admin = "admin"


class OrderStatus(StrEnum):
    PLACED = "Placed"
    CONFIRMED = "Confirmed"
    DISPATCHED = "Dispatched"
    CANCELED = "Canceled"
    OUT_FOR_DELIVERY = "Out for delivery"
    DELIVERED = "Delivered"
