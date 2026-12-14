<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class ProductVariant extends Model
{
    use SoftDeletes;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'compare_at_price' => 'decimal:2',
            'option_values' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function stockItem(): HasOne
    {
        return $this->hasOne(StockItem::class, 'variant_id');
    }

    public function getAvailableStockAttribute(): int
    {
        $stock = $this->stockItem;

        if ($stock === null) {
            return 0;
        }

        return max(0, $stock->quantity_on_hand - $stock->quantity_reserved);
    }
}
