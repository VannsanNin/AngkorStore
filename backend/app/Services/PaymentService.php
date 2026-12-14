<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use App\Services\Payments\AbaPaywayProvider;
use App\Services\Payments\CodProvider;
use App\Services\Payments\KhqrProvider;
use App\Services\Payments\PaymentProvider;
use App\Services\Payments\WingProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PaymentService
{
    public function __construct(
        private readonly StockService $stock,
        private readonly Notifier $notifier,
    ) {}

    public function provider(string $name): PaymentProvider
    {
        return match ($name) {
            'cod' => new CodProvider,
            'khqr' => new KhqrProvider,
            'aba_payway' => new AbaPaywayProvider,
            'wing' => new WingProvider,
            default => throw ValidationException::withMessages(['payment_provider' => ['Unsupported payment provider.']]),
        };
    }

    public static function methodFor(string $provider): string
    {
        return match ($provider) {
            'cod' => 'cash',
            'khqr' => 'qr',
            'aba_payway' => 'card',
            'wing' => 'wallet',
            default => 'other',
        };
    }

    public static function providers(): array
    {
        return [
            ['provider' => 'cod', 'method' => 'cash', 'label' => 'Cash on Delivery', 'enabled' => true],
            ['provider' => 'khqr', 'method' => 'qr', 'label' => 'KHQR / Bakong', 'enabled' => true],
            ['provider' => 'aba_payway', 'method' => 'card', 'label' => 'ABA PayWay', 'enabled' => true],
            ['provider' => 'wing', 'method' => 'wallet', 'label' => 'Wing', 'enabled' => true],
        ];
    }

    public function createPending(Order $order, string $provider, ?string $idempotencyKey = null): Payment
    {
        return $order->payments()->create([
            'provider' => $provider,
            'method' => self::methodFor($provider),
            'status' => 'pending',
            'amount' => $order->grand_total,
            'currency' => $order->currency,
            'idempotency_key' => $idempotencyKey ?? Str::uuid()->toString(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function initiate(Payment $payment): array
    {
        $order = $payment->order;
        $instructions = $this->provider($payment->provider)->initiate($order, $payment);

        $payment->update([
            'provider_reference' => $instructions['reference'] ?? $payment->provider_reference,
        ]);

        return $instructions;
    }

    public function handleWebhook(string $provider, Request $request): Payment
    {
        $driver = $this->provider($provider);

        if (! $driver->verifyWebhook($request)) {
            throw ValidationException::withMessages(['signature' => ['Invalid webhook signature.']]);
        }

        $data = $driver->parseWebhook($request);

        if (($data['order_number'] ?? null) === null) {
            throw ValidationException::withMessages(['order_number' => ['The webhook did not include an order number.']]);
        }

        $order = Order::where('number', $data['order_number'])->firstOrFail();

        // Idempotency: a repeated transaction id is acknowledged without re-processing.
        if (! empty($data['transaction_id'])) {
            $existing = Payment::where('transaction_id', $data['transaction_id'])->first();
            if ($existing !== null) {
                return $existing;
            }
        }

        $payment = $order->payments()
            ->where('provider', $provider)
            ->whereIn('status', ['pending', 'authorized'])
            ->latest()
            ->first();

        if ($payment === null) {
            $payment = $order->payments()->latest()->first();
        }

        if ($payment === null) {
            throw ValidationException::withMessages(['order_number' => ['No payment exists for this order.']]);
        }

        $status = strtolower((string) ($data['status'] ?? 'paid'));

        if (in_array($status, ['failed', 'cancelled', 'canceled'], true)) {
            return $this->markFailed($payment, (string) ($data['reference'] ?? 'Payment failed.'));
        }

        return $this->markPaid($payment, [
            'transaction_id' => $data['transaction_id'] ?? null,
            'provider_reference' => $data['reference'] ?? null,
            'payload' => $data,
        ]);
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function markPaid(Payment $payment, array $attributes = []): Payment
    {
        if ($payment->status === 'paid') {
            return $payment;
        }

        DB::transaction(function () use ($payment, $attributes): void {
            $payment->refresh();

            if ($payment->status === 'paid') {
                return;
            }

            $payment->update(array_filter([
                'status' => 'paid',
                'paid_at' => now(),
                'transaction_id' => $attributes['transaction_id'] ?? $payment->transaction_id ?? (string) Str::uuid(),
                'provider_reference' => $attributes['provider_reference'] ?? $payment->provider_reference,
                'payload' => $attributes['payload'] ?? $payment->payload,
            ], fn ($value) => $value !== null));

            $order = $payment->order()->lockForUpdate()->first();
            $order->load('items.variant');

            foreach ($order->items as $item) {
                if ($item->variant !== null) {
                    $this->stock->commit($item->variant, $item->quantity, null, 'order', $order->id);
                }
            }

            if ($order->status === 'pending') {
                $this->appendHistory($order, 'confirmed', 'Payment received');
            }
        });

        $payment->refresh();
        $this->notifier->orderConfirmation($payment->order);

        return $payment;
    }

    public function markFailed(Payment $payment, string $reason): Payment
    {
        $payment->update([
            'status' => 'failed',
            'failure_reason' => $reason,
        ]);

        return $payment;
    }

    public function appendHistory(Order $order, string $to, ?string $note = null, ?int $changedBy = null): void
    {
        $from = $order->status;
        $order->update(['status' => $to]);

        $order->statusHistory()->create([
            'changed_by' => $changedBy,
            'from_status' => $from,
            'to_status' => $to,
            'note' => $note,
            'created_at' => now(),
        ]);
    }
}
