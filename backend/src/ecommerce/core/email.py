from __future__ import annotations

import logging
from email.message import EmailMessage
from html import escape
from typing import TYPE_CHECKING

import aiosmtplib

from ecommerce.core.config import get_settings

if TYPE_CHECKING:
    from ecommerce.apps.commerce.schemas import OrderOut

logger = logging.getLogger(__name__)


def _format_order_address(order: "OrderOut") -> str:
    parts = [
        getattr(order, "shipping_name", "") or "",
        order.shipping_address or "",
        getattr(order, "shipping_city", "") or "",
        getattr(order, "shipping_state", "") or "",
        getattr(order, "shipping_pincode", "") or "",
        getattr(order, "shipping_country", "") or "",
    ]
    return ", ".join(p.strip() for p in parts if p and str(p).strip())


class AsyncEmail:
    """Async SMTP helper for admin notifications."""

    def __init__(self) -> None:
        settings = get_settings()
        self.host = settings.SMTP_HOST
        self.port = settings.SMTP_PORT
        self.username = settings.SMTP_USERNAME
        self.password = settings.SMTP_PASSWORD
        self.base_url = settings.APP_BASE_URL.rstrip("/")

    async def send(
        self,
        *,
        subject: str,
        html_body: str,
        to: str | None = None,
        text_body: str | None = None,
    ) -> None:
        recipient = to or self.username
        message = EmailMessage()
        message["From"] = self.username
        message["To"] = recipient
        message["Subject"] = subject
        message.set_content(text_body or "Please view this email in an HTML-capable client.")
        message.add_alternative(html_body, subtype="html")

        await aiosmtplib.send(
            message,
            hostname=self.host,
            port=self.port,
            username=self.username,
            password=self.password,
            start_tls=True,
        )

    def _order_url(self, order_id: int) -> str:
        return f"{self.base_url}/admin/orders#order-{order_id}"

    def _build_order_html(self, order: OrderOut) -> str:
        order_url = self._order_url(order.id)
        items_rows = "".join(
            (
                "<tr>"
                f"<td style='padding:8px 12px;border-bottom:1px solid #eee;'>"
                f"{escape(item.product_title)}</td>"
                f"<td style='padding:8px 12px;border-bottom:1px solid #eee;text-align:center;'>"
                f"{item.quantity}</td>"
                f"<td style='padding:8px 12px;border-bottom:1px solid #eee;text-align:right;'>"
                f"₹{item.unit_price}</td>"
                f"<td style='padding:8px 12px;border-bottom:1px solid #eee;text-align:right;'>"
                f"₹{item.unit_price * item.quantity}</td>"
                "</tr>"
            )
            for item in order.items
        )
        notes = escape(order.notes) if order.notes else "—"
        customer = escape(order.username) if order.username else f"User #{order.user_id}"
        created = (
            order.created_at.strftime("%d %b %Y, %I:%M %p")
            if order.created_at
            else "—"
        )

        return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>New order #{order.id}</title></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f5f5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#111;color:#fff;padding:20px 24px;">
              <h1 style="margin:0;font-size:20px;">New order placed</h1>
              <p style="margin:6px 0 0;opacity:0.85;font-size:14px;">Order #{order.id}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;line-height:1.5;">
                <tr>
                  <td style="padding:4px 0;color:#666;width:140px;">Status</td>
                  <td style="padding:4px 0;"><strong>{escape(str(order.status))}</strong></td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#666;">Customer</td>
                  <td style="padding:4px 0;">{customer}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#666;">Phone</td>
                  <td style="padding:4px 0;">{escape(order.phone)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#666;">Placed at</td>
                  <td style="padding:4px 0;">{escape(created)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#666;vertical-align:top;">Ship to</td>
                  <td style="padding:4px 0;">{escape(_format_order_address(order))}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#666;vertical-align:top;">Notes</td>
                  <td style="padding:4px 0;">{notes}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#666;">Total</td>
                  <td style="padding:4px 0;"><strong>₹{order.total_amount}</strong></td>
                </tr>
              </table>

              <h2 style="margin:24px 0 12px;font-size:16px;">Items</h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-collapse:collapse;">
                <thead>
                  <tr style="background:#fafafa;">
                    <th align="left" style="padding:8px 12px;border-bottom:2px solid #eee;">Product</th>
                    <th style="padding:8px 12px;border-bottom:2px solid #eee;">Qty</th>
                    <th align="right" style="padding:8px 12px;border-bottom:2px solid #eee;">Price</th>
                    <th align="right" style="padding:8px 12px;border-bottom:2px solid #eee;">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {items_rows}
                </tbody>
              </table>

              <p style="margin:28px 0 0;text-align:center;">
                <a href="{escape(order_url)}"
                   style="display:inline-block;background:#111;color:#fff;text-decoration:none;
                          padding:12px 22px;border-radius:6px;font-size:14px;font-weight:bold;">
                  Open order in admin
                </a>
              </p>
              <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#888;">
                Or visit: <a href="{escape(order_url)}" style="color:#555;">{escape(order_url)}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

    async def notify_admin_new_order(self, order: OrderOut) -> None:
        subject = f"New order #{order.id} · ₹{order.total_amount}"
        text = (
            f"New order #{order.id}\n"
            f"Status: {order.status}\n"
            f"Total: ₹{order.total_amount}\n"
            f"Phone: {order.phone}\n"
            f"Address: {_format_order_address(order)}\n"
            f"Open: {self._order_url(order.id)}\n"
        )
        try:
            await self.send(
                subject=subject,
                html_body=self._build_order_html(order),
                text_body=text,
            )
            logger.info("Admin order email sent for order #%s", order.id)
        except Exception:
            logger.exception(
                "Failed to send admin order email for order #%s", order.id
            )


def get_email_client() -> AsyncEmail:
    return AsyncEmail()
