# AutoTransPay 연동 (언어 무관)

## 1. 주문 등록
```bash
curl -X POST https://www.autotranspay.com/api/v1/orders \
  -H "Authorization: Bearer $AUTOTRANSPAY_API_KEY" -H "Content-Type: application/json" \
  -d '{"order_number":"ORD-1001","amount":50000,"depositor_name":"홍길동"}'
```

## 2. 웹훅 수신 (/api/webhooks/autotranspay)
- 헤더 `AutoTransPay-Signature: t=<unix>,v1=<hex>`
- 검증: `hex(hmac_sha256(AUTOTRANSPAY_WEBHOOK_SECRET, t + "." + 원문))` == v1, 그리고 |now - t| ≤ 300초. 실패하면 400(재시도 대상)
- 이벤트: `deposit.matched`, `deposit.review_required`, `order.expired` (+ 연결 테스트 `ping`)
- `event.id` 로 멱등 처리, `deposit.matched` 에서 `data.order.order_number` 주문을 결제완료로
- 응답: 2xx 성공(중복 이벤트도 2xx) / 409·410·422 영구 거절(첫 전송이면 매칭 되돌림) / 그 외 재시도
