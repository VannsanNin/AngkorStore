<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;

class KhqrProvider extends AbstractProvider
{
    public function name(): string
    {
        return 'khqr';
    }

    public function initiate(Order $order, Payment $payment): array
    {
        $reference = $this->reference($order, $payment);

        // Sandbox KHQR payload. The owner supplies real Bakong credentials for live use.
        $qrString = implode('|', [
            '000201',
            '010212',
            '5802KH',
            '5303840',
            '54'.str_pad((string) (int) round((float) $payment->amount), 8, '0', STR_PAD_LEFT),
            '62'.str_pad((string) strlen($reference), 2, '0', STR_PAD_LEFT).$reference,
            '6304'.strtoupper(substr(hash('sha256', $reference), 0, 8)),
        ]);

        return [
            'provider' => 'khqr',
            'status' => 'pending',
            'reference' => $reference,
            'qr_string' => $qrString,
            'qr_image_url' => null,
            'deep_link' => 'bakong://pay?ref='.$reference,
            'instructions' => 'Scan the KHQR code with any Cambodian banking app to pay.',
            'redirect_url' => null,
            'sandbox' => (bool) config('services.payments.sandbox', true),
        ];
    }
}
