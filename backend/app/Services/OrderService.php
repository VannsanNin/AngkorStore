<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(
        private readonly PricingService $pricing,
        private readonly StockService $stock,
        private readonly PaymentService $payments,
        private readonly Notifier $notifier,
    ) {}

    /**
     * Place an order from a cart inside a single database transaction.
     *
     * @param  array<string, mixed>  $data
     * @return array{order: Order, payment: Payment, instructions: array<string, mixed>}
     */
    public function place(Cart $cart, array $data, ?User $user = null): array
    {
        $order = DB::transaction(function () use ($cart, $data, $user): Order {
            $cart = Cart::whereKey($cart->id)->lockForUpdate()->firstOrFail();
            $cart->load(['items.variant.stockItem', 'items.variant.product', 'coupon']);

            if ($cart->items->isEmpty()) {
                throw ValidationException::withMessages(['cart' => ['Your cart is empty.']]);
            }

            foreach ($cart->items as $item) {
                $variant = $item->variant;

                if ($variant === null || ! $variant->is_active || $variant->product === null || $variant->product->status !== 'active') {
                    throw ValidationException::withMessages(['cart' => ['One of the products in your cart is no longer available.']]);
                }

                if ($variant->available_stock < $item->quantity) {
                    throw ValidationException::withMessages([
                        'cart' => ["Insufficient stock for {$variant->sku}. Please update your cart."],
                    ]);
                }
            }

            $subtotal = (float) $cart->items->sum(fn ($item) => (float) $item->unit_price * $item->quantity);
            $coupon = $cart->coupon;
            $zoneId = isset($data['delivery_zone_id']) ? (int) $data['delivery_zone_id'] : null;
            $totals = $this->pricing->totals($subtotal, $coupon, $zoneId, $user?->id);

            $order = Order::create([
                'number' => $this->generateNumber(),
                'user_id' => $user?->id,
                'coupon_id' => $coupon?->id,
                'status' => 'pending',
                'currency' => $data['currency'] ?? $cart->currency ?? 'USD',
                'subtotal' => $totals['subtotal'],
                'discount_total' => $totals['discount'],
                'shipping_total' => $totals['shipping'],
                'tax_total' => $totals['tax'],
                'grand_total' => $totals['total'],
                'customer_email' => $data['customer_email'] ?? $user?->email,
                'customer_phone' => $data['customer_phone'],
                'notes' => $data['notes'] ?? null,
                'placed_at' => now(),
            ]);

            foreach ($cart->items as $item) {
                $variant = $item->variant;
                $lineTotal = round((float) $item->unit_price * $item->quantity, 2);

                $order->items()->create([
                    'variant_id' => $variant->id,
                    'product_name' => $variant->product->name,
                    'variant_name' => $variant->name,
                    'sku' => $variant->sku,
                    'quantity' => $item->quantity,
                    'unit_price' => $item->unit_price,
                    'line_total' => $lineTotal,
                    'discount_total' => 0,
                ]);

                $this->stock->reserve($variant, $item->quantity, $user?->id, 'order', $order->id);
            }

            $shipping = $data['shipping'];
            OrderAddress::create([
                'order_id' => $order->id,
                'type' => 'shipping',
                'recipient_name' => $shipping['recipient_name'],
                'phone' => $shipping['phone'],
                'address_line_1' => $shipping['address_line_1'],
                'address_line_2' => $shipping['address_line_2'] ?? null,
                'village' => $shipping['village'] ?? null,
                'commune' => $shipping['commune'] ?? null,
                'district' => $shipping['district'] ?? null,
                'province' => $shipping['province'],
                'postal_code' => $shipping['postal_code'] ?? null,
                'country_code' => $shipping['country_code'] ?? 'KH',
                'created_at' => now(),
            ]);

            $billing = $data['billing'] ?? $shipping;
            OrderAddress::create([
                'order_id' => $order->id,
                'type' => 'billing',
                'recipient_name' => $billing['recipient_name'],
                'phone' => $billing['phone'],
                'address_line_1' => $billing['address_line_1'],
                'address_line_2' => $billing['address_line_2'] ?? null,
                'village' => $billing['village'] ?? null,
                'commune' => $billing['commune'] ?? null,
                'district' => $billing['district'] ?? null,
                'province' => $billing['province'],
                'postal_code' => $billing['postal_code'] ?? null,
                'country_code' => $billing['country_code'] ?? 'KH',
                'created_at' => now(),
            ]);

            $order->statusHistory()->create([
                'changed_by' => null,
                'from_status' => null,
                'to_status' => 'pending',
                'note' => 'Order placed',
                'created_at' => now(),
            ]);

            if ($coupon instanceof Coupon) {
                $coupon->increment('times_used');
                $coupon->redemptions()->create([
                    'user_id' => $user?->id,
                    'order_id' => $order->id,
                    'redeemed_at' => now(),
                ]);
            }

            $this->payments->createPending(
                $order,
                $data['payment_provider'],
                $data['idempotency_key'] ?? null,
            );

            $cart->update(['status' => 'converted', 'coupon_id' => null]);

            return $order;
        });

        $order->load(['items', 'addresses', 'payments', 'user']);
        $payment = $order->payments()->latest()->firstOrFail();
        $instructions = $this->payments->initiate($payment);

        if ($order->customer_email !== null && $payment->provider === 'cod') {
            $this->notifier->orderConfirmation($order);
        }

        return ['order' => $order->fresh(['items', 'addresses', 'payments', 'user']), 'payment' => $payment, 'instructions' => $instructions];
    }

    public function cancel(Order $order, ?int $changedBy = null, ?string $note = null): Order
    {
        if (! in_array($order->status, ['pending', 'confirmed', 'processing'], true)) {
            throw ValidationException::withMessages(['status' => ['This order can no longer be cancelled.']]);
        }

        DB::transaction(function () use ($order, $changedBy, $note): void {
            $order->load('items.variant', 'payments');
            $from = $order->status;
            $hasPaidPayment = $order->payments->contains(fn (Payment $payment) => $payment->status === 'paid');

            if (! $hasPaidPayment) {
                foreach ($order->items as $item) {
                    if ($item->variant !== null) {
                        $this->stock->release($item->variant, $item->quantity, $changedBy, 'order', $order->id);
                    }
                }
            }

            $order->update(['status' => 'cancelled', 'cancelled_at' => now()]);

            $order->statusHistory()->create([
                'changed_by' => $changedBy,
                'from_status' => $from,
                'to_status' => 'cancelled',
                'note' => $note,
                'created_at' => now(),
            ]);

            $order->payments()->whereIn('status', ['pending', 'authorized'])->update([
                'status' => 'failed',
                'failure_reason' => 'Order cancelled',
            ]);
        });

        $order->refresh();
        $this->notifier->orderStatus($order, 'cancelled');

        return $order;
    }

    public function transition(Order $order, string $to, ?int $changedBy = null, ?string $note = null): Order
    {
        if (! $order->canTransitionTo($to)) {
            throw ValidationException::withMessages(['status' => ["Cannot move an order from {$order->status} to {$to}."]]);
        }

        if ($to === 'cancelled') {
            return $this->cancel($order, $changedBy, $note);
        }

        DB::transaction(function () use ($order, $to, $changedBy, $note): void {
            $from = $order->status;
            $order->update(['status' => $to]);

            $order->statusHistory()->create([
                'changed_by' => $changedBy,
                'from_status' => $from,
                'to_status' => $to,
                'note' => $note,
                'created_at' => now(),
            ]);

            if ($to === 'delivered') {
                $order->load('payments');
                $payment = $order->payments->firstWhere('status', 'pending');

                if ($payment !== null && $payment->provider === 'cod') {
                    $this->payments->markPaid($payment, ['provider_reference' => 'COD collected']);
                }
            }
        });

        $order->refresh();
        $this->notifier->orderStatus($order, $to);

        return $order;
    }

    private function generateNumber(): string
    {
        $date = now()->format('Ymd');
        $last = Order::where('number', 'like', "AS-{$date}-%")->orderByDesc('id')->value('number');
        $sequence = $last !== null ? ((int) substr($last, -4)) + 1 : 1;

        do {
            $number = 'AS-'.$date.'-'.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
            $sequence++;
        } while (Order::where('number', $number)->exists());

        return $number;
    }
}
