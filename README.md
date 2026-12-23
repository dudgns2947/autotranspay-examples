# AutoTransPay 연동 예제

[AutoTransPay](https://www.autotranspay.com)(오토페이)는 고객이 사업자 계좌로 보낸 돈을 은행 알림으로 파악해, 주문과 확실히 맞으면 자동으로 결제완료 처리하고 애매하면 알려 주는 무통장입금 자동확인 서비스입니다. 은행이 보내는 입금 알림(문자·앱 알림)을 읽는 방식이라 거래내역 조회(스크래핑)나 가상계좌가 아니며, 결과는 서명된 웹훅으로 알립니다. 무료 한도와 요금은 [요금제](https://www.autotranspay.com/pricing)에 있습니다.

이 저장소는 쇼핑몰·예약 시스템의 서버에 AutoTransPay 를 붙이는 예제 코드입니다. 프레임워크마다 두 가지가 들어 있습니다.

- **주문 등록 클라이언트** — 무통장입금 주문이 생기면 주문번호·금액·입금자명을 AutoTransPay 에 등록합니다.
- **웹훅 수신 핸들러** — 입금이 주문에 확정되면 오는 알림(`deposit.matched`)의 서명을 검증하고, 같은 알림이 두 번 와도 한 번만 처리합니다.

> Integration examples for AutoTransPay, a Korean bank-transfer (무통장입금) deposit confirmation service: an order registration client and signed webhook receivers for Next.js, Express, FastAPI, Spring Boot and Laravel. Docs are in Korean at https://www.autotranspay.com/docs

## 예제

| 프레임워크 | 파일 |
| --- | --- |
| [Next.js (App Router)](./nextjs-app) | `lib/autotranspay/client.ts`, `lib/autotranspay/verify.ts`, `lib/autotranspay/handlers.ts`, `app/api/webhooks/autotranspay/route.ts` |
| [Next.js (Pages Router)](./nextjs-pages) | `lib/autotranspay/client.ts`, `lib/autotranspay/verify.ts`, `lib/autotranspay/handlers.ts`, `pages/api/webhooks/autotranspay.ts` |
| [Express (Node.js)](./express) | `src/autotranspay/client.ts`, `src/autotranspay/verify.ts`, `src/autotranspay/handlers.ts`, `src/autotranspay/webhook.ts` |
| [FastAPI (Python)](./fastapi) | `autotranspay/client.py`, `autotranspay/webhook.py` |
| [Spring Boot (Java)](./spring-boot) | `src/main/java/com/example/autotranspay/AutoTransPayWebhookController.java` |
| [Laravel (PHP)](./laravel) | `app/Http/Controllers/AutoTransPayWebhookController.php` |
| [그 밖의 서버 (공통 절차와 의사 코드)](./generic) | `AUTOTRANSPAY_INTEGRATION.md` |

코드는 AutoTransPay MCP 서버의 `generate_integration` 도구가 내는 것과 같습니다. AI 코딩 도구(Claude Code, Cursor 등)에 MCP 를 연결하면 프로젝트에 맞춰 같은 코드를 넣고 시험까지 해 줍니다 → [MCP 연동 문서](https://www.autotranspay.com/docs/mcp)

## 시작하기

1. [AutoTransPay](https://www.autotranspay.com) 에 가입하고 콘솔 → 개발자에서 **테스트 키**(`atp_test_…`)를 발급합니다. 테스트 모드는 요금제와 관계없이 쓸 수 있고 실제 돈이 오가지 않습니다.
2. 쓰는 프레임워크 폴더의 파일을 프로젝트에 넣고 환경변수를 채웁니다. 폴더마다 README 에 환경변수와 적용 순서가 있습니다.
3. 테스트 주문을 등록하고 샌드박스 입금을 넣어 웹훅이 오는지 확인합니다 → [퀵스타트](https://www.autotranspay.com/docs)

## 꼭 지킬 것

- API 키와 웹훅 시크릿은 서버에만 둡니다. 브라우저 코드나 저장소에 넣지 않습니다.
- 주문을 결제완료로 바꾸는 근거는 **서명을 검증한 웹훅**뿐입니다. 브라우저에서 온 신호로 바꾸지 않습니다.
- 웹훅은 최소 한 번 전송됩니다. 이벤트 ID 로 중복을 걸러 한 번만 처리합니다.
- 사람이 직접 확정한 입금은 주문 금액과 다를 수 있습니다. 결제완료로 바꾸기 전에 `data.match.amount_matches` 를 확인합니다.

## 문서

- [퀵스타트](https://www.autotranspay.com/docs) · [API 레퍼런스](https://www.autotranspay.com/docs/api) · [웹훅](https://www.autotranspay.com/docs/webhooks) · [스마트매칭](https://www.autotranspay.com/docs/matching) · [OpenAPI 스펙](https://www.autotranspay.com/api/openapi.json)
- 블로그: [PG 없이 계좌이체로 결제 받기](https://www.autotranspay.com/guides/bank-transfer-without-pg) · [입금자명이 주문자와 다를 때](https://www.autotranspay.com/guides/depositor-name-mismatch) · [입금 금액이 주문과 다를 때](https://www.autotranspay.com/guides/amount-mismatch)

## MCP 서버

원격 MCP 서버 주소는 `https://www.autotranspay.com/api/mcp` (Streamable HTTP, `Authorization: Bearer <API 키>`)입니다. 클라이언트별 설정은 [MCP 연동 문서](https://www.autotranspay.com/docs/mcp)에 있습니다. 이 저장소의 [`server.json`](./server.json) 은 MCP 레지스트리에 올리는 메타데이터입니다.

## 라이선스

MIT. 예제 코드는 자유롭게 가져다 쓰셔도 됩니다.

AutoTransPay 는 탑롤코드가 운영합니다. 문의: armwrestling@toprollcode.com
