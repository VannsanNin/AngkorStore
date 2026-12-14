<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\ProductVariant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_a_signed_khqr_webhook_marks_the_payment_paid_and_commits_stock(): void
    {
        [$order, $payment, $variant] = $this->placeOrder('khqr', quantity: 2, stock: 10, price: 30.0);

        $this->assertSame(2, $variant->stockItem->fresh()->quantity_reserved);

        $response = $this->signedWebhook('khqr', [
            'order_number' => $order->number,
            'transaction_id' => 'KHQR-TXN-1',
            'status' => 'paid',
            'amount' => 60,
            'reference' => 'ref-1',
        ]);

        $response->assertOk()->assertJsonPath('data.status', 'paid');

        $payment->refresh();
        $this->assertSame('paid', $payment->status);
        $this->assertNotNull($payment->paid_at);

        $order->refresh();
        $this->assertSame('confirmed', $order->status);

        $stock = $variant->stockItem->fresh();
        $this->assertSame(8, $stock->quantity_on_hand);
        $this->assertSame(0, $stock->quantity_reserved);
    }

    public function test_a_webhook_with_an_invalid_signature_is_rejected(): void
    {
        [$order, $payment] = $this->placeOrder('khqr', quantity: 1);

        $payload = json_encode([
            'order_number' => $order->number,
            'transaction_id' => 'KHQR-TXN-BAD',
            'status' => 'paid',
        ]);

        $this->call(
            'POST',
            '/api/v1/payments/webhook/khqr',
            [],
            [],
            [],
            ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_X_PAYMENT_SIGNATURE' => 'not-a-valid-signature'],
            $payload,
        )->assertStatus(422);

        $this->assertSame('pending', $payment->fresh()->status);
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_a_repeated_webhook_transaction_is_idempotent(): void
    {
        [$order, $payment, $variant] = $this->placeOrder('khqr', quantity: 2, stock: 10, price: 30.0);

        $payload = [
            'order_number' => $order->number,
            'transaction_id' => 'KHQR-TXN-REPEAT',
            'status' => 'paid',
            'amount' => 60,
        ];

        $this->signedWebhook('khqr', $payload)->assertOk();
        $firstState = $variant->stockItem->fresh();

        $this->signedWebhook('khqr', $payload)->assertOk();

        $secondState = $variant->stockItem->fresh();
        $this->assertSame($firstState->quantity_on_hand, $secondState->quantity_on_hand);
        $this->assertSame($firstState->quantity_reserved, $secondState->quantity_reserved);
        $this->assertSame(1, Payment::where('order_id', $order->id)->where('status', 'paid')->count());
    }

    public function test_a_failed_webhook_marks_the_payment_failed_without_committing_stock(): void
    {
        [$order, $payment, $variant] = $this->placeOrder('khqr', quantity: 2, stock: 10);

        $this->signedWebhook('khqr', [
            'order_number' => $order->number,
            'transaction_id' => 'KHQR-TXN-FAILED',
            'status' => 'failed',
            'reference' => 'declined by bank',
        ])->assertOk();

        $this->assertSame('failed', $payment->fresh()->status);
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertSame(10, $variant->stockItem->fresh()->quantity_on_hand);
    }

    public function test_sandbox_simulation_marks_a_pending_payment_paid(): void
    {
        [$order, $payment] = $this->placeOrder('khqr', quantity: 1);

        $this->postJson("/api/v1/payments/{$payment->id}/simulate")
            ->assertOk()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.order_number', $order->number);

        $this->assertSame('confirmed', $order->fresh()->status);
        $this->assertSame('paid', $payment->fresh()->status);
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function signedWebhook(string $provider, array $payload)
    {
        $json = json_encode($payload, JSON_UNESCAPED_SLASHES);
        $signature = hash_hmac('sha256', $json, (string) config('services.payments.webhook_secret'));

        return $this->call(
            'POST',
            "/api/v1/payments/webhook/{$provider}",
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_X_PAYMENT_SIGNATURE' => $signature,
            ],
            $json,
        );
    }

    /**
     * @return array{0: Order, 1: Payment, 2: ProductVariant}
     */
    private function placeOrder(string $provider, int $quantity = 1, int $stock = 10, float $price = 25.0): array
    {
        $user = $this->createUserWithRole('customer');
        $token = $this->tokenFor($user);
        $variant = $this->variantOf($this->createProduct(stock: $stock, price: $price));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => $quantity])
            ->assertCreated();

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/v1/checkout/place', [
                'customer_email' => 'payer@example.com',
                'customer_phone' => '+85512345678',
                'payment_provider' => $provider,
                'shipping' => [
                    'recipient_name' => 'Payment Tester',
                    'phone' => '+85512345678',
                    'address_line_1' => '123 Street 271',
                    'province' => 'Phnom Penh',
                ],
            ])
            ->assertCreated();

        $order = Order::where('number', $response->json('data.order.number'))->firstOrFail();
        $payment = Payment::findOrFail($response->json('data.payment.id'));

        return [$order, $payment, $variant];
    }
}
