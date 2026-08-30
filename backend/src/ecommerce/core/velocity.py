"""Velocity Shipping API client (Shipfast / shazam.velocity.in).

Docs: https://www.velocity.in/shipping-faq/api/

There is no public sandbox. Use VELOCITY_MODE=dry_run to mock create/track/cancel
without placing real courier orders.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from typing import Any

import httpx

from ecommerce.core.config import get_settings

logger = logging.getLogger("ecommerce.velocity")

BASE_PATH = "/custom/api/v1"


class VelocityError(Exception):
    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


@dataclass
class ForwardShipmentResult:
    velocity_order_id: str
    shipment_id: str
    awb_code: str
    courier_name: str
    courier_company_id: str
    label_url: str
    track_url: str
    dry_run: bool = False
    raw: dict[str, Any] | None = None


class VelocityClient:
    def __init__(self) -> None:
        settings = get_settings()
        self.base_url = settings.VELOCITY_BASE_URL.rstrip("/")
        self.username = settings.VELOCITY_USERNAME
        self.password = settings.VELOCITY_PASSWORD
        self.warehouse_id = settings.VELOCITY_WAREHOUSE_ID
        self.pickup_location = settings.VELOCITY_PICKUP_LOCATION
        self.mode = (settings.VELOCITY_MODE or "dry_run").strip().lower()
        self.default_weight = settings.VELOCITY_DEFAULT_WEIGHT_KG
        self.default_length = settings.VELOCITY_DEFAULT_LENGTH_CM
        self.default_breadth = settings.VELOCITY_DEFAULT_BREADTH_CM
        self.default_height = settings.VELOCITY_DEFAULT_HEIGHT_CM
        self._token: str | None = None
        self._token_fetched_at: float = 0.0

    @property
    def is_dry_run(self) -> bool:
        return self.mode != "live"

    def _url(self, path: str) -> str:
        return f"{self.base_url}{BASE_PATH}{path}"

    async def get_auth_token(self, *, force: bool = False) -> str:
        if (
            not force
            and self._token
            and (time.monotonic() - self._token_fetched_at) < 3500
        ):
            return self._token

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                self._url("/auth-token"),
                json={"username": self.username, "password": self.password},
                headers={"Content-Type": "application/json"},
            )

        if response.status_code >= 400:
            raise VelocityError(
                f"Velocity auth failed ({response.status_code}): {response.text}",
                status_code=response.status_code,
            )

        data = response.json()
        token = (
            data.get("token")
            or data.get("access_token")
            or data.get("auth_token")
            or (data.get("payload") or {}).get("token")
            or (data.get("result") or {}).get("token")
            or data.get("data")
        )
        if isinstance(token, dict):
            token = (
                token.get("token")
                or token.get("access_token")
                or token.get("auth_token")
            )
        if not token or not isinstance(token, str):
            raise VelocityError(
                f"Velocity auth response missing token: {data}"
            )

        self._token = token.strip()
        self._token_fetched_at = time.monotonic()
        return self._token

    async def _request(
        self,
        method: str,
        path: str,
        *,
        json_body: dict[str, Any] | None = None,
        retry_auth: bool = True,
    ) -> dict[str, Any]:
        token = await self.get_auth_token()
        headers = {
            "Content-Type": "application/json",
            "Authorization": token,
        }
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.request(
                method,
                self._url(path),
                headers=headers,
                json=json_body,
            )

        if response.status_code == 401 and retry_auth:
            await self.get_auth_token(force=True)
            return await self._request(
                method, path, json_body=json_body, retry_auth=False
            )

        try:
            data = response.json()
        except Exception:
            data = {"raw": response.text}

        if response.status_code >= 400:
            message = (
                data.get("message")
                if isinstance(data, dict)
                else None
            ) or response.text
            raise VelocityError(
                f"Velocity API error ({response.status_code}): {message}",
                status_code=response.status_code,
            )

        if isinstance(data, dict) and str(data.get("status", "")).upper() == "ERROR":
            raise VelocityError(data.get("message") or "Velocity returned ERROR")

        return data if isinstance(data, dict) else {"result": data}

    def ensure_warehouse_configured(self) -> None:
        if self.is_dry_run:
            return
        if not self.warehouse_id or not self.pickup_location:
            raise VelocityError(
                "VELOCITY_WAREHOUSE_ID and VELOCITY_PICKUP_LOCATION must be set for live mode"
            )

    async def create_forward_shipment(
        self,
        *,
        order_id: str,
        order_date: str,
        customer_name: str,
        customer_last_name: str,
        address: str,
        city: str,
        pincode: str,
        state: str,
        country: str,
        phone: str,
        email: str | None,
        items: list[dict[str, Any]],
        sub_total: float,
        payment_method: str = "PREPAID",
        cod_collectible: float = 0,
        weight: float | None = None,
        length: float | None = None,
        breadth: float | None = None,
        height: float | None = None,
    ) -> ForwardShipmentResult:
        self.ensure_warehouse_configured()

        if self.is_dry_run:
            fake_awb = f"DRY{order_id.replace('-', '')[-10:].upper()}"
            logger.info(
                "Velocity dry_run: skipping real shipment for %s (fake AWB %s)",
                order_id,
                fake_awb,
            )
            return ForwardShipmentResult(
                velocity_order_id=f"DRY-ORD-{order_id}",
                shipment_id=f"DRY-SHI-{order_id}",
                awb_code=fake_awb,
                courier_name="Dry Run Courier",
                courier_company_id="",
                label_url="",
                track_url=f"https://shipfast.in/track/{fake_awb}",
                dry_run=True,
                raw={"status": 1, "dry_run": True},
            )

        payload: dict[str, Any] = {
            "order_id": order_id,
            "order_date": order_date,
            "billing_customer_name": customer_name,
            "billing_last_name": customer_last_name or "",
            "billing_address": address,
            "billing_city": city,
            "billing_pincode": pincode,
            "billing_state": state,
            "billing_country": country or "India",
            "billing_phone": phone,
            "shipping_is_billing": True,
            "print_label": True,
            "order_items": items,
            "payment_method": payment_method,
            "sub_total": sub_total,
            "cod_collectible": cod_collectible,
            "length": length if length is not None else self.default_length,
            "breadth": breadth if breadth is not None else self.default_breadth,
            "height": height if height is not None else self.default_height,
            "weight": weight if weight is not None else self.default_weight,
            "pickup_location": self.pickup_location,
            "warehouse_id": self.warehouse_id,
        }
        if email:
            payload["billing_email"] = email

        data = await self._request(
            "POST", "/forward-order-orchestration", json_body=payload
        )
        body = data.get("payload") or data.get("result") or data
        awb = str(body.get("awb_code") or "")
        return ForwardShipmentResult(
            velocity_order_id=str(body.get("order_id") or ""),
            shipment_id=str(body.get("shipment_id") or ""),
            awb_code=awb,
            courier_name=str(body.get("courier_name") or ""),
            courier_company_id=str(body.get("courier_company_id") or ""),
            label_url=str(body.get("label_url") or ""),
            track_url=(
                str(body.get("track_url") or "")
                or (f"https://shipfast.in/track/{awb}" if awb else "")
            ),
            dry_run=False,
            raw=data,
        )

    async def cancel_shipments(self, awbs: list[str]) -> dict[str, Any]:
        if not awbs:
            return {"message": "No AWBs to cancel"}
        if self.is_dry_run:
            logger.info("Velocity dry_run: cancel %s", awbs)
            return {"message": "Dry run: cancellation skipped", "awbs": awbs}
        return await self._request(
            "POST", "/cancel-order", json_body={"awbs": awbs}
        )

    async def track_shipments(self, awbs: list[str]) -> dict[str, Any]:
        if not awbs:
            return {"result": {}}
        if self.is_dry_run:
            result = {}
            for awb in awbs:
                result[awb] = {
                    "tracking_data": {
                        "shipment_status": "in transit",
                        "shipment_track_activities": [
                            {
                                "date": time.strftime("%Y-%m-%d %H:%M:%S"),
                                "activity": "IN TRANSIT",
                                "location": "Hub",
                            },
                            {
                                "date": time.strftime("%Y-%m-%d %H:%M:%S"),
                                "activity": "PICKED UP",
                                "location": "Origin warehouse",
                            },
                            {
                                "date": time.strftime("%Y-%m-%d %H:%M:%S"),
                                "activity": "SHIPMENT CREATED (DRY RUN)",
                                "location": "",
                            },
                        ],
                        "track_url": f"https://shipfast.in/track/{awb}",
                    }
                }
            return {"result": result, "dry_run": True}
        return await self._request(
            "POST", "/order-tracking", json_body={"awbs": awbs}
        )

    async def check_serviceability(
        self,
        *,
        from_pincode: str,
        to_pincode: str,
        payment_mode: str = "prepaid",
        shipment_type: str = "forward",
    ) -> dict[str, Any]:
        if self.is_dry_run:
            return {
                "status": "SUCCESS",
                "dry_run": True,
                "result": {
                    "serviceability_results": [
                        {
                            "carrier_id": "DRY-CARRIER",
                            "carrier_name": "Dry Run Courier",
                        }
                    ],
                    "zone": "dry_run",
                },
            }
        return await self._request(
            "POST",
            "/serviceability",
            json_body={
                "from": from_pincode,
                "to": to_pincode,
                "payment_mode": payment_mode,
                "shipment_type": shipment_type,
            },
        )


_client: VelocityClient | None = None


def get_velocity_client() -> VelocityClient:
    global _client
    if _client is None:
        _client = VelocityClient()
    return _client
