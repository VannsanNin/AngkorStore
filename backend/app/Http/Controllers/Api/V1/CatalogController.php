<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BrandResource;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\ReviewResource;
use App\Http\Responses\ApiResponse;
use App\Models\Brand;
use App\Models\Product;
use App\Models\ProductCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function categories(): JsonResponse
    {
        $categories = ProductCategory::active()
            ->whereNull('parent_id')
            ->with(['children' => fn ($query) => $query->active()->withCount('products')])
            ->withCount('products')
            ->orderBy('position')
            ->get();

        return ApiResponse::success(CategoryResource::collection($categories));
    }

    public function brands(): JsonResponse
    {
        $brands = Brand::where('is_active', true)->orderBy('name')->get();

        return ApiResponse::success(BrandResource::collection($brands));
    }

    public function products(Request $request): JsonResponse
    {
        $query = Product::query()
            ->active()
            ->with(['category', 'brand', 'images', 'variants.stockItem'])
            ->withAvg(['reviews as approved_reviews_avg_rating' => fn ($q) => $q->where('status', 'approved')], 'rating')
            ->withCount(['reviews as approved_reviews_count' => fn ($q) => $q->where('status', 'approved')]);

        $this->applyFilters($query, $request);

        $sort = (string) $request->query('sort', 'newest');
        match ($sort) {
            'price_asc' => $query->withMin('variants as min_price', 'price')->orderBy('min_price'),
            'price_desc' => $query->withMax('variants as max_price', 'price')->orderByDesc('max_price'),
            'rating' => $query->orderByDesc('approved_reviews_avg_rating'),
            'popular' => $query->withCount('reviews')->orderByDesc('reviews_count'),
            default => $query->orderByDesc('published_at')->orderByDesc('id'),
        };

        $perPage = min(max((int) $request->query('per_page', 12), 1), 60);
        $products = $query->paginate($perPage)->withQueryString();

        return ApiResponse::paginated(
            $products,
            fn (Product $product) => (new ProductResource($product))->resolve(),
        );
    }

    public function show(string $slug): JsonResponse
    {
        $product = Product::query()
            ->active()
            ->where('slug', $slug)
            ->with([
                'category',
                'brand',
                'images',
                'variants.stockItem',
                'approvedReviews' => fn ($query) => $query->with('user')->latest()->limit(20),
            ])
            ->withAvg(['reviews as approved_reviews_avg_rating' => fn ($q) => $q->where('status', 'approved')], 'rating')
            ->withCount(['reviews as approved_reviews_count' => fn ($q) => $q->where('status', 'approved')])
            ->firstOrFail();

        $related = Product::query()
            ->active()
            ->where('id', '!=', $product->id)
            ->when($product->category_id, fn ($query) => $query->where('category_id', $product->category_id))
            ->with(['category', 'brand', 'images', 'variants.stockItem'])
            ->limit(8)
            ->get();

        return ApiResponse::success([
            'product' => (new ProductResource($product))->resolve(),
            'reviews' => ReviewResource::collection($product->approvedReviews)->resolve(),
            'related' => ProductResource::collection($related)->resolve(),
        ]);
    }

    public function featured(Request $request): JsonResponse
    {
        $products = Product::active()->featured()
            ->with(['category', 'brand', 'images', 'variants.stockItem'])
            ->limit((int) $request->query('limit', 8))
            ->get();

        return ApiResponse::success(ProductResource::collection($products));
    }

    public function newArrivals(Request $request): JsonResponse
    {
        $products = Product::active()
            ->with(['category', 'brand', 'images', 'variants.stockItem'])
            ->orderByDesc('published_at')
            ->limit((int) $request->query('limit', 8))
            ->get();

        return ApiResponse::success(ProductResource::collection($products));
    }

    public function bestSellers(Request $request): JsonResponse
    {
        $products = Product::active()
            ->withCount('reviews')
            ->with(['category', 'brand', 'images', 'variants.stockItem'])
            ->orderByDesc('reviews_count')
            ->limit((int) $request->query('limit', 8))
            ->get();

        return ApiResponse::success(ProductResource::collection($products));
    }

    public function suggest(Request $request): JsonResponse
    {
        $term = trim((string) $request->query('q', ''));

        if (mb_strlen($term) < 2) {
            return ApiResponse::success([]);
        }

        $products = Product::active()
            ->where(fn ($query) => $query
                ->where('name', 'like', "%{$term}%")
                ->orWhere('short_description', 'like', "%{$term}%"))
            ->with('images')
            ->limit(8)
            ->get(['id', 'name', 'name_km', 'slug']);

        return ApiResponse::success($products->map(fn ($product) => [
            'id' => $product->id,
            'name' => $product->name,
            'name_km' => $product->name_km,
            'slug' => $product->slug,
            'image' => $product->images->first()?->path,
        ]));
    }

    private function applyFilters($query, Request $request): void
    {
        if ($term = trim((string) $request->query('q', ''))) {
            $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$term}%")
                ->orWhere('short_description', 'like', "%{$term}%")
                ->orWhere('description', 'like', "%{$term}%"));
        }

        if ($category = $request->query('category')) {
            $categoryModel = ProductCategory::where('slug', $category)->orWhere('id', $category)->first();
            if ($categoryModel !== null) {
                $query->whereIn('category_id', $categoryModel->children()->pluck('id')->push($categoryModel->id));
            }
        }

        if ($brand = $request->query('brand')) {
            $brandModel = Brand::where('slug', $brand)->orWhere('id', $brand)->first();
            if ($brandModel !== null) {
                $query->where('brand_id', $brandModel->id);
            }
        }

        if ($request->filled('min_price')) {
            $query->whereHas('variants', fn ($q) => $q->where('price', '>=', (float) $request->query('min_price')));
        }

        if ($request->filled('max_price')) {
            $query->whereHas('variants', fn ($q) => $q->where('price', '<=', (float) $request->query('max_price')));
        }

        if ($request->boolean('in_stock')) {
            $query->whereHas('variants.stockItem', fn ($q) => $q->whereRaw('quantity_on_hand - quantity_reserved > 0'));
        }

        if ($request->filled('rating')) {
            $minRating = (float) $request->query('rating');
            $query->whereHas('reviews', fn ($q) => $q->where('status', 'approved')->where('rating', '>=', $minRating));
        }
    }
}
