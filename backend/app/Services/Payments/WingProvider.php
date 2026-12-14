<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;

class WingProvider extends AbstractProvider
{
    public function name(): string
    {
        return 'wing';
    }

    public function initiate(Order $order, Payment $payment): array
    {
        $reference = $this->reference($order, $payment);
        $base = (string) config('services.payments.wing.base_url', 'https://sandbox.wing.com.kh/pay');

        return [
            'provider' => 'wing',
            'status' => 'pending',
            'reference' => $reference,
            'redirect_url' => $base.'?'.http_build_query([
                'merchant' => (string) config('services.payments.wing.merchant_id', 'sandbox'),
                'reference' => $reference,
                'amount' => number_format((float) $payment->amount, 2, '.', ''),
                'currency' => $payment->currency,
            ]),
            'qr_string' => null,
            'instructions' => 'You will be redirected to Wing to complete payment.',
            'sandbox' => (bool) config('services.payments.sandbox', true),
        ];
    }
}
