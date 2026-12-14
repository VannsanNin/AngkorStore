<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Review;
use Illuminate\Database\Seeder;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        $orders = Order::where('status', 'delivered')->with(['items.variant', 'user'])->get();

        $titles = ['Great quality', 'Exactly as described', 'Fast delivery', 'Very happy', 'Good value'];
        $bodies = [
            'The product matched the photos and arrived quickly. I would buy again.',
            'Good quality for the price. Packaging was secure and tidy.',
            'Delivery was faster than expected. The item works perfectly.',
            'I have used it every day this week and it feels solid.',
            'Excellent value. Customer service answered my questions quickly.',
        ];

        $index = 0;
        foreach ($orders as $order) {
            foreach ($order->items as $item) {
                if ($item->variant === null || $order->user === null) {
                    continue;
                }

                if (Review::where('order_item_id', $item->id)->exists()) {
                    $index++;

                    continue;
                }

                Review::create([
                    'product_id' => $item->variant->product_id,
                    'variant_id' => $item->variant_id,
                    'user_id' => $order->user_id,
                    'order_item_id' => $item->id,
                    'rating' => 3 + ($index % 3),
                    'title' => $titles[$index % count($titles)],
                    'body' => $bodies[$index % count($bodies)],
                    'status' => 'approved',
                    'is_verified_purchase' => true,
                    'created_at' => $order->placed_at?->copy()->addDays(3) ?? now(),
                    'updated_at' => now(),
                ]);

                $index++;
            }
        }

        // One review waiting for moderation so the admin queue is not empty.
        $pendingItem = OrderItem::whereDoesntHave('order', fn ($query) => $query->where('status', '!=', 'delivered'))
            ->whereNotNull('variant_id')
            ->whereNotIn('id', Review::whereNotNull('order_item_id')->pluck('order_item_id'))
            ->with('variant')
            ->first();

        if ($pendingItem !== null && $pendingItem->variant !== null) {
            Review::create([
                'product_id' => $pendingItem->variant->product_id,
                'variant_id' => $pendingItem->variant_id,
                'user_id' => Order::whereKey($pendingItem->order_id)->value('user_id') ?? 1,
                'order_item_id' => $pendingItem->id,
                'rating' => 4,
                'title' => 'Awaiting moderation',
                'body' => 'This review is queued for moderation.',
                'status' => 'pending',
                'is_verified_purchase' => true,
            ]);
        }
    }
}
