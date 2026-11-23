/**
 * 가맹점 비즈니스 로직 — 이 파일의 TODO 를 우리 서비스 DB 에 맞게 구현한다.
 * 웹훅은 최소 1회 이상(at-least-once) 전달되므로 모든 처리는 멱등해야 한다.
 */

export type ConfirmResult = 'confirmed' | 'already_confirmed' | 'order_canceled' | 'order_not_found';

/** 이벤트 중복 처리 방지 — 처리한 event.id 를 저장하는 테이블(예: webhook_events(id pk))을 권장 */
export async function isEventProcessed(eventId: string): Promise<boolean> {
  // TODO: SELECT 1 FROM webhook_events WHERE id = $1
  return false;
}
export async function markEventProcessed(eventId: string): Promise<void> {
  // TODO: INSERT INTO webhook_events (id) VALUES ($1) ON CONFLICT DO NOTHING
}

/**
 * 입금 확정: 주문을 "결제완료"로 바꾸고 후속 처리(발송·알림)를 한다.
 *  - 이미 결제완료면 'already_confirmed' (멱등)
 *  - 고객이 이미 취소한 주문이면 'order_canceled' → 웹훅에 409 로 응답한다. 그 전송이 첫 전송일 때만
 *    AutoTransPay 가 매칭을 되돌리고 운영자에게 "환불 확인" 알림을 보낸다(재전송 중의 거절은 매칭 유지·확인 알림만).
 *  - 이미 처리한 주문·중복 이벤트는 거절이 아니다 — 반드시 200 (409 를 주면 정상 결제의 매칭이 되돌려질 수 있다).
 */
export async function confirmOrderPaid(input: {
  orderNumber: string;
  paidAmount: number;
  orderAmount: number;
  depositorName: string;
  eventId: string;
}): Promise<ConfirmResult> {
  // TODO: 트랜잭션으로 주문 상태 확인 → paid 로 변경 → 후속 처리
  // 금액이 다르면(input.paidAmount !== input.orderAmount, 운영자 수동확정 시 가능) 정책에 따라 처리하세요.
  return 'confirmed';
}

/** (선택) 주문 만료 알림 */
export async function onOrderExpired(orderNumber: string): Promise<void> {
  // TODO: 필요하면 고객에게 재안내
}
