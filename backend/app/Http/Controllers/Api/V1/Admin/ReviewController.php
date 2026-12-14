<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Http\Responses\ApiResponse;
use App\Models\Review;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $reviews = Review::with(['user', 'product'])
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->latest()
            ->paginate(20);

        return ApiResponse::paginated($reviews, fn (Review $review) => array_merge(
            (new ReviewResource($review))->resolve(),
            ['product' => $review->product?->only(['id', 'name', 'slug'])],
        ));
    }

    public function updateStatus(Request $request, int $reviewId): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:pending,approved,rejected']]);
        $review = Review::findOrFail($reviewId);
        $review->update(['status' => $data['status']]);
        $this->audit->log('review.'.$data['status'], $review, [], $request);

        return ApiResponse::success((new ReviewResource($review->load('user')))->resolve());
    }

    public function destroy(Request $request, int $reviewId): JsonResponse
    {
        $review = Review::findOrFail($reviewId);
        $review->delete();
        $this->audit->log('review.deleted', $review, [], $request);

        return ApiResponse::success(['deleted' => true]);
    }
}
