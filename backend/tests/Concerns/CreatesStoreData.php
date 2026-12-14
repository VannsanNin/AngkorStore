<?php

namespace Tests\Concerns;

use App\Models\ApiToken;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Str;

trait CreatesStoreData
{
    protected function createUserWithRole(string $role = 'customer'): User
    {
        $user = User::factory()->create(['status' => 'active']);
        $roleModel = Role::firstOrCreate(['slug' => $role], ['name' => ucfirst($role)]);
        $user->roles()->syncWithoutDetaching([$roleModel->id]);

        return $user->load('roles');
    }

    protected function tokenFor(User $user): string
    {
        return ApiToken::issue($user, 'test');
    }

    protected function createProduct(array $overrides = [], int $stock = 10, float $price = 20.0): Product
    {
        $category = ProductCategory::firstOrCreate(
            ['slug' => $overrides['category_slug'] ?? 'test-category'],
            ['name' => $overrides['category_name'] ?? 'Test Category', 'is_active' => true],
        );

        $product = Product::create([
            'category_id' => $category->id,
            'name' => $overrides['name'] ?? 'Test Product '.Str::random(4),
            'slug' => $overrides['slug'] ?? 'test-product-'.Str::lower(Str::random(6)),
            'short_description' => 'A product used for tests.',
            'description' => 'A detailed product description for tests.',
            'status' => 'active',
            'is_featured' => $overrides['is_featured'] ?? false,
            'published_at' => now(),
        ]);

        $variant = $product->variants()->create([
            'sku' => $overrides['sku'] ?? 'SKU-'.Str::upper(Str::random(8)),
            'name' => 'Default',
            'price' => $price,
            'compare_at_price' => $overrides['compare_at_price'] ?? null,
            'currency' => 'USD',
            'is_active' => true,
        ]);

        $variant->stockItem()->create([
            'quantity_on_hand' => $stock,
            'quantity_reserved' => 0,
            'low_stock_threshold' => 5,
        ]);

        return $product->fresh(['category', 'variants.stockItem', 'images']);
    }

    protected function variantOf(Product $product): ProductVariant
    {
        return $product->variants()->with('stockItem')->firstOrFail();
    }
}
