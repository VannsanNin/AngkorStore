<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;

class CodProvider extends AbstractProvider
{
    public function name(): string
    {
        return 'cod';
    }

    public function initiate(Order $order, Payment $payment): array
    {
        return [
            'provider' => 'cod',
            'status' => 'pending',
            'instructions' => 'Pay the courier in cash when your order arrives.',
            'redirect_url' => null,
            'qr_string' => null,
        ];
    }

    public function verifyWebhook(Request $request): bool
    {
        return true;
    }
}
