<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Banner;
use App\Services\AuditLogger;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BannerController extends Controller
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ImageService $images,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::success(Banner::orderBy('sort_order')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        if ($request->hasFile('image')) {
            $data['image_path'] = $this->images->store($request->file('image'), 'banners')['path'];
        }

        $banner = Banner::create($data);
        $this->audit->log('banner.created', $banner, [], $request);

        return ApiResponse::success($banner, status: 201);
    }

    public function update(Request $request, int $bannerId): JsonResponse
    {
        $banner = Banner::findOrFail($bannerId);
        $data = $this->validated($request, true);

        if ($request->hasFile('image')) {
            $this->images->delete($banner->image_path);
            $data['image_path'] = $this->images->store($request->file('image'), 'banners')['path'];
        }

        $banner->update($data);
        $this->audit->log('banner.updated', $banner, [], $request);

        return ApiResponse::success($banner->fresh());
    }

    public function destroy(Request $request, int $bannerId): JsonResponse
    {
        $banner = Banner::findOrFail($bannerId);
        $this->images->delete($banner->image_path);
        $banner->delete();
        $this->audit->log('banner.deleted', $banner, [], $request);

        return ApiResponse::success(['deleted' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, bool $partial = false): array
    {
        return $request->validate([
            'title' => [$partial ? 'sometimes' : 'required', 'string', 'max:190'],
            'title_km' => ['nullable', 'string', 'max:190'],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'subtitle_km' => ['nullable', 'string', 'max:255'],
            'link_url' => ['nullable', 'string', 'max:255'],
            'position' => ['nullable', 'string', 'max:30'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);
    }
}
