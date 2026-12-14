<?php

namespace App\Services;

use App\Models\ProductVariant;
use App\Models\StockItem;
use App\Models\StockMovement;
use Illuminate\Validation\ValidationException;

class StockService
{
    public function reserve(ProductVariant $variant, int $quantity, ?int $userId = null, ?string $referenceType = null, ?int $referenceId = null): void
    {
        $stock = $this->lock($variant);

        if ($stock === null) {
            throw ValidationException::withMessages(['items' => ["Variant {$variant->sku} has no stock record."]]);
        }

        $available = $stock->quantity_on_hand - $stock->quantity_reserved;

        if ($available < $quantity) {
            throw ValidationException::withMessages([
                'items' => ["Insufficient stock for {$variant->sku}. Only {$available} left."],
            ]);
        }

        $stock->increment('quantity_reserved', $quantity);

        StockMovement::create([
            'variant_id' => $variant->id,
            'user_id' => $userId,
            'type' => 'reservation',
            'quantity' => -$quantity,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'note' => 'Stock reserved for order',
            'created_at' => now(),
        ]);
    }

    public function commit(ProductVariant $variant, int $quantity, ?int $userId = null, ?string $referenceType = null, ?int $referenceId = null): void
    {
        $stock = $this->lock($variant);

        if ($stock === null) {
            return;
        }

        $stock->quantity_on_hand = max(0, $stock->quantity_on_hand - $quantity);
        $stock->quantity_reserved = max(0, $stock->quantity_reserved - $quantity);
        $stock->save();

        StockMovement::create([
            'variant_id' => $variant->id,
            'user_id' => $userId,
            'type' => 'sale',
            'quantity' => -$quantity,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'note' => 'Stock committed after payment',
            'created_at' => now(),
        ]);
    }

    public function release(ProductVariant $variant, int $quantity, ?int $userId = null, ?string $referenceType = null, ?int $referenceId = null): void
    {
        $stock = $this->lock($variant);

        if ($stock === null) {
            return;
        }

        $stock->quantity_reserved = max(0, $stock->quantity_reserved - $quantity);
        $stock->save();

        StockMovement::create([
            'variant_id' => $variant->id,
            'user_id' => $userId,
            'type' => 'release',
            'quantity' => $quantity,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'note' => 'Reserved stock released',
            'created_at' => now(),
        ]);
    }

    public function adjust(ProductVariant $variant, int $delta, ?int $userId = null, ?string $note = null): void
    {
        $stock = $this->lock($variant);

        if ($stock === null) {
            $stock = StockItem::create(['variant_id' => $variant->id]);
            $stock = $this->lock($variant);
        }

        $stock->quantity_on_hand = max(0, $stock->quantity_on_hand + $delta);
        $stock->save();

        StockMovement::create([
            'variant_id' => $variant->id,
            'user_id' => $userId,
            'type' => 'adjustment',
            'quantity' => $delta,
            'note' => $note ?? 'Manual stock adjustment',
            'created_at' => now(),
        ]);
    }

    private function lock(ProductVariant $variant): ?StockItem
    {
        return StockItem::where('variant_id', $variant->id)->lockForUpdate()->first();
    }
}
