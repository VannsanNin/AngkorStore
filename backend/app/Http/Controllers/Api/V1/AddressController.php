<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Address;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $addresses = $request->user()->addresses()->latest()->get();

        return ApiResponse::success($addresses);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $user = $request->user();

        $address = DB::transaction(function () use ($user, $data): Address {
            if (! empty($data['is_default_shipping'])) {
                $user->addresses()->update(['is_default_shipping' => false]);
            }
            if (! empty($data['is_default_billing'])) {
                $user->addresses()->update(['is_default_billing' => false]);
            }

            return $user->addresses()->create($data);
        });

        return ApiResponse::success($address, status: 201);
    }

    public function update(Request $request, int $addressId): JsonResponse
    {
        $address = $request->user()->addresses()->findOrFail($addressId);
        $data = $this->validated($request);

        DB::transaction(function () use ($request, $address, $data): void {
            if (! empty($data['is_default_shipping'])) {
                $request->user()->addresses()->update(['is_default_shipping' => false]);
            }
            if (! empty($data['is_default_billing'])) {
                $request->user()->addresses()->update(['is_default_billing' => false]);
            }

            $address->update($data);
        });

        return ApiResponse::success($address->fresh());
    }

    public function destroy(Request $request, int $addressId): JsonResponse
    {
        $request->user()->addresses()->findOrFail($addressId)->delete();

        return ApiResponse::success(['deleted' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'label' => ['nullable', 'string', 'max:60'],
            'recipient_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:32'],
            'address_line_1' => ['required', 'string', 'max:190'],
            'address_line_2' => ['nullable', 'string', 'max:190'],
            'village' => ['nullable', 'string', 'max:120'],
            'commune' => ['nullable', 'string', 'max:120'],
            'district' => ['nullable', 'string', 'max:120'],
            'province' => ['required', 'string', 'max:120'],
            'postal_code' => ['nullable', 'string', 'max:16'],
            'country_code' => ['nullable', 'string', 'size:2'],
            'is_default_shipping' => ['boolean'],
            'is_default_billing' => ['boolean'],
        ]);
    }
}
