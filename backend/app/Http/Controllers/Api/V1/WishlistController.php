<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Http\Responses\ApiResponse;
use App\Models\Wishlist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = Wishlist::where('user_id', $request->user()->id)
            ->with(['product.category', 'product.brand', 'product.images', 'product.variants.stockItem'])
            ->latest()
            ->get();

        return ApiResponse::success($items->map(fn (Wishlist $wishlist) => [
            'id' => $wishlist->id,
            'product' => $wishlist->product !== null ? (new ProductResource($wishlist->product))->resolve() : null,
        ]));
    }

    public function toggle(Request $request): JsonResponse
    {
        $data = $request->validate(['product_id' => ['required', 'integer', 'exists:products,id']]);
        $userId = $request->user()->id;

        $existing = Wishlist::where('user_id', $userId)->where('product_id', $data['product_id'])->first();

        if ($existing !== null) {
            $existing->delete();

            return ApiResponse::success(['in_wishlist' => false]);
        }

        Wishlist::create(['user_id' => $userId, 'product_id' => $data['product_id']]);

        return ApiResponse::success(['in_wishlist' => true], status: 201);
    }

    public function destroy(Request $request, int $productId): JsonResponse
    {
        Wishlist::where('user_id', $request->user()->id)->where('product_id', $productId)->delete();

        return ApiResponse::success(['in_wishlist' => false]);
    }
}
