<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\DeliveryZone;
use App\Models\StoreSetting;
use Illuminate\Validation\ValidationException;

class PricingService
{
    public function couponDiscount(?Coupon $coupon, float $subtotal, ?int $userId = null): float
    {
        if ($coupon === null) {
            return 0.0;
        }

        if (! $coupon->isCurrentlyValid()) {
            throw ValidationException::withMessages(['coupon' => ['This coupon is not valid or has expired.']]);
        }

        if ($coupon->minimum_order_amount !== null && $subtotal < (float) $coupon->minimum_order_amount) {
            throw ValidationException::withMessages(['coupon' => ['The order does not meet the minimum amount for this coupon.']]);
        }

        if ($userId !== null && $coupon->usage_limit_per_user !== null) {
            $used = $coupon->redemptions()->where('user_id', $userId)->count();

            if ($used >= $coupon->usage_limit_per_user) {
                throw ValidationException::withMessages(['coupon' => ['You have already used this coupon the maximum number of times.']]);
            }
        }

        $discount = $coupon->type === 'percentage'
            ? $subtotal * ((float) $coupon->value / 100)
            : (float) $coupon->value;

        if ($coupon->maximum_discount !== null) {
            $discount = min($discount, (float) $coupon->maximum_discount);
        }

        return round(min($discount, $subtotal), 2);
    }

    public function shippingFee(?int $zoneId = null, ?float $subtotal = null): float
    {
        $freeThreshold = (float) StoreSetting::get('free_shipping_threshold', '50');

        if ($freeThreshold > 0 && $subtotal !== null && $subtotal >= $freeThreshold) {
            return 0.0;
        }

        if ($zoneId !== null) {
            $zone = DeliveryZone::find($zoneId);

            if ($zone !== null && $zone->is_active) {
                return (float) $zone->fee;
            }
        }

        return (float) StoreSetting::get('default_shipping_fee', '2.00');
    }

    public function taxRate(): float
    {
        return (float) StoreSetting::get('tax_rate', '0');
    }

    /**
     * @return array{subtotal: float, discount: float, shipping: float, tax: float, total: float}
     */
    public function totals(float $subtotal, ?Coupon $coupon = null, ?int $zoneId = null, ?int $userId = null): array
    {
        $discount = $this->couponDiscount($coupon, $subtotal, $userId);
        $taxable = max(0, $subtotal - $discount);
        $shipping = $this->shippingFee($zoneId, $subtotal);
        $tax = round($taxable * ($this->taxRate() / 100), 2);
        $total = round($taxable + $shipping + $tax, 2);

        return [
            'subtotal' => round($subtotal, 2),
            'discount' => $discount,
            'shipping' => $shipping,
            'tax' => $tax,
            'total' => $total,
        ];
    }
}
