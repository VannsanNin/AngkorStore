<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;

interface PaymentProvider
{
    public function name(): string;

    /**
     * Start a payment and return instructions for the client.
     *
     * @return array<string, mixed>
     */
    public function initiate(Order $order, Payment $payment): array;

    /**
     * Verify the webhook signature.
     */
    public function verifyWebhook(Request $request): bool;

    /**
     * Parse a webhook payload into normalised fields.
     *
     * @return array{order_number?: string, transaction_id?: string, status?: string, amount?: float|null, reference?: string|null}
     */
    public function parseWebhook(Request $request): array;
}
