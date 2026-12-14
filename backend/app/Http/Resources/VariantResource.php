<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VariantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sku' => $this->sku,
            'name' => $this->name,
            'price' => (float) $this->price,
            'compare_at_price' => $this->compare_at_price !== null ? (float) $this->compare_at_price : null,
            'currency' => $this->currency,
            'weight_grams' => $this->weight_grams,
            'option_values' => $this->option_values,
            'is_active' => $this->is_active,
            'stock' => $this->whenLoaded('stockItem', fn () => $this->available_stock),
            'low_stock_threshold' => $this->whenLoaded('stockItem', fn () => $this->stockItem?->low_stock_threshold ?? 5),
        ];
    }
}
