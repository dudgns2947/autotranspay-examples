import crypto from 'crypto';

/**
 * AutoTransPay-Signature: t=<unix>,v1=<hex(hmac_sha256(secret, "<t>.<raw body>"))>
 * 반드시 "파싱 전 원문(raw body)"으로 검증할 것. 300초보다 오래된 서명은 거부(재전송 공격 방지).
 * 검증에 실패하면 400 으로 응답 — 영구 거절 코드(409·410·422)가 아니라서 재시도된다.
 */
export function verifyAutoTransPaySignature(rawBody: string, header: string | null | undefined): boolean {
  const secret = process.env.AUTOTRANSPAY_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.trim().split('=', 2)));
  const t = Number(parts.t);
  if (!t || !parts.v1 || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(parts.v1));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
