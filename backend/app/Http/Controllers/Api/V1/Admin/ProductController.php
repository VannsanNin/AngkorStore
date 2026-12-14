<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Http\Responses\ApiResponse;
use App\Models\Brand;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Services\AuditLogger;
use App\Services\ImageService;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductController extends Controller
{
    public function __construct(
        private readonly ImageService $images,
        private readonly StockService $stock,
        private readonly AuditLogger $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $products = Product::with(['category', 'brand', 'images', 'variants.stockItem'])
            ->when($request->query('q'), fn ($query, $term) => $query->where('name', 'like', "%{$term}%"))
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->when($request->query('category_id'), fn ($query, $id) => $query->where('category_id', $id))
            ->latest()
            ->paginate(min(max((int) $request->query('per_page', 20), 1), 100));

        return ApiResponse::paginated($products, fn (Product $product) => (new ProductResource($product))->resolve());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $product = DB::transaction(function () use ($data): Product {
            $product = Product::create($this->productAttributes($data));

            foreach ($data['variants'] as $variant) {
                $this->createVariant($product, $variant);
            }

            return $product;
        });

        $this->audit->log('product.created', $product, ['name' => $product->name], $request);

        return ApiResponse::success((new ProductResource($product->load(['category', 'brand', 'images', 'variants.stockItem'])))->resolve(), status: 201);
    }

    public function show(int $productId): JsonResponse
    {
        $product = Product::with(['category', 'brand', 'images', 'variants.stockItem'])->findOrFail($productId);

        return ApiResponse::success((new ProductResource($product))->resolve());
    }

    public function update(Request $request, int $productId): JsonResponse
    {
        $product = Product::findOrFail($productId);
        $data = $this->validated($request, $product->id);

        DB::transaction(function () use ($product, $data): void {
            $product->update($this->productAttributes($data, $product));

            foreach ($data['variants'] as $variant) {
                if (! empty($variant['id'])) {
                    $model = $product->variants()->find($variant['id']);
                    if ($model !== null) {
                        $model->update([
                            'sku' => $variant['sku'],
                            'name' => $variant['name'] ?? null,
                            'price' => $variant['price'],
                            'compare_at_price' => $variant['compare_at_price'] ?? null,
                            'option_values' => $variant['option_values'] ?? null,
                            'is_active' => $variant['is_active'] ?? true,
                        ]);

                        if (isset($variant['stock'])) {
                            $current = $model->stockItem?->quantity_on_hand ?? 0;
                            $delta = (int) $variant['stock'] - $current;
                            if ($delta !== 0 || $model->stockItem === null) {
                                $this->stock->adjust($model, $delta, $request->user()->id, 'Admin update');
                            }
                        }
                    }
                } else {
                    $this->createVariant($product, $variant);
                }
            }
        });

        $this->audit->log('product.updated', $product, ['name' => $product->name], $request);

        return ApiResponse::success((new ProductResource($product->fresh(['category', 'brand', 'images', 'variants.stockItem'])))->resolve());
    }

    public function destroy(Request $request, int $productId): JsonResponse
    {
        $product = Product::findOrFail($productId);
        $product->delete();
        $this->audit->log('product.deleted', $product, [], $request);

        return ApiResponse::success(['deleted' => true]);
    }

    public function uploadImage(Request $request, int $productId): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'alt' => ['nullable', 'string', 'max:190'],
        ]);

        $product = Product::findOrFail($productId);
        $stored = $this->images->store($request->file('image'), 'products');

        $image = $product->images()->create([
            'path' => $stored['path'],
            'alt' => $request->input('alt', $product->name),
            'position' => (int) $product->images()->max('position') + 1,
        ]);

        $this->audit->log('product.image_uploaded', $product, ['path' => $stored['path']], $request);

        return ApiResponse::success(['id' => $image->id, 'path' => $image->path], status: 201);
    }

    public function deleteImage(Request $request, int $imageId): JsonResponse
    {
        $image = ProductImage::findOrFail($imageId);
        $this->images->delete($image->path);
        $image->delete();

        return ApiResponse::success(['deleted' => true]);
    }

    public function adjustStock(Request $request, int $variantId): JsonResponse
    {
        $data = $request->validate([
            'quantity' => ['required', 'integer'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $variant = ProductVariant::with('stockItem')->findOrFail($variantId);
        $this->stock->adjust($variant, $data['quantity'], $request->user()->id, $data['note'] ?? null);
        $this->audit->log('stock.adjusted', $variant, ['delta' => $data['quantity']], $request);

        return ApiResponse::success([
            'sku' => $variant->sku,
            'on_hand' => $variant->fresh('stockItem')->stockItem?->quantity_on_hand,
        ]);
    }

    public function exportCsv(): StreamedResponse
    {
        $products = Product::with(['category', 'brand', 'variants.stockItem'])->get();

        return response()->streamDownload(function () use ($products): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['product_slug', 'name', 'category', 'brand', 'status', 'sku', 'variant_name', 'price', 'compare_at_price', 'stock']);

            foreach ($products as $product) {
                foreach ($product->variants as $variant) {
                    fputcsv($out, [
                        $product->slug,
                        $product->name,
                        $product->category?->name,
                        $product->brand?->name,
                        $product->status,
                        $variant->sku,
                        $variant->name,
                        $variant->price,
                        $variant->compare_at_price,
                        $variant->stockItem?->quantity_on_hand ?? 0,
                    ]);
                }
            }

            fclose($out);
        }, 'products-'.now()->format('Ymd').'.csv', ['Content-Type' => 'text/csv']);
    }

    public function importCsv(Request $request): JsonResponse
    {
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:5120']]);

        $handle = fopen($request->file('file')->getRealPath(), 'r');
        $header = fgetcsv($handle);
        $created = 0;
        $updated = 0;

        while (($row = fgetcsv($handle)) !== false) {
            if (count($row) < 6) {
                continue;
            }

            $row = array_combine(array_slice($header, 0, count($row)), $row);

            if ($row === false) {
                continue;
            }

            $product = Product::firstOrNew(['slug' => $row['product_slug']]);
            $isNew = ! $product->exists;

            $category = ! empty($row['category']) ? ProductCategory::firstOrCreate(['name' => $row['category']], ['slug' => Str::slug($row['category'])]) : null;
            $brand = ! empty($row['brand']) ? Brand::firstOrCreate(['name' => $row['brand']], ['slug' => Str::slug($row['brand'])]) : null;

            $product->fill([
                'name' => $row['name'] ?? $product->name,
                'category_id' => $category?->id ?? $product->category_id,
                'brand_id' => $brand?->id ?? $product->brand_id,
                'status' => $row['status'] ?? 'active',
                'published_at' => $product->published_at ?? now(),
            ])->save();

            $variant = ProductVariant::firstOrNew(['sku' => $row['sku']]);
            $variant->fill([
                'product_id' => $product->id,
                'name' => $row['variant_name'] ?? $variant->name,
                'price' => $row['price'] ?? $variant->price ?? 0,
                'compare_at_price' => $row['compare_at_price'] !== '' ? $row['compare_at_price'] : null,
                'is_active' => true,
            ])->save();

            $stock = (int) ($row['stock'] ?? 0);
            $this->stock->adjust($variant, $stock, $request->user()->id, 'CSV import');

            $isNew ? $created++ : $updated++;
        }

        fclose($handle);
        $this->audit->log('product.imported', null, ['created' => $created, 'updated' => $updated], $request);

        return ApiResponse::success(['created' => $created, 'updated' => $updated]);
    }

    private function createVariant(Product $product, array $variant): ProductVariant
    {
        $model = $product->variants()->create([
            'sku' => $variant['sku'],
            'name' => $variant['name'] ?? null,
            'price' => $variant['price'],
            'compare_at_price' => $variant['compare_at_price'] ?? null,
            'option_values' => $variant['option_values'] ?? null,
            'is_active' => $variant['is_active'] ?? true,
        ]);

        $model->stockItem()->create([
            'quantity_on_hand' => (int) ($variant['stock'] ?? 0),
            'quantity_reserved' => 0,
            'low_stock_threshold' => (int) ($variant['low_stock_threshold'] ?? 5),
        ]);

        return $model;
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?int $productId = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:190'],
            'name_km' => ['nullable', 'string', 'max:190'],
            'slug' => ['nullable', 'string', 'max:190', 'unique:products,slug'.($productId !== null ? ",{$productId}" : '')],
            'category_id' => ['nullable', 'integer', 'exists:product_categories,id'],
            'brand_id' => ['nullable', 'integer', 'exists:brands,id'],
            'short_description' => ['nullable', 'string', 'max:500'],
            'short_description_km' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'description_km' => ['nullable', 'string'],
            'status' => ['required', 'in:draft,active,archived'],
            'is_featured' => ['boolean'],
            'meta_title' => ['nullable', 'string', 'max:190'],
            'meta_description' => ['nullable', 'string', 'max:300'],
            'published_at' => ['nullable', 'date'],
            'variants' => ['required', 'array', 'min:1'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.sku' => ['required', 'string', 'max:100', 'distinct'],
            'variants.*.name' => ['nullable', 'string', 'max:120'],
            'variants.*.price' => ['required', 'numeric', 'min:0'],
            'variants.*.compare_at_price' => ['nullable', 'numeric', 'min:0'],
            'variants.*.stock' => ['nullable', 'integer', 'min:0'],
            'variants.*.low_stock_threshold' => ['nullable', 'integer', 'min:0'],
            'variants.*.option_values' => ['nullable', 'array'],
            'variants.*.is_active' => ['boolean'],
        ]);

        $data['slug'] ??= Str::slug($data['name']);
        $data['published_at'] ??= $data['status'] === 'active' ? now() : null;

        foreach ($data['variants'] as $index => $variant) {
            $exists = ProductVariant::where('sku', $variant['sku'])
                ->when($productId !== null, fn ($query) => $query->where('product_id', '!=', $productId))
                ->exists();

            if ($exists) {
                throw ValidationException::withMessages(["variants.{$index}.sku" => ['This SKU is already used by another product.']]);
            }
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function productAttributes(array $data, ?Product $existing = null): array
    {
        return [
            'name' => $data['name'],
            'name_km' => $data['name_km'] ?? null,
            'slug' => $data['slug'],
            'category_id' => $data['category_id'] ?? null,
            'brand_id' => $data['brand_id'] ?? null,
            'short_description' => $data['short_description'] ?? null,
            'short_description_km' => $data['short_description_km'] ?? null,
            'description' => $data['description'] ?? null,
            'description_km' => $data['description_km'] ?? null,
            'status' => $data['status'],
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'meta_title' => $data['meta_title'] ?? null,
            'meta_description' => $data['meta_description'] ?? null,
            'published_at' => $data['published_at'] ?? $existing?->published_at,
        ];
    }
}
