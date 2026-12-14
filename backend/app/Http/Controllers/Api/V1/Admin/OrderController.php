<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Http\Responses\ApiResponse;
use App\Models\Order;
use App\Services\AuditLogger;
use App\Services\OrderService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orders,
        private readonly AuditLogger $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $orders = Order::with(['items', 'addresses', 'latestPayment', 'deliveries'])
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->when($request->query('q'), fn ($query, $term) => $query->where(fn ($inner) => $inner
                ->where('number', 'like', "%{$term}%")
                ->orWhere('customer_email', 'like', "%{$term}%")
                ->orWhere('customer_phone', 'like', "%{$term}%")))
            ->latest()
            ->paginate(min(max((int) $request->query('per_page', 20), 1), 100));

        return ApiResponse::paginated($orders, fn (Order $order) => (new OrderResource($order))->resolve());
    }

    public function show(int $orderId): JsonResponse
    {
        $order = Order::with(['items', 'addresses', 'payments', 'deliveries.events', 'statusHistory', 'user'])->findOrFail($orderId);

        return ApiResponse::success((new OrderResource($order))->resolve());
    }

    public function updateStatus(Request $request, int $orderId): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:confirmed,processing,shipped,delivered,cancelled,refunded'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $order = Order::findOrFail($orderId);
        $order = $this->orders->transition($order, $data['status'], $request->user()->id, $data['note'] ?? null);
        $this->audit->log('order.status_changed', $order, ['status' => $data['status']], $request);

        return ApiResponse::success((new OrderResource($order->load(['items', 'addresses', 'latestPayment', 'deliveries', 'statusHistory'])))->resolve());
    }

    public function updateDelivery(Request $request, int $orderId): JsonResponse
    {
        $data = $request->validate([
            'carrier' => ['nullable', 'string', 'max:120'],
            'tracking_number' => ['nullable', 'string', 'max:120'],
            'status' => ['required', 'in:pending,assigned,picked_up,in_transit,out_for_delivery,delivered,failed,returned'],
            'description' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:190'],
        ]);

        $order = Order::findOrFail($orderId);
        $delivery = $order->deliveries()->first();

        if ($delivery === null) {
            $shipping = $order->addresses()->where('type', 'shipping')->first();
            $delivery = $order->deliveries()->create([
                'carrier' => $data['carrier'] ?? 'AngkorStore Delivery',
                'tracking_number' => $data['tracking_number'] ?? null,
                'status' => $data['status'],
                'recipient_name' => $shipping?->recipient_name ?? 'Customer',
                'phone' => $shipping?->phone ?? $order->customer_phone,
                'shipping_fee' => $order->shipping_total,
                'shipped_at' => in_array($data['status'], ['picked_up', 'in_transit', 'out_for_delivery', 'delivered'], true) ? now() : null,
                'delivered_at' => $data['status'] === 'delivered' ? now() : null,
            ]);
        } else {
            $delivery->update([
                'carrier' => $data['carrier'] ?? $delivery->carrier,
                'tracking_number' => $data['tracking_number'] ?? $delivery->tracking_number,
                'status' => $data['status'],
                'shipped_at' => $delivery->shipped_at ?? (in_array($data['status'], ['picked_up', 'in_transit', 'out_for_delivery', 'delivered'], true) ? now() : null),
                'delivered_at' => $data['status'] === 'delivered' ? now() : $delivery->delivered_at,
            ]);
        }

        $delivery->events()->create([
            'status' => $data['status'],
            'description' => $data['description'] ?? null,
            'location' => $data['location'] ?? null,
            'occurred_at' => now(),
            'created_at' => now(),
        ]);

        $this->audit->log('order.delivery_updated', $order, ['status' => $data['status']], $request);

        return ApiResponse::success(['status' => $delivery->status, 'tracking_number' => $delivery->tracking_number]);
    }

    public function invoice(int $orderId): Response
    {
        $order = $this->invoiceOrder($orderId);
        $pdf = Pdf::loadView('pdf.invoice', ['order' => $order]);

        return $pdf->download("invoice-{$order->number}.pdf");
    }

    public function packingSlip(int $orderId): Response
    {
        $order = $this->invoiceOrder($orderId);
        $pdf = Pdf::loadView('pdf.packing-slip', ['order' => $order]);

        return $pdf->download("packing-slip-{$order->number}.pdf");
    }

    public function exportCsv(Request $request): Response
    {
        $orders = Order::with('items')->orderBy('id')->get();

        return response()->streamDownload(function () use ($orders): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['number', 'status', 'customer_email', 'customer_phone', 'currency', 'subtotal', 'discount', 'shipping', 'tax', 'grand_total', 'placed_at']);
            foreach ($orders as $order) {
                fputcsv($out, [
                    $order->number,
                    $order->status,
                    $order->customer_email,
                    $order->customer_phone,
                    $order->currency,
                    $order->subtotal,
                    $order->discount_total,
                    $order->shipping_total,
                    $order->tax_total,
                    $order->grand_total,
                    $order->placed_at,
                ]);
            }
            fclose($out);
        }, 'orders-'.now()->format('Ymd').'.csv', ['Content-Type' => 'text/csv']);
    }

    private function invoiceOrder(int $orderId): Order
    {
        return Order::with(['items', 'addresses', 'payments', 'user'])->findOrFail($orderId);
    }
}
