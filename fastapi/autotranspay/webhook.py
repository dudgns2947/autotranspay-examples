import hashlib
import hmac
import json
import os
import time

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

router = APIRouter()


def verify_signature(raw: bytes, header: str | None) -> bool:
    secret = os.environ.get("AUTOTRANSPAY_WEBHOOK_SECRET")
    if not secret or not header:
        return False
    parts = dict(kv.strip().split("=", 1) for kv in header.split(","))
    t = int(parts.get("t", 0))
    if not t or abs(time.time() - t) > 300:
        return False
    expected = hmac.new(secret.encode(), f"{t}.".encode() + raw, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, parts.get("v1", ""))


@router.post("/api/webhooks/autotranspay")
async def autotranspay_webhook(request: Request):
    raw = await request.body()
    if not verify_signature(raw, request.headers.get("autotranspay-signature")):
        return JSONResponse({"error": "invalid signature"}, status_code=400)
    event = json.loads(raw)
    # TODO: event["id"] 로 멱등 처리 (이미 처리했으면 200 반환)
    if event["type"] == "deposit.matched":
        order = event["data"]["order"]
        deposit = event["data"]["deposit"]
        # TODO: order["order_number"] 주문을 결제완료로 변경 (이미 완료면 그대로 200)
        # 고객이 취소한 주문이면: return JSONResponse({"error": "order_canceled"}, status_code=409)
    elif event["type"] == "order.expired":
        pass  # TODO(선택)
    return {"received": True}
