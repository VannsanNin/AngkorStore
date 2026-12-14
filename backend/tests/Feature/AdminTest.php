<?php

namespace Tests\Feature;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_customers_cannot_access_the_admin_area(): void
    {
        $customer = $this->createUserWithRole('customer');
        $token = $this->tokenFor($customer);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/admin/dashboard')
            ->assertForbidden()
            ->assertJsonPath('error.code', 'FORBIDDEN');
    }

    public function test_guests_are_rejected_from_the_admin_area(): void
    {
        $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();
    }

    public function test_an_admin_can_load_the_dashboard(): void
    {
        $admin = $this->createUserWithRole('admin');
        $token = $this->tokenFor($admin);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonStructure(['data' => ['stats' => ['revenue', 'orders', 'customers', 'products'], 'top_products', 'sales_by_day', 'recent_orders']]);
    }

    public function test_an_admin_can_create_a_product_with_variants(): void
    {
        $admin = $this->createUserWithRole('admin');
        $token = $this->tokenFor($admin);

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/admin/products', [
                'name' => 'Admin Created Product',
                'slug' => 'admin-created-product',
                'status' => 'active',
                'short_description' => 'Created from the admin API.',
                'variants' => [
                    [
                        'sku' => 'ADM-001',
                        'name' => 'Default',
                        'price' => 19.99,
                        'stock' => 12,
                    ],
                ],
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.slug', 'admin-created-product')
            ->assertJsonPath('data.variants.0.sku', 'ADM-001');

        $this->assertDatabaseHas('products', ['slug' => 'admin-created-product', 'status' => 'active']);
        $this->assertDatabaseHas('stock_items', ['quantity_on_hand' => 12]);
    }

    public function test_an_admin_can_move_an_order_through_the_lifecycle(): void
    {
        $admin = $this->createUserWithRole('admin');
        $token = $this->tokenFor($admin);
        $order = $this->makeOrder();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'confirmed', 'note' => 'Verified by phone'])
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'processing'])
            ->assertOk()
            ->assertJsonPath('data.status', 'processing');

        $this->assertDatabaseHas('order_status_history', ['order_id' => $order->id, 'to_status' => 'processing']);
    }

    public function test_an_invalid_order_status_transition_is_rejected(): void
    {
        $admin = $this->createUserWithRole('admin');
        $token = $this->tokenFor($admin);
        $order = $this->makeOrder();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/admin/orders/{$order->id}/status", ['status' => 'shipped'])
            ->assertStatus(422);
    }

    public function test_stock_can_be_adjusted_from_the_admin_api(): void
    {
        $admin = $this->createUserWithRole('admin');
        $token = $this->tokenFor($admin);
        $variant = $this->variantOf($this->createProduct(stock: 5));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/admin/variants/{$variant->id}/stock", ['quantity' => 4, 'note' => 'Restock'])
            ->assertOk()
            ->assertJsonPath('data.on_hand', 9);

        $this->assertSame(9, $variant->stockItem->fresh()->quantity_on_hand);
    }

    private function makeOrder(): Order
    {
        $user = $this->createUserWithRole('customer');
        $customerToken = $this->tokenFor($user);
        $variant = $this->variantOf($this->createProduct(stock: 10));

        $this->withHeader('Authorization', "Bearer {$customerToken}")
            ->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 1])
            ->assertCreated();

        $number = $this->withHeader('Authorization', "Bearer {$customerToken}")
            ->postJson('/api/v1/checkout/place', [
                'customer_email' => $user->email,
                'customer_phone' => '+85512345678',
                'payment_provider' => 'cod',
                'shipping' => [
                    'recipient_name' => $user->name,
                    'phone' => '+85512345678',
                    'address_line_1' => '123 Street 271',
                    'province' => 'Phnom Penh',
                ],
            ])
            ->assertCreated()
            ->json('data.order.number');

        $this->app['auth']->forgetGuards();

        return Order::where('number', $number)->firstOrFail();
    }
}
