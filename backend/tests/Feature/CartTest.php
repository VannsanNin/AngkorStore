<?php

namespace Tests\Feature;

use App\Models\Coupon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

class CartTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_guest_cart_requires_a_session_id(): void
    {
        $variant = $this->variantOf($this->createProduct());

        $this->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 1])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED');
    }

    public function test_guest_can_add_update_and_remove_items(): void
    {
        $variant = $this->variantOf($this->createProduct(price: 25.0, stock: 10));
        $headers = ['X-Cart-Session' => 'guest-session-1'];

        $this->withHeaders($headers)->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 2])
            ->assertCreated()
            ->assertJsonPath('data.cart.item_count', 2)
            ->assertJsonPath('data.summary.subtotal', 50);

        $itemId = $this->withHeaders($headers)->getJson('/api/v1/cart')->json('data.cart.items.0.id');

        $this->withHeaders($headers)->patchJson("/api/v1/cart/items/{$itemId}", ['quantity' => 1])
            ->assertOk()
            ->assertJsonPath('data.cart.item_count', 1);

        $this->withHeaders($headers)->deleteJson("/api/v1/cart/items/{$itemId}")
            ->assertOk()
            ->assertJsonPath('data.cart.item_count', 0);
    }

    public function test_member_cart_is_not_shared_with_guests(): void
    {
        $user = $this->createUserWithRole('customer');
        $token = $this->tokenFor($user);
        $variant = $this->variantOf($this->createProduct(stock: 5));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 2])
            ->assertCreated()
            ->assertJsonPath('data.cart.item_count', 2);

        $this->flushHeaders();
        $this->app['auth']->forgetGuards();

        $this->withHeaders(['X-Cart-Session' => 'another-guest'])
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.cart.item_count', 0);
    }

    public function test_a_valid_coupon_is_applied_to_the_cart_summary(): void
    {
        Coupon::create(['code' => 'SAVE10', 'type' => 'percentage', 'value' => 10, 'is_active' => true]);
        $variant = $this->variantOf($this->createProduct(price: 100.0, stock: 5));
        $headers = ['X-Cart-Session' => 'coupon-session'];

        $this->withHeaders($headers)->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 1])->assertCreated();

        $this->withHeaders($headers)->postJson('/api/v1/cart/coupon', ['code' => 'save10'])
            ->assertOk()
            ->assertJsonPath('data.summary.discount', 10);
    }

    public function test_an_unknown_coupon_is_rejected(): void
    {
        $variant = $this->variantOf($this->createProduct(stock: 5));
        $headers = ['X-Cart-Session' => 'bad-coupon-session'];

        $this->withHeaders($headers)->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 1])->assertCreated();

        $this->withHeaders($headers)->postJson('/api/v1/cart/coupon', ['code' => 'NOPE'])
            ->assertStatus(422);
    }
}
