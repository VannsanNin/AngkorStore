<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;

class AbaPaywayProvider extends AbstractProvider
{
    public function name(): string
    {
        return 'aba_payway';
    }

    public function initiate(Order $order, Payment $payment): array
    {
        $reference = $this->reference($order, $payment);
        $base = (string) config('services.payments.aba.base_url', 'https://checkout-sandbox.payway.com.kh/checkout');
        $merchant = (string) config('services.payments.aba.merchant_id', 'sandbox_merchant');

        $query = http_build_query([
            'merchant_id' => $merchant,
            'tran_id' => $reference,
            'amount' => number_format((float) $payment->amount, 2, '.', ''),
            'currency' => $payment->currency,
            'payment_option' => 'abapay',
            'return_url' => (string) config('services.payments.aba.return_url', 'http://localhost:3000/en/checkout/complete'),
        ]);

        return [
            'provider' => 'aba_payway',
            'status' => 'pending',
            'reference' => $reference,
            'redirect_url' => $base.'?'.$query,
            'qr_string' => null,
            'instructions' => 'You will be redirected to the ABA PayWay sandbox to complete payment.',
            'sandbox' => (bool) config('services.payments.sandbox', true),
        ];
    }
}
