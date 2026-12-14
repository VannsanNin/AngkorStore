<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;

abstract class AbstractProvider implements PaymentProvider
{
    protected function signature(Request $request): ?string
    {
        return $request->header('X-Payment-Signature')
            ?? $request->header('X-Signature')
            ?? $request->input('signature');
    }

    protected function secret(): string
    {
        return (string) config('services.payments.webhook_secret', 'sandbox-secret');
    }

    public function verifyWebhook(Request $request): bool
    {
        $signature = $this->signature($request);

        if ($signature === null || $signature === '') {
            return false;
        }

        $expected = hash_hmac('sha256', $request->getContent(), $this->secret());

        return hash_equals($expected, $signature);
    }

    public function parseWebhook(Request $request): array
    {
        $data = $request->json()->all();

        return [
            'order_number' => $data['order_number'] ?? $data['order_id'] ?? null,
            'transaction_id' => $data['transaction_id'] ?? $data['tran_id'] ?? null,
            'status' => $data['status'] ?? 'paid',
            'amount' => isset($data['amount']) ? (float) $data['amount'] : null,
            'reference' => $data['reference'] ?? $data['apv'] ?? null,
        ];
    }

    protected function reference(Order $order, Payment $payment): string
    {
        return 'AS'.$order->id.'-'.$payment->id.'-'.substr(hash('sha256', $order->number.$payment->id), 0, 10);
    }
}
