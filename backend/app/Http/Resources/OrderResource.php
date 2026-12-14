<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            'currency' => $this->currency,
            'subtotal' => (float) $this->subtotal,
            'discount_total' => (float) $this->discount_total,
            'shipping_total' => (float) $this->shipping_total,
            'tax_total' => (float) $this->tax_total,
            'grand_total' => (float) $this->grand_total,
            'customer_email' => $this->customer_email,
            'customer_phone' => $this->customer_phone,
            'notes' => $this->notes,
            'placed_at' => $this->placed_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'items' => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'variant_name' => $item->variant_name,
                'sku' => $item->sku,
                'quantity' => $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'line_total' => (float) $item->line_total,
                'discount_total' => (float) $item->discount_total,
                'variant_id' => $item->variant_id,
            ])->values(),
            'addresses' => $this->whenLoaded('addresses', fn () => $this->addresses->map(fn ($address) => [
                'type' => $address->type,
                'recipient_name' => $address->recipient_name,
                'phone' => $address->phone,
                'address_line_1' => $address->address_line_1,
                'address_line_2' => $address->address_line_2,
                'village' => $address->village,
                'commune' => $address->commune,
                'district' => $address->district,
                'province' => $address->province,
                'postal_code' => $address->postal_code,
                'country_code' => $address->country_code,
            ])->values()),
            'payment' => $this->whenLoaded('latestPayment', fn () => $this->latestPayment ? [
                'id' => $this->latestPayment->id,
                'provider' => $this->latestPayment->provider,
                'method' => $this->latestPayment->method,
                'status' => $this->latestPayment->status,
                'amount' => (float) $this->latestPayment->amount,
                'paid_at' => $this->latestPayment->paid_at?->toIso8601String(),
            ] : null),
            'delivery' => $this->whenLoaded('deliveries', fn () => $this->deliveries->first() ? [
                'carrier' => $this->deliveries->first()->carrier,
                'tracking_number' => $this->deliveries->first()->tracking_number,
                'status' => $this->deliveries->first()->status,
                'shipped_at' => $this->deliveries->first()->shipped_at?->toIso8601String(),
                'delivered_at' => $this->deliveries->first()->delivered_at?->toIso8601String(),
            ] : null),
            'status_history' => $this->whenLoaded('statusHistory', fn () => $this->statusHistory->map(fn ($history) => [
                'from_status' => $history->from_status,
                'to_status' => $history->to_status,
                'note' => $history->note,
                'created_at' => $history->created_at?->toIso8601String(),
            ])->values()),
        ];
    }
}
