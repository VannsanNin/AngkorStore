<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\ContactMessage;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Review;
use App\Models\StockItem;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $revenueStatuses = ['confirmed', 'processing', 'shipped', 'delivered'];
        $revenue = (float) Order::whereIn('status', $revenueStatuses)->sum('grand_total');
        $ordersCount = Order::count();
        $customersCount = User::where('status', 'active')->count();
        $lowStock = StockItem::whereColumn('quantity_on_hand', '<=', 'low_stock_threshold')->count();
        $pendingReviews = Review::where('status', 'pending')->count();
        $newMessages = ContactMessage::where('status', 'new')->count();

        $topProducts = OrderItem::query()
            ->select('sku', DB::raw('MAX(product_name) as product_name'), DB::raw('SUM(quantity) as units'), DB::raw('SUM(line_total) as revenue'))
            ->groupBy('sku')
            ->orderByDesc('units')
            ->limit(5)
            ->get();

        $salesByDay = Order::query()
            ->whereIn('status', $revenueStatuses)
            ->where('created_at', '>=', now()->subDays(6)->startOfDay())
            ->select(DB::raw('DATE(created_at) as day'), DB::raw('SUM(grand_total) as revenue'), DB::raw('COUNT(*) as orders'))
            ->groupBy('day')
            ->orderBy('day')
            ->get();

        $recentOrders = Order::with('items')->latest()->limit(8)->get()->map(fn (Order $order) => [
            'id' => $order->id,
            'number' => $order->number,
            'status' => $order->status,
            'grand_total' => (float) $order->grand_total,
            'customer_email' => $order->customer_email,
            'created_at' => $order->created_at?->toIso8601String(),
        ]);

        return ApiResponse::success([
            'stats' => [
                'revenue' => round($revenue, 2),
                'orders' => $ordersCount,
                'customers' => $customersCount,
                'products' => Product::count(),
                'low_stock' => $lowStock,
                'pending_reviews' => $pendingReviews,
                'new_messages' => $newMessages,
                'average_order_value' => $ordersCount > 0 ? round($revenue / $ordersCount, 2) : 0,
            ],
            'top_products' => $topProducts,
            'sales_by_day' => $salesByDay,
            'recent_orders' => $recentOrders,
            'low_stock_variants' => ProductVariant::whereHas('stockItem', fn ($q) => $q->whereColumn('quantity_on_hand', '<=', 'low_stock_threshold'))
                ->with('product', 'stockItem')
                ->limit(10)
                ->get()
                ->map(fn (ProductVariant $variant) => [
                    'sku' => $variant->sku,
                    'product' => $variant->product?->name,
                    'on_hand' => $variant->stockItem?->quantity_on_hand,
                    'threshold' => $variant->stockItem?->low_stock_threshold,
                ]),
        ]);
    }
}
