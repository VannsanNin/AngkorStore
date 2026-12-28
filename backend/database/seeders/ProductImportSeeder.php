<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\StockItem;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ProductImportSeeder extends Seeder
{
    public function run(): void
    {
        $baseUrl = 'https://dummyjson.com/products';
        $limit = 100;
        $skip = 0;
        $totalImported = 0;

        // Index existing categories and brands by name so we reuse them instead of duplicating.
        $categories = ProductCategory::pluck('id', 'name')->toArray();
        $brands = Brand::pluck('id', 'name')->toArray();

        do {
            $url = $baseUrl.'?limit='.$limit.'&skip='.$skip;
            $response = file_get_contents($url);

            if ($response === false) {
                $this->command->error("Failed to fetch {$url}");

                break;
            }

            $data = json_decode($response, true);
            $products = $data['products'] ?? [];
            $total = (int) ($data['total'] ?? 0);

            foreach ($products as $product) {
                $totalImported += $this->importProduct($product, $categories, $brands);
            }

            $skip += $limit;
        } while ($skip < $total && count($products) > 0);

        $this->command->info("\nImport completed! Imported {$totalImported} products from {$baseUrl}.");
    }

    /**
     * Import a single dummyjson product and its related variant, stock and images.
     */
    private function importProduct(array $product, array &$categories, array &$brands): int
    {
        // Category: reuse existing by name, otherwise create.
        $categoryName = $product['category'] ?? 'general';
        $categoryId = $categories[$categoryName] ?? null;

        if ($categoryId === null) {
            $category = ProductCategory::create([
                'name' => $categoryName,
                'slug' => $this->uniqueSlug(ProductCategory::class, Str::slug($categoryName)),
                'name_km' => null,
                'description' => null,
                'image_path' => null,
                'position' => 0,
                'is_active' => true,
            ]);

            $categoryId = $category->id;
            $categories[$categoryName] = $categoryId;
        }

        // Brand: reuse existing by name, otherwise create.
        $brandName = $product['brand'] ?? 'Unknown';
        $brandId = $brands[$brandName] ?? null;

        if ($brandId === null) {
            $brand = Brand::create([
                'name' => $brandName,
                'slug' => $this->uniqueSlug(Brand::class, Str::slug($brandName)),
                'logo_path' => null,
                'is_active' => true,
            ]);

            $brandId = $brand->id;
            $brands[$brandName] = $brandId;
        }

        // Product: idempotent by slug.
        $slug = $this->uniqueSlug(Product::class, Str::slug($product['title'] ?? 'product'));
        $title = $product['title'] ?? 'Product';
        $description = $product['description'] ?? '';

        $dbProduct = Product::updateOrCreate(
            ['slug' => $slug],
            [
                'category_id' => $categoryId,
                'brand_id' => $brandId,
                'name' => $title,
                'name_km' => null,
                'slug' => $slug,
                'short_description' => Str::limit($description, 200),
                'short_description_km' => null,
                'description' => $description,
                'description_km' => null,
                'status' => 'active',
                'is_featured' => false,
                'meta_title' => $title.' | AngkorStore',
                'meta_description' => Str::limit($description, 200),
                'published_at' => now(),
            ]
        );

        // Variant: keyed by the dummyjson SKU.
        $sku = $product['sku'] ?? 'DJ-'.$product['id'];

        $variant = ProductVariant::updateOrCreate(
            ['sku' => $sku],
            [
                'product_id' => $dbProduct->id,
                'name' => null,
                'price' => (float) ($product['price'] ?? 0),
                'compare_at_price' => null,
                'currency' => 'USD',
                'weight_grams' => null,
                'option_values' => null,
                'is_active' => true,
            ]
        );

        // Stock.
        StockItem::updateOrCreate(
            ['variant_id' => $variant->id],
            [
                'quantity_on_hand' => (int) ($product['stock'] ?? 0),
                'quantity_reserved' => 0,
                'low_stock_threshold' => 5,
            ]
        );

        // Images: only attach when the product has none yet, to avoid duplicating.
        if ($dbProduct->images()->count() === 0) {
            $position = 0;

            foreach ((array) ($product['images'] ?? []) as $imageUrl) {
                ProductImage::create([
                    'product_id' => $dbProduct->id,
                    'path' => $imageUrl,
                    'alt' => $title,
                    'position' => $position++,
                ]);
            }

            if ($position === 0 && ! empty($product['thumbnail'])) {
                ProductImage::create([
                    'product_id' => $dbProduct->id,
                    'path' => $product['thumbnail'],
                    'alt' => $title,
                    'position' => 0,
                ]);
            }
        }

        $this->command->info("Imported product: {$title} (ID: {$product['id']})");

        return 1;
    }

    /**
     * Build a unique slug for the given model, appending a numeric suffix when needed.
     */
    private function uniqueSlug(string $modelClass, string $baseSlug): string
    {
        $slug = $baseSlug;
        $suffix = 1;

        while ($modelClass::where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.$suffix++;
        }

        return $slug;
    }
}
