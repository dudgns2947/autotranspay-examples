<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

/** AutoTransPay 웹훅 — routes/api.php: Route::post('/webhooks/autotranspay', AutoTransPayWebhookController::class); (CSRF 제외) */
class AutoTransPayWebhookController extends Controller
{
    public function __invoke(Request $request)
    {
        $raw = $request->getContent();
        if (!$this->verify($raw, $request->header('AutoTransPay-Signature'))) {
            return response()->json(['error' => 'invalid signature'], 400);
        }
        $event = json_decode($raw, true);
        // TODO: $event['id'] 로 멱등 처리
        if ($event['type'] === 'deposit.matched') {
            $orderNumber = $event['data']['order']['order_number'];
            // TODO: 주문 결제완료 처리. 취소된 주문이면 return response()->json(['error' => 'order_canceled'], 409);
        }
        return response()->json(['received' => true]);
    }

    private function verify(string $raw, ?string $header): bool
    {
        $secret = env('AUTOTRANSPAY_WEBHOOK_SECRET');
        if (!$secret || !$header) return false;
        parse_str(str_replace(',', '&', $header), $p);
        $t = (int) ($p['t'] ?? 0);
        if (!$t || abs(time() - $t) > 300) return false;
        return hash_equals(hash_hmac('sha256', $t . '.' . $raw, $secret), $p['v1'] ?? '');
    }
}
