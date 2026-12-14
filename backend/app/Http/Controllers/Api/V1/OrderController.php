<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Http\Responses\ApiResponse;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    public function index(Request $request): JsonResponse
    {
        $orders = Order::where('user_id', $request->user()->id)
            ->with(['items', 'addresses', 'latestPayment', 'deliveries'])
            ->latest()
            ->paginate(min(max((int) $request->query('per_page', 10), 1), 50));

        return ApiResponse::paginated($orders, fn (Order $order) => (new OrderResource($order))->resolve());
    }

    public function show(Request $request, string $number): JsonResponse
    {
        $order = Order::where('number', $number)
            ->where('user_id', $request->user()->id)
            ->with(['items', 'addresses', 'latestPayment', 'deliveries', 'statusHistory'])
            ->first();

        if ($order === null) {
            throw new NotFoundHttpException('Order not found.');
        }

        return ApiResponse::success((new OrderResource($order))->resolve());
    }

    public function cancel(Request $request, string $number): JsonResponse
    {
        $order = Order::where('number', $number)->where('user_id', $request->user()->id)->firstOrFail();
        $order = $this->orders->cancel($order, $request->user()->id, 'Cancelled by customer');

        return ApiResponse::success((new OrderResource($order->load(['items', 'addresses', 'latestPayment', 'deliveries', 'statusHistory'])))->resolve());
    }

    public function track(string $number): JsonResponse
    {
        $order = Order::where('number', $number)
            ->with(['items', 'deliveries.events', 'statusHistory'])
            ->first();

        if ($order === null) {
            throw new NotFoundHttpException('Order not found.');
        }

        return ApiResponse::success([
            'number' => $order->number,
            'status' => $order->status,
            'placed_at' => $order->placed_at?->toIso8601String(),
            'items' => $order->items->map(fn ($item) => [
                'product_name' => $item->product_name,
                'quantity' => $item->quantity,
            ])->values(),
            'status_history' => $order->statusHistory->map(fn ($history) => [
                'to_status' => $history->to_status,
                'created_at' => $history->created_at?->toIso8601String(),
            ])->values(),
            'delivery' => $order->deliveries->first()?->only(['carrier', 'tracking_number', 'status']),
        ]);
    }
}
