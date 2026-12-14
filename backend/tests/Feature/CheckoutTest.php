<?php

namespace Tests\Feature;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_a_cod_order_is_created_and_stock_is_reserved(): void
    {
        $user = $this->createUserWithRole('customer');
        $token = $this->tokenFor($user);
        $variant = $this->variantOf($this->createProduct(price: 40.0, stock: 10));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 3])
            ->assertCreated();

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/checkout/place', $this->payload($variant->id, 'cod'));

        $response->assertCreated()
            ->assertJsonPath('data.order.status', 'pending')
            ->assertJsonPath('data.order.subtotal', 120)
            ->assertJsonPath('data.payment.provider', 'cod');

        $this->assertDatabaseHas('orders', ['number' => $response->json('data.order.number'), 'status' => 'pending']);
        $this->assertSame(3, $variant->stockItem->fresh()->quantity_reserved);
        $this->assertDatabaseHas('order_items', ['variant_id' => $variant->id, 'quantity' => 3]);
    }

    public function test_checkout_fails_when_stock_is_no_longer_available(): void
    {
        $user = $this->createUserWithRole('customer');
        $token = $this->tokenFor($user);
        $variant = $this->variantOf($this->createProduct(stock: 5));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 4])
            ->assertCreated();

        $variant->stockItem->update(['quantity_on_hand' => 1]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/checkout/place', $this->payload($variant->id, 'cod'))
            ->assertStatus(422);

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_cancelling_an_unpaid_order_releases_reserved_stock(): void
    {
        $user = $this->createUserWithRole('customer');
        $token = $this->tokenFor($user);
        $variant = $this->variantOf($this->createProduct(stock: 8));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 2])->assertCreated();

        $number = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/checkout/place', $this->payload($variant->id, 'cod'))
            ->json('data.order.number');

        $this->assertSame(2, $variant->stockItem->fresh()->quantity_reserved);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/orders/{$number}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(0, $variant->stockItem->fresh()->quantity_reserved);
        $this->assertSame('cancelled', Order::where('number', $number)->value('status'));
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(int $variantId, string $provider): array
    {
        return [
            'customer_email' => 'checkout@example.com',
            'customer_phone' => '+85512345678',
            'payment_provider' => $provider,
            'delivery_zone_id' => null,
            'shipping' => [
                'recipient_name' => 'Checkout Tester',
                'phone' => '+85512345678',
                'address_line_1' => '123 Street 271',
                'province' => 'Phnom Penh',
            ],
        ];
    }
}
