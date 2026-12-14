<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\StoreSetting;
use App\Services\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class PricingTest extends TestCase
{
    use RefreshDatabase;

    public function test_percentage_coupon_is_capped_by_maximum_discount(): void
    {
        $coupon = Coupon::create([
            'code' => 'TEN',
            'type' => 'percentage',
            'value' => 10,
            'maximum_discount' => 15,
            'is_active' => true,
        ]);

        $totals = app(PricingService::class)->totals(100, $coupon);

        $this->assertSame(10.0, $totals['discount']);
    }

    public function test_fixed_coupon_never_exceeds_subtotal(): void
    {
        StoreSetting::set('default_shipping_fee', '0');
        StoreSetting::set('free_shipping_threshold', '0');

        $coupon = Coupon::create([
            'code' => 'BIG',
            'type' => 'fixed',
            'value' => 50,
            'is_active' => true,
        ]);

        $totals = app(PricingService::class)->totals(20, $coupon);

        $this->assertSame(20.0, $totals['discount']);
        $this->assertSame(0.0, $totals['total']);
    }

    public function test_tax_and_free_shipping_are_applied_to_the_total(): void
    {
        StoreSetting::set('tax_rate', '10');
        StoreSetting::set('free_shipping_threshold', '50');
        StoreSetting::set('default_shipping_fee', '2');

        $totals = app(PricingService::class)->totals(60);

        $this->assertSame(0.0, $totals['shipping']);
        $this->assertSame(6.0, $totals['tax']);
        $this->assertSame(66.0, $totals['total']);
    }

    public function test_shipping_fee_applies_below_the_free_threshold(): void
    {
        StoreSetting::set('tax_rate', '0');
        StoreSetting::set('free_shipping_threshold', '50');
        StoreSetting::set('default_shipping_fee', '3');

        $totals = app(PricingService::class)->totals(20);

        $this->assertSame(3.0, $totals['shipping']);
        $this->assertSame(23.0, $totals['total']);
    }

    public function test_coupon_below_minimum_order_throws_a_validation_error(): void
    {
        $coupon = Coupon::create([
            'code' => 'MIN50',
            'type' => 'fixed',
            'value' => 5,
            'minimum_order_amount' => 50,
            'is_active' => true,
        ]);

        $this->expectException(ValidationException::class);

        app(PricingService::class)->totals(10, $coupon);
    }
}
