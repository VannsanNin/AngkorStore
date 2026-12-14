<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Http\Responses\ApiResponse;
use App\Models\Cart;
use App\Models\Coupon;
use App\Services\CartService;
use App\Services\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function __construct(
        private readonly CartService $carts,
        private readonly PricingService $pricing,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $cart = $this->carts->resolve($request, $request->user('api'));

        return $this->present($cart, $request);
    }

    public function addItem(Request $request): JsonResponse
    {
        $data = $request->validate([
            'variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $cart = $this->carts->resolve($request, $request->user('api'));
        $cart = $this->carts->addItem($cart, $data['variant_id'], $data['quantity']);

        return $this->present($cart, $request, 201);
    }

    public function updateItem(Request $request, int $itemId): JsonResponse
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'min:0', 'max:99']]);

        $cart = $this->carts->resolve($request, $request->user('api'));
        $cart = $this->carts->updateItem($cart, $itemId, $data['quantity']);

        return $this->present($cart, $request);
    }

    public function removeItem(Request $request, int $itemId): JsonResponse
    {
        $cart = $this->carts->resolve($request, $request->user('api'));
        $cart = $this->carts->removeItem($cart, $itemId);

        return $this->present($cart, $request);
    }

    public function clear(Request $request): JsonResponse
    {
        $cart = $this->carts->resolve($request, $request->user('api'));

        return $this->present($this->carts->clear($cart), $request);
    }

    public function applyCoupon(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:64']]);

        $cart = $this->carts->resolve($request, $request->user('api'));
        $cart->load('items');
        $coupon = Coupon::where('code', strtoupper($data['code']))->first();

        if ($coupon === null) {
            throw ValidationException::withMessages(['code' => ['This coupon code does not exist.']]);
        }

        $this->pricing->couponDiscount($coupon, $cart->subtotal, $request->user('api')?->id);

        $cart->update(['coupon_id' => $coupon->id]);

        return $this->present($cart->fresh($this->carts->relations()), $request);
    }

    public function removeCoupon(Request $request): JsonResponse
    {
        $cart = $this->carts->resolve($request, $request->user('api'));
        $cart->update(['coupon_id' => null]);

        return $this->present($cart->fresh($this->carts->relations()), $request);
    }

    public function merge(Request $request): JsonResponse
    {
        $data = $request->validate(['session_id' => ['required', 'string', 'max:100']]);
        $cart = $this->carts->mergeGuestCart($data['session_id'], $request->user('api'));

        return $this->present($cart, $request);
    }

    private function present(Cart $cart, Request $request, int $status = 200): JsonResponse
    {
        $cart->load($this->carts->relations());
        $zoneId = $request->filled('delivery_zone_id') ? (int) $request->query('delivery_zone_id') : null;
        $summary = $this->pricing->totals((float) $cart->subtotal, $cart->coupon, $zoneId, $request->user('api')?->id);

        return ApiResponse::success([
            'cart' => (new CartResource($cart))->resolve(),
            'summary' => $summary,
        ], status: $status);
    }
}
