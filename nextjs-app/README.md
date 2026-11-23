# Next.js (App Router)

AutoTransPay 연동 코드입니다. 주문을 등록하는 API 클라이언트와, 입금 확정 알림(웹훅)을 받아 서명을 검증하고 한 번만 처리하는 수신 핸들러가 들어 있습니다.

## 파일

| 파일 | 설명 |
| --- | --- |
| [`lib/autotranspay/client.ts`](./lib/autotranspay/client.ts) | 주문 등록·조회·취소 API 클라이언트 |
| [`lib/autotranspay/verify.ts`](./lib/autotranspay/verify.ts) | 웹훅 서명 검증 |
| [`lib/autotranspay/handlers.ts`](./lib/autotranspay/handlers.ts) | 주문 DB 에 맞게 채울 부분 (결제완료 처리·만료 처리·중복 이벤트 기록) — TODO 구현 필요 |
| [`app/api/webhooks/autotranspay/route.ts`](./app/api/webhooks/autotranspay/route.ts) | 웹훅 수신 핸들러 (서명 검증 → 중복 확인 → 처리 → 응답 규약) |

## 환경변수

| 이름 | 값 | 비밀값 |
| --- | --- | --- |
| `AUTOTRANSPAY_API_KEY` | atp_test_… (콘솔 → 개발자 → API 키) | 예 — 서버에만 둡니다 |
| `AUTOTRANSPAY_WEBHOOK_SECRET` | whsec_… (configure_webhook 도구 또는 콘솔에서 발급) | 예 — 서버에만 둡니다 |
| `AUTOTRANSPAY_API_BASE` | https://www.autotranspay.com/api/v1 | 아니요 |

## 적용 순서

아래 순서는 AI 코딩 도구가 MCP 로 연동할 때 받는 안내와 같습니다. `configure_webhook`·`simulate_deposit` 같은 이름은 MCP 도구이고, 사람은 같은 일을 콘솔(개발자 메뉴)과 REST API 로 할 수 있습니다.

