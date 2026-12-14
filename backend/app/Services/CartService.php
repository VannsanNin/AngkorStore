<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CartService
{
    public function resolve(Request $request, ?User $user = null): Cart
    {
        if ($user !== null) {
            return Cart::firstOrCreate(
                ['user_id' => $user->id, 'status' => 'active'],
                ['currency' => 'USD', 'expires_at' => now()->addDays(30)],
            );
        }

        $sessionId = $request->header('X-Cart-Session') ?: $request->input('session_id');

        if (! is_string($sessionId) || $sessionId === '') {
            throw ValidationException::withMessages(['session_id' => ['A cart session id is required for guest carts.']]);
        }

        return Cart::firstOrCreate(
            ['session_id' => $sessionId, 'user_id' => null, 'status' => 'active'],
            ['currency' => 'USD', 'expires_at' => now()->addDays(30)],
        );
    }

    public function mergeGuestCart(string $sessionId, User $user): Cart
    {
        $guest = Cart::where('session_id', $sessionId)->whereNull('user_id')->where('status', 'active')->first();
        $cart = $this->resolve(request(), $user);

        if ($guest !== null && $guest->id !== $cart->id) {
            foreach ($guest->items as $item) {
                $existing = $cart->items()->where('variant_id', $item->variant_id)->first();
                if ($existing !== null) {
                    $existing->increment('quantity', $item->quantity);
                } else {
                    $cart->items()->create([
                        'variant_id' => $item->variant_id,
                        'quantity' => $item->quantity,
                        'unit_price' => $item->unit_price,
                    ]);
                }
            }
            $guest->items()->delete();
            $guest->update(['status' => 'converted']);
        }

        return $cart->fresh(['items.variant.product.images', 'coupon']);
    }

    public function addItem(Cart $cart, int $variantId, int $quantity): Cart
    {
        $variant = ProductVariant::with('stockItem', 'product')->findOrFail($variantId);

        if (! $variant->is_active || $variant->product === null || $variant->product->status !== 'active') {
            throw ValidationException::withMessages(['variant_id' => ['This product is not available.']]);
        }

        $available = $variant->available_stock;
        $existing = $cart->items()->where('variant_id', $variant->id)->first();
        $newQuantity = ($existing?->quantity ?? 0) + $quantity;

        if ($newQuantity > $available) {
            throw ValidationException::withMessages([
                'quantity' => ["Only {$available} unit(s) of {$variant->sku} are available."],
            ]);
        }

        if ($existing !== null) {
            $existing->update(['quantity' => $newQuantity, 'unit_price' => $variant->price]);
        } else {
            $cart->items()->create([
                'variant_id' => $variant->id,
                'quantity' => $quantity,
                'unit_price' => $variant->price,
            ]);
        }

        return $cart->fresh($this->relations());
    }

    public function updateItem(Cart $cart, int $itemId, int $quantity): Cart
    {
        $item = $cart->items()->with('variant.stockItem')->findOrFail($itemId);

        if ($quantity < 1) {
            $item->delete();

            return $cart->fresh($this->relations());
        }

        $available = $item->variant?->available_stock ?? 0;

        if ($quantity > $available) {
            throw ValidationException::withMessages(['quantity' => ["Only {$available} unit(s) available."]]);
        }

        $item->update(['quantity' => $quantity]);

        return $cart->fresh($this->relations());
    }

    public function removeItem(Cart $cart, int $itemId): Cart
    {
        $cart->items()->where('id', $itemId)->delete();

        return $cart->fresh($this->relations());
    }

    public function clear(Cart $cart): Cart
    {
        $cart->items()->delete();
        $cart->update(['coupon_id' => null]);

        return $cart->fresh($this->relations());
    }

    /** @return array<int, string> */
    public function relations(): array
    {
        return ['coupon', 'items.variant.stockItem', 'items.variant.product.images'];
    }
}
