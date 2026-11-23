"""AutoTransPay API 클라이언트 (서버 전용). 문서: https://www.autotranspay.com/docs/api"""
import os
import httpx

BASE = os.environ.get("AUTOTRANSPAY_API_BASE", "https://www.autotranspay.com/api/v1")


def _headers():
    return {"Authorization": f"Bearer {os.environ['AUTOTRANSPAY_API_KEY']}"}


def create_deposit_order(order_number: str, amount: int, depositor_name: str, alt_names=None,
                         customer_phone=None, expires_at=None, metadata=None) -> dict:
    """무통장 주문 생성 직후 호출. 같은 내용 재호출은 멱등."""
    r = httpx.post(f"{BASE}/orders", headers=_headers(), timeout=10, json={
        "order_number": order_number, "amount": amount, "depositor_name": depositor_name,
        "alt_names": alt_names or [], "customer": {"phone": customer_phone},
        "expires_at": expires_at, "metadata": metadata or {},
    })
    r.raise_for_status()
    return r.json()


def cancel_deposit_order(order_number: str) -> dict:
    r = httpx.post(f"{BASE}/orders/{order_number}/cancel", headers=_headers(), timeout=10)
    r.raise_for_status()
    return r.json()
