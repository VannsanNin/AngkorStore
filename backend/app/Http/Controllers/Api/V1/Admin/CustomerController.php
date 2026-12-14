<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\Role;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $customers = User::withCount('orders')
            ->with('roles')
            ->when($request->query('q'), fn ($query, $term) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$term}%")
                ->orWhere('email', 'like', "%{$term}%")
                ->orWhere('phone', 'like', "%{$term}%")))
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->latest()
            ->paginate(min(max((int) $request->query('per_page', 20), 1), 100));

        return ApiResponse::paginated($customers, fn (User $user) => array_merge(
            (new UserResource($user))->resolve(),
            ['orders_count' => $user->orders_count],
        ));
    }

    public function show(int $userId): JsonResponse
    {
        $user = User::with(['roles', 'orders' => fn ($query) => $query->latest()->limit(20), 'addresses'])->findOrFail($userId);

        return ApiResponse::success([
            'customer' => (new UserResource($user))->resolve(),
            'orders' => $user->orders->map(fn ($order) => [
                'id' => $order->id,
                'number' => $order->number,
                'status' => $order->status,
                'grand_total' => (float) $order->grand_total,
                'created_at' => $order->created_at?->toIso8601String(),
            ])->values(),
            'addresses' => $user->addresses,
        ]);
    }

    public function updateStatus(Request $request, int $userId): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:active,suspended,pending']]);
        $user = User::findOrFail($userId);
        $user->update(['status' => $data['status']]);
        $this->audit->log('customer.status_changed', $user, ['status' => $data['status']], $request);

        return ApiResponse::success((new UserResource($user->load('roles')))->resolve());
    }

    public function assignRole(Request $request, int $userId): JsonResponse
    {
        $data = $request->validate(['role' => ['required', 'string', 'exists:roles,slug']]);
        $role = Role::where('slug', $data['role'])->firstOrFail();
        $user = User::findOrFail($userId);
        $user->roles()->syncWithoutDetaching([$role->id]);
        $this->audit->log('customer.role_assigned', $user, ['role' => $role->slug], $request);

        return ApiResponse::success((new UserResource($user->load('roles')))->resolve());
    }
}
