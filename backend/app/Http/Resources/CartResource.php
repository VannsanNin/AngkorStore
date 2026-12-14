<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'currency' => $this->currency,
            'coupon' => $this->whenLoaded('coupon', fn () => $this->coupon ? [
                'id' => $this->coupon->id,
                'code' => $this->coupon->code,
                'type' => $this->coupon->type,
                'value' => (float) $this->coupon->value,
            ] : null),
            'items' => $this->items->map(function ($item) {
                $variant = $item->variant;
                $product = $variant?->product;

                return [
                    'id' => $item->id,
                    'quantity' => $item->quantity,
                    'unit_price' => (float) $item->unit_price,
                    'line_total' => round((float) $item->unit_price * $item->quantity, 2),
                    'variant_id' => $item->variant_id,
                    'variant' => $variant ? [
                        'id' => $variant->id,
                        'sku' => $variant->sku,
                        'name' => $variant->name,
                        'price' => (float) $variant->price,
                        'option_values' => $variant->option_values,
                        'stock' => $variant->stockItem ? max(0, $variant->stockItem->quantity_on_hand - $variant->stockItem->quantity_reserved) : 0,
                    ] : null,
                    'product' => $product ? [
                        'id' => $product->id,
                        'name' => $product->name,
                        'name_km' => $product->name_km,
                        'slug' => $product->slug,
                        'image' => $product->images->first()?->path,
                    ] : null,
                ];
            })->values(),
            'item_count' => $this->item_count,
            'subtotal' => $this->subtotal,
        ];
    }
}
