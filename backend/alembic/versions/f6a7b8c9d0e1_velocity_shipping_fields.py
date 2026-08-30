"""Add Velocity shipping fields and structured address on orders.

Revision ID: f6a7b8c9d0e1
Revises: e5f6a7b8c9d0
Create Date: 2026-08-23 14:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = "f6a7b8c9d0e1"
down_revision: Union[str, Sequence[str], None] = "e5f6a7b8c9d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "orders",
        sa.Column(
            "shipping_name",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "shipping_city",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "shipping_state",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "shipping_pincode",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "shipping_country",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="India",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "velocity_order_id",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "velocity_shipment_id",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "awb_code",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "courier_name",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "label_url",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )
    op.add_column(
        "orders",
        sa.Column(
            "track_url",
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=False,
            server_default="",
        ),
    )


def downgrade() -> None:
    op.drop_column("orders", "track_url")
    op.drop_column("orders", "label_url")
    op.drop_column("orders", "courier_name")
    op.drop_column("orders", "awb_code")
    op.drop_column("orders", "velocity_shipment_id")
    op.drop_column("orders", "velocity_order_id")
    op.drop_column("orders", "shipping_country")
    op.drop_column("orders", "shipping_pincode")
    op.drop_column("orders", "shipping_state")
    op.drop_column("orders", "shipping_city")
    op.drop_column("orders", "shipping_name")
