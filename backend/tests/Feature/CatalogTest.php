<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_products_are_listed_with_pagination(): void
    {
        $this->createProduct(['name' => 'Alpha', 'slug' => 'alpha']);
        $this->createProduct(['name' => 'Beta', 'slug' => 'beta']);

        $this->getJson('/api/v1/products')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.pagination.total', 2)
            ->assertJsonCount(2, 'data');
    }

    public function test_products_can_be_filtered_by_search_term(): void
    {
        $this->createProduct(['name' => 'Wireless Mouse', 'slug' => 'wireless-mouse']);
        $this->createProduct(['name' => 'Office Chair', 'slug' => 'office-chair']);

        $this->getJson('/api/v1/products?q=Mouse')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Wireless Mouse');
    }

    public function test_product_detail_returns_variants_and_related(): void
    {
        $product = $this->createProduct(['name' => 'Detail Item', 'slug' => 'detail-item']);

        $this->getJson('/api/v1/products/detail-item')
            ->assertOk()
            ->assertJsonPath('data.product.slug', 'detail-item')
            ->assertJsonPath('data.product.variants.0.id', $product->variants->first()->id)
            ->assertJsonStructure(['data' => ['product', 'reviews', 'related']]);
    }

    public function test_missing_product_returns_not_found_envelope(): void
    {
        $this->getJson('/api/v1/products/does-not-exist')
            ->assertNotFound()
            ->assertJsonPath('error.code', 'NOT_FOUND');
    }

    public function test_home_endpoint_returns_storefront_sections(): void
    {
        $this->createProduct(['name' => 'Featured', 'slug' => 'featured', 'is_featured' => true]);

        $this->getJson('/api/v1/home')
            ->assertOk()
            ->assertJsonStructure(['data' => ['banners', 'categories', 'featured', 'new_arrivals', 'best_sellers', 'flash_sales']]);
    }
}
