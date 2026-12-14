<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

/**
 * A single end-to-end journey across every layer of the store: a shopper
 * registers, browses the catalogue, builds a cart, applies a coupon, checks
 * out with KHQR, pays through the sandbox, and an admin fulfils the order.
 */
class EndToEndJourneyTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_a_shopper_can_browse_checkout_pay_and_receive_an_order(): void
    {
        $product = $this->createProduct(
            overrides: ['name' => 'Handwoven Silk Scarf', 'slug' => 'handwoven-silk-scarf'],
            stock: 10,
            price: 50.0,
        );
        $variant = $this->variantOf($product);

        Coupon::create([
            'code' => 'WELCOME10',
            'type' => 'percentage',
            'value' => 10,
            'is_active' => true,
        ]);

        // 1. A new shopper registers and receives an API token.
        $registration = $this->postJson('/api/v1/auth/register', [
            'name' => 'Sokha Dara',
            'email' => 'sokha@example.com',
            'phone' => '+85512345678',
            'password' => 'secret-password',
        ])->assertCreated();

        $customerToken = $registration->json('data.token');
        $customerAuth = ['Authorization' => "Bearer {$customerToken}"];

        // 2. The catalogue exposes the product on search and detail endpoints.
        $this->getJson('/api/v1/products?q=silk')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'handwoven-silk-scarf');

        $this->getJson('/api/v1/products/handwoven-silk-scarf')
            ->assertOk()
            ->assertJsonPath('data.product.name', 'Handwoven Silk Scarf');

        // 3. The shopper adds items and applies a coupon.
        $this->withHeaders($customerAuth)
            ->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 2])
            ->assertCreated();

        $this->withHeaders($customerAuth)
            ->postJson('/api/v1/cart/coupon', ['code' => 'WELCOME10'])
            ->assertOk()
            ->assertJsonPath('data.summary.discount', 10);

        // 4. Checkout options advertise the payment and delivery choices.
        $this->getJson('/api/v1/checkout/options')
            ->assertOk()
            ->assertJsonPath('data.payment_methods.0.provider', 'cod');

        // 5. The order is placed with KHQR and stock is reserved.
        $placed = $this->withHeaders($customerAuth)
            ->postJson('/api/v1/checkout/place', [
                'customer_email' => 'sokha@example.com',
                'customer_phone' => '+85512345678',
                'payment_provider' => 'khqr',
                'shipping' => [
                    'recipient_name' => 'Sokha Dara',
                    'phone' => '+85512345678',
                    'address_line_1' => '123 Street 271',
                    'province' => 'Phnom Penh',
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('data.order.status', 'pending')
            ->assertJsonPath('data.payment.provider', 'khqr')
            ->assertJsonPath('data.order.discount_total', 10);

        $orderNumber = $placed->json('data.order.number');
        $paymentId = $placed->json('data.payment.id');

        $this->assertSame(2, $variant->stockItem->fresh()->quantity_reserved);

        // 6. The sandbox confirms payment and commits the stock.
        $this->postJson("/api/v1/payments/{$paymentId}/simulate")
            ->assertOk()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.order_number', $orderNumber);

        $this->assertSame(8, $variant->stockItem->fresh()->quantity_on_hand);
        $this->assertSame(0, $variant->stockItem->fresh()->quantity_reserved);

        // 7. The shopper sees the paid, confirmed order in their account.
        $this->withHeaders($customerAuth)
            ->getJson("/api/v1/orders/{$orderNumber}")
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.payment.status', 'paid');

        // 8. An administrator signs in and fulfils the order.
        $admin = $this->createUserWithRole('admin');

        $adminToken = $this->postJson('/api/v1/auth/login', [
            'email' => $admin->email,
            'password' => 'password',
        ])->assertOk()->json('data.token');

        // The guard caches the previously authenticated customer between test
        // requests; forget it so the admin bearer token is resolved fresh.
        $this->app['auth']->forgetGuards();

        $adminAuth = ['Authorization' => "Bearer {$adminToken}"];
        $orderId = Order::where('number', $orderNumber)->value('id');

        $this->withHeaders($adminAuth)
            ->getJson("/api/v1/admin/orders?q={$orderNumber}")
            ->assertOk()
            ->assertJsonPath('data.0.number', $orderNumber);

        foreach (['processing', 'shipped', 'delivered'] as $status) {
            $this->withHeaders($adminAuth)
                ->patchJson("/api/v1/admin/orders/{$orderId}/status", ['status' => $status])
                ->assertOk()
                ->assertJsonPath('data.status', $status);
        }

        // 9. The invoice renders as a PDF for the fulfilled order.
        $invoice = $this->withHeaders($adminAuth)
            ->get("/api/v1/admin/orders/{$orderId}/invoice")
            ->assertOk();

        $this->assertSame('application/pdf', $invoice->headers->get('content-type'));

        $order = Order::where('number', $orderNumber)->with('items')->firstOrFail();
        $this->assertSame('delivered', $order->status);
        $this->assertSame(2, $order->items->sum('quantity'));
        $this->assertNotNull($order->statusHistory()->where('to_status', 'delivered')->first());
    }
}
