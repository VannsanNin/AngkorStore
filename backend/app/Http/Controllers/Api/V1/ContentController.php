<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Http\Responses\ApiResponse;
use App\Models\Banner;
use App\Models\ContactMessage;
use App\Models\DeliveryZone;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\StoreSetting;
use App\Services\CurrencyService;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContentController extends Controller
{
    public function home(): JsonResponse
    {
        $baseQuery = fn () => Product::active()->with(['category', 'brand', 'images', 'variants.stockItem']);

        $featured = $baseQuery()->featured()->limit(8)->get();
        $newArrivals = $baseQuery()->orderByDesc('published_at')->limit(8)->get();
        $bestSellers = $baseQuery()->withCount('reviews')->orderByDesc('reviews_count')->limit(8)->get();

        $flashVariantIds = ProductVariant::whereColumn('compare_at_price', '>', 'price')
            ->whereNotNull('compare_at_price')
            ->pluck('product_id')
            ->unique();
        $flashSales = $baseQuery()->whereIn('id', $flashVariantIds)->limit(8)->get();

        $categories = ProductCategory::active()
            ->whereNull('parent_id')
            ->withCount('products')
            ->orderBy('position')
            ->limit(8)
            ->get();

        return ApiResponse::success([
            'banners' => Banner::active()->orderBy('sort_order')->get(),
            'categories' => CategoryResource::collection($categories)->resolve(),
            'featured' => ProductResource::collection($featured)->resolve(),
            'new_arrivals' => ProductResource::collection($newArrivals)->resolve(),
            'best_sellers' => ProductResource::collection($bestSellers)->resolve(),
            'flash_sales' => ProductResource::collection($flashSales)->resolve(),
        ]);
    }

    public function settings(CurrencyService $currency): JsonResponse
    {
        $settings = StoreSetting::allKeyed();

        return ApiResponse::success([
            'store' => [
                'name' => $settings['store_name'] ?? 'AngkorStore',
                'name_km' => $settings['store_name_km'] ?? 'អង្គរ ស្តូរ',
                'email' => $settings['store_email'] ?? 'support@angkorstore.test',
                'phone' => $settings['store_phone'] ?? '+855 12 345 678',
                'address' => $settings['store_address'] ?? 'Phnom Penh, Cambodia',
            ],
            'currency' => [
                'base' => $currency->base(),
                'khr_rate' => $currency->rate(),
                'supported' => ['USD', 'KHR'],
            ],
            'tax_rate' => (float) ($settings['tax_rate'] ?? 0),
            'free_shipping_threshold' => (float) ($settings['free_shipping_threshold'] ?? 50),
            'default_shipping_fee' => (float) ($settings['default_shipping_fee'] ?? 2),
            'payment_methods' => PaymentService::providers(),
            'delivery_zones' => DeliveryZone::where('is_active', true)->orderBy('sort_order')->get(),
        ]);
    }

    public function banners(): JsonResponse
    {
        return ApiResponse::success(Banner::active()->orderBy('sort_order')->get());
    }

    public function deliveryZones(): JsonResponse
    {
        return ApiResponse::success(DeliveryZone::where('is_active', true)->orderBy('sort_order')->get());
    }

    public function contact(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190'],
            'phone' => ['nullable', 'string', 'max:32'],
            'subject' => ['required', 'string', 'max:150'],
            'message' => ['required', 'string', 'max:3000'],
        ]);

        $message = ContactMessage::create($data + ['status' => 'new']);

        return ApiResponse::success([
            'id' => $message->id,
            'message' => 'Thank you. Our team will reply within one business day.',
        ], status: 201);
    }
}
