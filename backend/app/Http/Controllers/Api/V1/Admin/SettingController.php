<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\DeliveryZone;
use App\Models\StoreSetting;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(): JsonResponse
    {
        return ApiResponse::success([
            'settings' => StoreSetting::orderBy('key')->get(),
            'delivery_zones' => DeliveryZone::orderBy('sort_order')->get(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'settings' => ['required', 'array'],
            'settings.*' => ['nullable', 'string', 'max:2000'],
        ]);

        foreach ($data['settings'] as $key => $value) {
            StoreSetting::set($key, $value, $this->groupFor($key));
        }

        $this->audit->log('settings.updated', null, $data['settings'], $request);

        return ApiResponse::success(StoreSetting::allKeyed());
    }

    public function storeZone(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'province' => ['nullable', 'string', 'max:120'],
            'fee' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $zone = DeliveryZone::create($data);
        $this->audit->log('delivery_zone.created', $zone, [], $request);

        return ApiResponse::success($zone, status: 201);
    }

    public function updateZone(Request $request, int $zoneId): JsonResponse
    {
        $zone = DeliveryZone::findOrFail($zoneId);
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'province' => ['nullable', 'string', 'max:120'],
            'fee' => ['sometimes', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $zone->update($data);
        $this->audit->log('delivery_zone.updated', $zone, [], $request);

        return ApiResponse::success($zone->fresh());
    }

    public function destroyZone(Request $request, int $zoneId): JsonResponse
    {
        DeliveryZone::findOrFail($zoneId)->delete();

        return ApiResponse::success(['deleted' => true]);
    }

    private function groupFor(string $key): string
    {
        if (str_contains($key, 'shipping') || str_contains($key, 'tax')) {
            return 'commerce';
        }
        if (str_contains($key, 'payment') || str_contains($key, 'khr') || str_contains($key, 'currency')) {
            return 'payments';
        }

        return 'general';
    }
}
