<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Payment;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    public function __construct(private readonly PaymentService $payments) {}

    public function webhook(Request $request, string $provider): JsonResponse
    {
        $payment = $this->payments->handleWebhook($provider, $request);

        return ApiResponse::success([
            'payment_id' => $payment->id,
            'status' => $payment->status,
            'order_number' => $payment->order->number,
        ]);
    }

    public function simulate(Request $request, int $paymentId): JsonResponse
    {
        abort_unless((bool) config('services.payments.sandbox', true), 403, 'Simulated payments are disabled.');

        $payment = Payment::with('order')->findOrFail($paymentId);

        if ($payment->status === 'paid') {
            return ApiResponse::success(['status' => 'paid', 'order_number' => $payment->order->number]);
        }

        $payment = $this->payments->markPaid($payment, [
            'transaction_id' => 'SIM-'.Str::upper(Str::random(12)),
            'provider_reference' => 'sandbox-simulation',
            'payload' => ['type' => 'simulation'],
        ]);

        return ApiResponse::success([
            'status' => $payment->status,
            'order_number' => $payment->order->number,
        ]);
    }

    public function status(int $paymentId): JsonResponse
    {
        $payment = Payment::with('order')->findOrFail($paymentId);

        return ApiResponse::success([
            'id' => $payment->id,
            'status' => $payment->status,
            'provider' => $payment->provider,
            'amount' => (float) $payment->amount,
            'currency' => $payment->currency,
            'order_number' => $payment->order->number,
            'order_status' => $payment->order->status,
        ]);
    }
}
