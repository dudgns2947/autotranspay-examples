/**
 * AutoTransPay API 클라이언트 (서버 전용 — API 키를 브라우저에 노출하지 말 것)
 * 문서: https://www.autotranspay.com/docs/api
 */
const BASE = process.env.AUTOTRANSPAY_API_BASE ?? 'https://www.autotranspay.com/api/v1';

export interface DepositOrderInput {
  /** 가맹점 주문번호 (조직·모드 내 유일, 같은 내용 재등록은 멱등) */
  orderNumber: string;
  /** 입금 요청 금액 (원, 정수) */
  amount: number;
  /** 고객이 입금할 때 쓸 이름 — 주문서에 "입금자명"으로 받거나 주문자 이름 */
  depositorName: string;
  /** 보호자·법인명 등 대신 입금할 수 있는 이름 (최대 5개) */
  altNames?: string[];
  customerPhone?: string;
  customerEmail?: string;
  /** 이 입금 계좌(콘솔 → 입금 계좌의 ID)로 들어온 입금만 매칭 — 계좌가 여럿일 때 */
  bankAccountId?: string;
  /** ISO8601. 지나면 자동확정되지 않고 후보로만 표시 */
  expiresAt?: string;
  metadata?: Record<string, unknown>;
}

export class AutoTransPayError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string
  ) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.AUTOTRANSPAY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new AutoTransPayError(json?.error?.message ?? res.statusText, res.status, json?.error?.code ?? 'error');
  }
  return json as T;
}

/** 무통장 주문 생성 직후 호출 — 실패해도 주문은 유지하고 재시도(멱등)하면 된다 */
export function createDepositOrder(input: DepositOrderInput) {
  return call<{ id: string; status: string; order_number: string }>('POST', '/orders', {
    order_number: input.orderNumber,
    amount: input.amount,
    depositor_name: input.depositorName,
    alt_names: input.altNames,
    customer: { phone: input.customerPhone, email: input.customerEmail },
    bank_account_id: input.bankAccountId,
    expires_at: input.expiresAt,
    metadata: input.metadata,
  });
}

export const getDepositOrder = (orderNumber: string) =>
  call<{ status: string }>('GET', `/orders/${encodeURIComponent(orderNumber)}`);

/** 고객이 주문을 취소하면 호출 — 이후 입금이 이 주문에 매칭되지 않는다 */
export const cancelDepositOrder = (orderNumber: string) =>
  call('POST', `/orders/${encodeURIComponent(orderNumber)}/cancel`);
