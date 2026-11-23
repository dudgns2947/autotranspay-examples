import { verifyAutoTransPaySignature } from '@/lib/autotranspay/verify';
import { confirmOrderPaid, isEventProcessed, markEventProcessed, onOrderExpired } from '@/lib/autotranspay/handlers';

/** AutoTransPay 웹훅 수신 — 서명 검증 → 멱등 체크 → 이벤트 처리 */
export const runtime = 'nodejs';

const reply = (status: number, body: unknown) => Response.json(body, { status });

export async function POST(req: Request) {
  const raw = await req.text(); // 서명 검증은 원문으로
  if (!verifyAutoTransPaySignature(raw, req.headers.get('autotranspay-signature'))) {
    return reply(400, { error: 'invalid signature' });
  }
  const event = JSON.parse(raw);
  if (await isEventProcessed(event.id)) return reply(200, { duplicate: true });

  switch (event.type) {
    case 'deposit.matched': {
      const { order, deposit } = event.data;
      const result = await confirmOrderPaid({
        orderNumber: order.order_number,
        paidAmount: deposit.amount,
        orderAmount: order.amount,
        depositorName: deposit.depositor_name,
        eventId: event.id,
      });
      if (result === 'order_canceled' || result === 'order_not_found') {
        // 409/422 = 영구 거절(재시도 안 함) → 첫 전송일 때만 매칭을 되돌리고 운영자에게 알린다
        return reply(result === 'order_canceled' ? 409 : 422, { error: result });
      }
      break;
    }
    case 'order.expired':
      await onOrderExpired(event.data.order.order_number);
      break;
    default:
      // ping, deposit.review_required 등 — 필요 시 처리 (review_required 는 입금당 한 번. 같은 고객의 중복 주문처럼
      // 자기 규칙으로 정할 수 있으면 POST /deposits/:id/match 로 바로 확정)
      break;
  }
  await markEventProcessed(event.id);
  return reply(200, { received: true });
}
