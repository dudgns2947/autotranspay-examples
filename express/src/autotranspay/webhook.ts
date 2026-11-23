import express, { Router } from 'express';
import { verifyAutoTransPaySignature } from './verify';
import { confirmOrderPaid, isEventProcessed, markEventProcessed, onOrderExpired } from './handlers';

/**
 * 사용: app.use(autotranspayWebhook) — ⚠️ app.use(express.json()) 보다 먼저 등록해야 원문이 보존된다.
 */
export const autotranspayWebhook = Router().post(
  '/api/webhooks/autotranspay',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const reply = (status: number, body: unknown) => res.status(status).json(body);
    const raw = (req.body as Buffer).toString('utf8');
    if (!verifyAutoTransPaySignature(raw, req.header('autotranspay-signature'))) {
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
);
