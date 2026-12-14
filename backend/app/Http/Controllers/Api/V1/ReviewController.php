<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Http\Responses\ApiResponse;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ReviewController extends Controller
{
    public function index(string $slug, Request $request): JsonResponse
    {
        $product = Product::where('slug', $slug)->firstOrFail();
        $reviews = Review::where('product_id', $product->id)
            ->where('status', 'approved')
            ->with('user')
            ->latest()
            ->paginate(min(max((int) $request->query('per_page', 10), 1), 50));

        return ApiResponse::paginated($reviews, fn (Review $review) => (new ReviewResource($review))->resolve());
    }

    public function mine(Request $request): JsonResponse
    {
        $reviews = Review::where('user_id', $request->user()->id)
            ->with('product')
            ->latest()
            ->paginate(10);

        return ApiResponse::paginated($reviews, fn (Review $review) => [
            'id' => $review->id,
            'rating' => $review->rating,
            'title' => $review->title,
            'body' => $review->body,
            'status' => $review->status,
            'product' => $review->product?->only(['id', 'name', 'slug']),
            'created_at' => $review->created_at?->toIso8601String(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_item_id' => ['required', 'integer', 'exists:order_items,id'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'title' => ['nullable', 'string', 'max:150'],
            'body' => ['nullable', 'string', 'max:2000'],
        ]);

        $orderItem = OrderItem::with('order', 'variant')->findOrFail($data['order_item_id']);
        $order = $orderItem->order;

        if ($order === null || $order->user_id !== $request->user()->id) {
            throw ValidationException::withMessages(['order_item_id' => ['You can only review items you purchased.']]);
        }

        if (! in_array($order->status, ['delivered'], true)) {
            throw ValidationException::withMessages(['order_item_id' => ['You can review an item after it has been delivered.']]);
        }

        if (Review::where('order_item_id', $orderItem->id)->exists()) {
            throw ValidationException::withMessages(['order_item_id' => ['You have already reviewed this item.']]);
        }

        if ($orderItem->variant === null) {
            throw ValidationException::withMessages(['order_item_id' => ['This item can no longer be reviewed.']]);
        }

        $review = Review::create([
            'product_id' => $orderItem->variant->product_id,
            'variant_id' => $orderItem->variant_id,
            'user_id' => $request->user()->id,
            'order_item_id' => $orderItem->id,
            'rating' => $data['rating'],
            'title' => $data['title'] ?? null,
            'body' => $data['body'] ?? null,
            'status' => 'pending',
            'is_verified_purchase' => true,
        ]);

        return ApiResponse::success((new ReviewResource($review->load('user')))->resolve(), status: 201);
    }
}