1. files 를 프로젝트에 그대로 추가하고, handlers(또는 TODO 주석) 부분을 이 프로젝트의 주문 DB 에 맞게 구현하세요. 결제완료 처리는 "아직 입금 대기일 때만" 바꾸는 조건부 업데이트로 하세요 — 웹훅 재전송·관리자 수동 처리와 겹쳐도 한 번만 처리됩니다.
2. env 의 환경변수를 서버 환경(.env.local / 배포 환경)에 추가하세요. API 키·웹훅 시크릿은 절대 클라이언트 번들에 넣지 마세요.
3. 무통장입금 주문이 생성되는 지점에서 createDepositOrder(주문번호, 금액, 입금자명)를 호출하세요. 입금자명은 주문서에서 받는 것을 권장합니다(보호자·법인 입금은 altNames).
4. 고객에게 입금 계좌와 "입금자명을 반드시 ○○○ 으로" 안내를 표시하세요. 콘솔 → 결제 위젯을 켜 두면 주문 응답의 widget_url 로 고객을 보내는 것으로 대신할 수 있습니다(계좌·금액·입금자명 안내와 입금 확인 화면). 쇼핑몰 화면 위에 띄우려면(임베드) 페이지에 <script src="https://www.autotranspay.com/widget/v1.js"></script> 를 넣고 AutoTransPay.open(widget_url, { onState, onClose }) 를 부르세요 — 그 화면의 주소(https origin)를 콘솔 → 결제 위젯 → 허용 도메인에 사람이 등록해야 하고, 주문 등록 때 widget.return_url(허용 도메인 안)로 완료 버튼 주소를 정할 수 있습니다. 위젯 화면과 onState 는 안내용이고 결제완료 처리는 웹훅으로 합니다.
5. configure_webhook 도구로 웹훅 URL(https://<내 도메인>/api/webhooks/autotranspay)을 등록하고, 반환된 whsec_ 값을 AUTOTRANSPAY_WEBHOOK_SECRET 에 넣으세요. 로컬 개발 서버는 터널(ngrok·cloudflared)을 설치하지 말고 http://localhost:<포트>/api/webhooks/autotranspay 그대로 등록하세요 — 오토페이는 로컬 주소로 보내지 않으니 get_webhook_request 로 받은 서명 요청을 직접 POST 해 시험합니다. 배포한 서버는 https 공개 주소로 등록합니다.
6. 고객이 주문을 취소하거나 관리자가 직접 결제완료로 바꾼 주문은 cancelDepositOrder 로 닫으세요 — 같은 이름·금액의 다음 입금이 그 주문에 붙지 않게.
7. 이미 다른 입금확인 서비스를 쓰고 있다면 바로 바꾸지 말고, 웹훅 핸들러를 처음엔 "기록만"(결제완료 처리 없이 이벤트만 저장)으로 함께 돌려 실입금 몇 건이 같은 주문에 붙는지 비교한 뒤 전환하세요. 두 서비스가 같은 주문을 동시에 결제완료로 바꾸지 않게 한 번에 바꿉니다.

## 시험 순서

- send_test_webhook 도구로 ping 을 보내 200 과 서명 검증 통과를 확인 (로컬 주소면 get_webhook_request 로 받은 ping 요청을 직접 POST)
- create_order 로 테스트 주문 생성 → simulate_deposit(order_number) → 웹훅 deposit.matched 수신(로컬 주소면 get_webhook_request(order_number) 로 받은 요청을 직접 POST) → 주문이 결제완료로 바뀌는지 확인
- 같은 이벤트를 두 번 받아도 한 번만 처리되는지(멱등) 확인
- 가맹점 쪽에서만 취소한 주문(AutoTransPay 에는 대기 중)에 simulate_deposit → 웹훅 핸들러가 409 로 응답하면 AutoTransPay 콘솔에서 "가맹점 거절"로 되돌려지는지 확인
- 운영 전환(사람이 콘솔에서 — MCP 로는 운영 키·운영 웹훅을 만들 수 없음. 콘솔 개요의 연동 3단계와 같은 순서): 1) 입금 알림 연결 — 콘솔에서 입금 계좌를 등록합니다 (은행·계좌번호·예금주). 입금 계좌의 [연결하기] 로 은행 입출금 알림을 받을 번호에 오토페이 공용 수신번호를 추가합니다 (은행·동의 → 번호 받기 → 인증번호 → 확인 입금) → 콘솔에서 연결하기(https://www.autotranspay.com/docs/collectors#콘솔에서-연결하기-은행-알림-연결). 공용 수신번호가 아직 안 되는 은행 계좌는 입금 계좌의 내 휴대폰으로 받기로 알림 받는 휴대폰을 연결합니다 → 내 휴대폰으로 받기(https://www.autotranspay.com/docs/collectors#수집기-종류). 2) 연동 (AI 에이전트·MCP) — atp_live_… 운영 키를 발급해 서버 환경 변수(AUTOTRANSPAY_API_KEY)에 넣습니다. 테스트 키와 데이터가 완전히 분리되어 있으니, 운영 키로 주문을 새로 등록해야 합니다. 운영 모드용 웹훅 엔드포인트를 따로 등록하고 새 서명 키를 서버 환경 변수(AUTOTRANSPAY_WEBHOOK_SECRET)에 넣은 뒤 재배포합니다. 콘솔의 테스트 전송으로 운영 웹훅이 200 을 돌려주는지 확인합니다. 3) 끝 — 도입 초기에는 조직 설정에서 자동확정을 끄거나(auto_confirm: false) 자동확정 금액 상한(auto_max_amount)을 두고, 텔레그램 알림방에서 1탭 승인으로 운영해 보세요 → 권장 설정(https://www.autotranspay.com/docs/matching#권장-설정). 적은 금액으로 실제 입금을 한 번 해 보고, 콘솔 입금 내역과 웹훅 수신 로그를 확인합니다.

문서: https://www.autotranspay.com/docs · 웹훅: https://www.autotranspay.com/docs/webhooks · API: https://www.autotranspay.com/docs/api
