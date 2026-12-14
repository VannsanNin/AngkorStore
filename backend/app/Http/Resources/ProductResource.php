<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $variants = $this->whenLoaded('variants', fn () => VariantResource::collection($this->variants));
        $firstVariant = $this->variants->firstWhere('is_active', true) ?? $this->variants->first();
        $firstImage = $this->images->first();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'name_km' => $this->name_km,
            'slug' => $this->slug,
            'short_description' => $this->short_description,
            'short_description_km' => $this->short_description_km,
            'description' => $this->when($request->routeIs('api.v1.products.show'), $this->description),
            'description_km' => $this->when($request->routeIs('api.v1.products.show'), $this->description_km),
            'status' => $this->status,
            'is_featured' => $this->is_featured,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'brand' => new BrandResource($this->whenLoaded('brand')),
            'images' => $this->images->map(fn ($image) => [
                'id' => $image->id,
                'path' => $image->path,
                'alt' => $image->alt,
                'position' => $image->position,
            ])->values(),
            'variants' => $variants,
            'price' => $firstVariant?->price !== null ? (float) $firstVariant->price : 0.0,
            'compare_at_price' => $firstVariant?->compare_at_price !== null ? (float) $firstVariant->compare_at_price : null,
            'currency' => $firstVariant?->currency ?? 'USD',
            'stock' => $this->variants->sum(fn ($variant) => $variant->stockItem ? max(0, $variant->stockItem->quantity_on_hand - $variant->stockItem->quantity_reserved) : 0),
            'image' => $firstImage?->path,
            'rating' => $this->when(isset($this->approved_reviews_avg_rating), fn () => round((float) $this->approved_reviews_avg_rating, 1)),
            'review_count' => $this->when(isset($this->approved_reviews_count), fn () => (int) $this->approved_reviews_count),
            'meta_title' => $this->meta_title,
            'meta_description' => $this->meta_description,
            'published_at' => $this->published_at?->toIso8601String(),
        ];
    }
}
