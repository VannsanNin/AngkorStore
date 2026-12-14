<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        $coupons = [
            [
                'code' => 'WELCOME10',
                'description' => '10% off your first order',
                'type' => 'percentage',
                'value' => 10,
                'minimum_order_amount' => 20,
                'maximum_discount' => 20,
                'usage_limit' => 500,
                'usage_limit_per_user' => 1,
                'is_active' => true,
                'starts_at' => now()->subMonth(),
                'ends_at' => now()->addYear(),
            ],
            [
                'code' => 'SAVE5',
                'description' => '$5 off orders over $30',
                'type' => 'fixed',
                'value' => 5,
                'minimum_order_amount' => 30,
                'maximum_discount' => null,
                'usage_limit' => null,
                'usage_limit_per_user' => 3,
                'is_active' => true,
                'starts_at' => now()->subWeek(),
                'ends_at' => now()->addMonths(6),
            ],
            [
                'code' => 'KHMERNEWYEAR',
                'description' => '20% off Khmer New Year promotion',
                'type' => 'percentage',
                'value' => 20,
                'minimum_order_amount' => 50,
                'maximum_discount' => 50,
                'usage_limit' => 200,
                'usage_limit_per_user' => 1,
                'is_active' => true,
                'starts_at' => now()->subDays(3),
                'ends_at' => now()->addMonths(2),
            ],
        ];

        foreach ($coupons as $coupon) {
            Coupon::updateOrCreate(['code' => $coupon['code']], $coupon);
        }
    }
}
