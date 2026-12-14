<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Http\Responses\ApiResponse;
use App\Models\DeliveryZone;
use App\Services\CartService;
use App\Services\OrderService;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly CartService $carts,
        private readonly OrderService $orders,
    ) {}

    public function options(): JsonResponse
    {
        return ApiResponse::success([
            'payment_methods' => PaymentService::providers(),
            'delivery_zones' => DeliveryZone::where('is_active', true)->orderBy('sort_order')->get(),
            'currencies' => ['USD', 'KHR'],
        ]);
    }

    public function place(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_email' => ['nullable', 'email', 'max:190'],
            'customer_phone' => ['required', 'string', 'max:32'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'currency' => ['nullable', 'in:USD,KHR'],
            'delivery_zone_id' => ['nullable', 'integer', 'exists:delivery_zones,id'],
            'payment_provider' => ['required', 'in:cod,khqr,aba_payway,wing'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'shipping' => ['required', 'array'],
            'shipping.recipient_name' => ['required', 'string', 'max:120'],
            'shipping.phone' => ['required', 'string', 'max:32'],
            'shipping.address_line_1' => ['required', 'string', 'max:190'],
            'shipping.address_line_2' => ['nullable', 'string', 'max:190'],
            'shipping.village' => ['nullable', 'string', 'max:120'],
            'shipping.commune' => ['nullable', 'string', 'max:120'],
            'shipping.district' => ['nullable', 'string', 'max:120'],
            'shipping.province' => ['required', 'string', 'max:120'],
            'shipping.postal_code' => ['nullable', 'string', 'max:16'],
            'shipping.country_code' => ['nullable', 'string', 'size:2'],
            'billing' => ['nullable', 'array'],
        ]);

        $cart = $this->carts->resolve($request, $request->user('api'));
        $result = $this->orders->place($cart, $data, $request->user('api'));

        return ApiResponse::success([
            'order' => (new OrderResource($result['order']))->resolve(),
            'payment' => [
                'id' => $result['payment']->id,
                'provider' => $result['payment']->provider,
                'method' => $result['payment']->method,
                'status' => $result['payment']->status,
                'amount' => (float) $result['payment']->amount,
                'currency' => $result['payment']->currency,
            ],
            'instructions' => $result['instructions'],
        ], status: 201);
    }
}
