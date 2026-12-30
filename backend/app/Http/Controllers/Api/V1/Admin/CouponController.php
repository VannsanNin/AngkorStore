<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Coupon;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $coupons = Coupon::query()
            ->when($request->query('q'), fn ($query, $term) => $query->where('code', 'like', "%{$term}%"))
            ->latest()
            ->paginate(20);

        return ApiResponse::paginated($coupons);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['code'] = strtoupper($data['code']);

        $coupon = new Coupon($data);
        $coupon->save();
        $this->audit->log('coupon.created', $coupon, [], $request);

        return ApiResponse::success($coupon, status: 201);
    }

    public function update(Request $request, int $couponId): JsonResponse
    {
        $coupon = Coupon::findOrFail($couponId);
        $data = $this->validated($request, $coupon->id);
        $data['code'] = strtoupper($data['code']);

        if (isset($data['code'], $data['type'], $data['value'], $data['is_active'])) {
            $coupon->fill($data);
            $coupon->save();
        }
        $this->audit->log('coupon.updated', $coupon, [], $request);

        return ApiResponse::success($coupon->fresh());
    }

    public function destroy(Request $request, int $couponId): JsonResponse
    {
        $coupon = Coupon::findOrFail($couponId);
        $coupon->delete();
        $this->audit->log('coupon.deleted', $coupon, [], $request);

        return ApiResponse::success(['deleted' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?int $id = null): array
    {
        return $request->validate([
            'code' => ['required', 'string', 'max:64', 'unique:coupons,code'.($id !== null ? ",{$id}" : '')],
            'description' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:percentage,fixed'],
            'value' => ['required', 'numeric', 'min:0'],
            'minimum_order_amount' => ['nullable', 'numeric', 'min:0'],
            'maximum_discount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'usage_limit_per_user' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ]);
    }
}
