<?php

namespace Tests\Feature;

use App\Services\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

class StockTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_reserving_stock_increases_the_reserved_quantity(): void
    {
        $variant = $this->variantOf($this->createProduct(stock: 10));

        app(StockService::class)->reserve($variant, 3);

        $this->assertSame(3, $variant->stockItem->fresh()->quantity_reserved);
        $this->assertDatabaseHas('stock_movements', ['variant_id' => $variant->id, 'type' => 'reservation', 'quantity' => -3]);
    }

    public function test_reserving_more_than_available_throws(): void
    {
        $variant = $this->variantOf($this->createProduct(stock: 2));

        $this->expectException(ValidationException::class);

        app(StockService::class)->reserve($variant, 5);
    }

    public function test_commit_reduces_on_hand_and_reserved(): void
    {
        $variant = $this->variantOf($this->createProduct(stock: 10));
        $service = app(StockService::class);

        $service->reserve($variant, 4);
        $service->commit($variant, 4);

        $stock = $variant->stockItem->fresh();
        $this->assertSame(6, $stock->quantity_on_hand);
        $this->assertSame(0, $stock->quantity_reserved);
        $this->assertDatabaseHas('stock_movements', ['variant_id' => $variant->id, 'type' => 'sale', 'quantity' => -4]);
    }

    public function test_release_frees_reserved_stock(): void
    {
        $variant = $this->variantOf($this->createProduct(stock: 10));
        $service = app(StockService::class);

        $service->reserve($variant, 2);
        $service->release($variant, 2);

        $this->assertSame(0, $variant->stockItem->fresh()->quantity_reserved);
        $this->assertSame(10, $variant->stockItem->fresh()->quantity_on_hand);
    }
}
