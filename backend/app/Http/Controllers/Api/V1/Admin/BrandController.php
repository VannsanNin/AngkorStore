<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Brand;
use App\Services\AuditLogger;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BrandController extends Controller
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ImageService $images,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::success(Brand::withCount('products')->orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:190'],
            'slug' => ['nullable', 'string', 'max:190', 'unique:brands,slug'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'is_active' => ['boolean'],
        ]);

        if ($request->hasFile('logo')) {
            $data['logo_path'] = $this->images->store($request->file('logo'), 'brands')['path'];
        }

        $data['slug'] ??= Str::slug($data['name']);
        unset($data['logo']);

        $brand = Brand::create($data);
        $this->audit->log('brand.created', $brand, [], $request);

        return ApiResponse::success($brand, status: 201);
    }

    public function update(Request $request, int $brandId): JsonResponse
    {
        $brand = Brand::findOrFail($brandId);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:190'],
            'slug' => ['nullable', 'string', 'max:190', 'unique:brands,slug,'.$brand->id],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'is_active' => ['boolean'],
        ]);

        if ($request->hasFile('logo')) {
            $this->images->delete($brand->logo_path);
            $data['logo_path'] = $this->images->store($request->file('logo'), 'brands')['path'];
        }

        if (empty($data['slug'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        unset($data['logo']);
        $brand->update($data);
        $this->audit->log('brand.updated', $brand, [], $request);

        return ApiResponse::success($brand->fresh());
    }

    public function destroy(Request $request, int $brandId): JsonResponse
    {
        $brand = Brand::findOrFail($brandId);
        $brand->delete();
        $this->audit->log('brand.deleted', $brand, [], $request);

        return ApiResponse::success(['deleted' => true]);
    }
}
