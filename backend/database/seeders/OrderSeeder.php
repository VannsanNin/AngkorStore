<?php

namespace Database\Seeders;

use App\Models\Coupon;
use App\Models\DeliveryZone;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\OrderItem;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Database\Seeder;

class OrderSeeder extends Seeder
{
    public function run(): void
    {
        $customers = User::whereIn('email', [
            'customer@angkorstore.test',
            'kosal@example.com',
            'bopha@example.com',
            'rithy@example.com',
            'sina@example.com',
        ])->orderBy('id')->get();

        $variants = ProductVariant::with('product')->where('is_active', true)->orderBy('id')->get();
        $zones = DeliveryZone::orderBy('sort_order')->get();

        if ($customers->isEmpty() || $variants->isEmpty()) {
            return;
        }

        $statuses = [
            'delivered', 'delivered', 'delivered', 'delivered', 'delivered', 'delivered',
            'shipped', 'shipped', 'processing', 'processing', 'confirmed', 'confirmed',
            'pending', 'pending', 'cancelled', 'refunded', 'delivered', 'delivered',
        ];

        $providers = ['cod', 'khqr', 'aba_payway', 'wing'];
        $methods = ['cod' => 'cash', 'khqr' => 'qr', 'aba_payway' => 'card', 'wing' => 'wallet'];

        foreach ($statuses as $index => $status) {
            $user = $customers[$index % $customers->count()];
            $placedAt = now()->subDays(30 - $index)->setTime(9 + ($index % 9), 15);
            $number = 'AS-'.$placedAt->format('Ymd').'-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT);

            $picked = $variants->slice(($index * 3) % max(1, $variants->count() - 3), 1 + ($index % 3));
            if ($picked->isEmpty()) {
                $picked = $variants->take(1);
            }

            $subtotal = 0.0;
            $items = [];
            foreach ($picked as $variant) {
                $quantity = 1 + (($index + $variant->id) % 2);
                $lineTotal = round((float) $variant->price * $quantity, 2);
                $subtotal += $lineTotal;
                $items[] = [
                    'variant_id' => $variant->id,
                    'product_name' => $variant->product?->name ?? 'Product',
                    'variant_name' => $variant->name,
                    'sku' => $variant->sku,
                    'quantity' => $quantity,
                    'unit_price' => $variant->price,
                    'line_total' => $lineTotal,
                    'discount_total' => 0,
                ];
            }
            $subtotal = round($subtotal, 2);

            $coupon = null;
            if ($index % 6 === 0) {
                $coupon = Coupon::where('code', 'WELCOME10')->first();
            }
            $discount = 0.0;
            if ($coupon !== null && $subtotal >= (float) $coupon->minimum_order_amount) {
                $discount = round(min($subtotal * ((float) $coupon->value / 100), (float) $coupon->maximum_discount), 2);
            }

            $zone = $zones->isNotEmpty() ? $zones[$index % $zones->count()] : null;
            $shipping = $zone !== null ? (float) $zone->fee : 2.0;
            if ($subtotal >= 50) {
                $shipping = 0.0;
            }
            $grandTotal = round($subtotal - $discount + $shipping, 2);

            $order = Order::updateOrCreate(
                ['number' => $number],
                [
                    'user_id' => $user->id,
                    'coupon_id' => $discount > 0 ? $coupon?->id : null,
                    'status' => $status,
                    'currency' => 'USD',
                    'subtotal' => $subtotal,
                    'discount_total' => $discount,
                    'shipping_total' => $shipping,
                    'tax_total' => 0,
                    'grand_total' => $grandTotal,
                    'customer_email' => $user->email,
                    'customer_phone' => $user->phone ?? '+85511000000',
                    'notes' => $index % 4 === 0 ? 'Please call before delivery.' : null,
                    'placed_at' => $placedAt,
                    'cancelled_at' => $status === 'cancelled' ? $placedAt->copy()->addHour() : null,
                    'created_at' => $placedAt,
                    'updated_at' => $placedAt,
                ],
            );

            if ($order->items()->count() === 0) {
                foreach ($items as $item) {
                    OrderItem::create($item + ['order_id' => $order->id, 'created_at' => $placedAt, 'updated_at' => $placedAt]);
                }
            }

            if ($order->addresses()->count() === 0) {
                $address = [
                    'recipient_name' => $user->name,
                    'phone' => $user->phone ?? '+85511000000',
                    'address_line_1' => 'St. 271, Sangkat Toul Tom Poung',
                    'village' => 'Toul Tom Poung',
                    'commune' => 'Toul Tom Poung',
                    'district' => 'Chamkar Mon',
                    'province' => 'Phnom Penh',
                    'postal_code' => '120101',
                    'country_code' => 'KH',
                ];
                OrderAddress::create($address + ['order_id' => $order->id, 'type' => 'shipping', 'created_at' => $placedAt]);
                OrderAddress::create($address + ['order_id' => $order->id, 'type' => 'billing', 'created_at' => $placedAt]);
            }

            if ($order->statusHistory()->count() === 0) {
                $chain = match ($status) {
                    'pending' => ['pending'],
                    'confirmed' => ['pending', 'confirmed'],
                    'processing' => ['pending', 'confirmed', 'processing'],
                    'shipped' => ['pending', 'confirmed', 'processing', 'shipped'],
                    'cancelled' => ['pending', 'cancelled'],
                    'refunded' => ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'refunded'],
                    default => ['pending', 'confirmed', 'processing', 'shipped', 'delivered'],
                };

                $previous = null;
                foreach ($chain as $step => $to) {
                    $order->statusHistory()->create([
                        'changed_by' => null,
                        'from_status' => $previous,
                        'to_status' => $to,
                        'note' => $step === 0 ? 'Order placed' : null,
                        'created_at' => $placedAt->copy()->addHours($step * 4),
                    ]);
                    $previous = $to;
                }
            }

            if ($order->payments()->count() === 0) {
                $provider = $providers[$index % count($providers)];
                $paid = in_array($status, ['confirmed', 'processing', 'shipped', 'delivered'], true);
                $paymentStatus = match (true) {
                    $status === 'refunded' => 'refunded',
                    $status === 'cancelled' => 'failed',
                    $status === 'pending' => 'pending',
                    $paid => 'paid',
                    default => 'pending',
                };

                $order->payments()->create([
                    'provider' => $provider,
                    'method' => $methods[$provider],
                    'status' => $paymentStatus,
                    'amount' => $grandTotal,
                    'currency' => 'USD',
                    'transaction_id' => 'SEED-'.strtoupper($provider).'-'.$order->id,
                    'provider_reference' => 'seed-'.$order->number,
                    'paid_at' => $paid ? $placedAt->copy()->addMinutes(20) : null,
                    'failure_reason' => $status === 'cancelled' ? 'Order cancelled' : null,
                    'created_at' => $placedAt,
                    'updated_at' => $placedAt,
                ]);
            }

            if (in_array($status, ['shipped', 'delivered'], true) && $order->deliveries()->count() === 0) {
                $delivery = $order->deliveries()->create([
                    'carrier' => $index % 2 === 0 ? 'VET Express' : 'J&T Express',
                    'tracking_number' => 'KH'.strtoupper(substr(md5($number), 0, 10)),
                    'status' => $status === 'delivered' ? 'delivered' : 'in_transit',
                    'recipient_name' => $user->name,
                    'phone' => $user->phone ?? '+85511000000',
                    'shipping_fee' => $shipping,
                    'shipped_at' => $placedAt->copy()->addDay(),
                    'delivered_at' => $status === 'delivered' ? $placedAt->copy()->addDays(2) : null,
                    'created_at' => $placedAt,
                    'updated_at' => $placedAt,
                ]);

                $delivery->events()->create(['status' => 'picked_up', 'description' => 'Parcel collected', 'location' => 'Phnom Penh', 'occurred_at' => $placedAt->copy()->addDay(), 'created_at' => $placedAt]);
                $delivery->events()->create(['status' => $status === 'delivered' ? 'delivered' : 'in_transit', 'description' => $status === 'delivered' ? 'Delivered to customer' : 'Arrived at sorting hub', 'location' => 'Phnom Penh', 'occurred_at' => $placedAt->copy()->addDays(2), 'created_at' => $placedAt]);
            }

            if ($discount > 0 && $coupon !== null && ! $coupon->redemptions()->where('order_id', $order->id)->exists()) {
                $coupon->redemptions()->create([
                    'user_id' => $user->id,
                    'order_id' => $order->id,
                    'redeemed_at' => $placedAt,
                    'created_at' => $placedAt,
                ]);
            }
        }

        Coupon::withCount('redemptions')->get()->each(function (Coupon $coupon): void {
            $coupon->update(['times_used' => $coupon->redemptions_count]);
        });
    }
}
