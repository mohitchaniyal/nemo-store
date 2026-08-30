"""Add product SKU and packaging dimensions for Velocity.

Revision ID: a7b8c9d0e1f2
Revises: f6a7b8c9d0e1
Create Date: 2026-08-30 11:30:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


revision: str = "a7b8c9d0e1f2"
down_revision: Union[str, Sequence[str], None] = "f6a7b8c9d0e1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("products") as batch_op:
        batch_op.add_column(
            sa.Column(
                "sku",
                sqlmodel.sql.sqltypes.AutoString(),
                nullable=False,
                server_default="",
            )
        )
        batch_op.add_column(
            sa.Column("length", sa.Float(), nullable=False, server_default="20")
        )
        batch_op.add_column(
            sa.Column("breadth", sa.Float(), nullable=False, server_default="15")
        )
        batch_op.add_column(
            sa.Column("height", sa.Float(), nullable=False, server_default="10")
        )
        batch_op.add_column(
            sa.Column("weight", sa.Float(), nullable=False, server_default="0.5")
        )

    conn = op.get_bind()
    rows = conn.execute(sa.text("SELECT id, slug FROM products")).fetchall()
    for row in rows:
        slug = (row.slug or "sku").strip("-")
        sku = f"{slug}{row.id}"
        conn.execute(
            sa.text("UPDATE products SET sku = :sku WHERE id = :id"),
            {"sku": sku, "id": row.id},
        )

    with op.batch_alter_table("products") as batch_op:
        batch_op.create_index("ix_products_sku", ["sku"], unique=True)


def downgrade() -> None:
    with op.batch_alter_table("products") as batch_op:
        batch_op.drop_index("ix_products_sku")
        batch_op.drop_column("weight")
        batch_op.drop_column("height")
        batch_op.drop_column("breadth")
        batch_op.drop_column("length")
        batch_op.drop_column("sku")
