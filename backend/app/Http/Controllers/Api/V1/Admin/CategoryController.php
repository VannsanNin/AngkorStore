<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\ProductCategory;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(): JsonResponse
    {
        $categories = ProductCategory::withCount('products')->orderBy('position')->get();

        return ApiResponse::success($categories);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['slug'] ??= Str::slug($data['name']);

        $category = new ProductCategory($data);
        $category->save();
        $this->audit->log('category.created', $category, [], $request);

        return ApiResponse::success($category, status: 201);
    }

    public function update(Request $request, int $categoryId): JsonResponse
    {
        $category = ProductCategory::findOrFail($categoryId);
        $data = $this->validated($request, $category->id);

        if (empty($data['slug']) && isset($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        $category->fill($data);
        $category->save();
        $this->audit->log('category.updated', $category, [], $request);

        return ApiResponse::success($category->fresh());
    }

    public function destroy(Request $request, int $categoryId): JsonResponse
    {
        $category = ProductCategory::findOrFail($categoryId);
        $category->delete();
        $this->audit->log('category.deleted', $category, [], $request);

        return ApiResponse::success(['deleted' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?int $id = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:190'],
            'name_km' => ['nullable', 'string', 'max:190'],
            'slug' => ['nullable', 'string', 'max:190', 'unique:product_categories,slug'.($id !== null ? ",{$id}" : '')],
            'parent_id' => ['nullable', 'integer', 'exists:product_categories,id'],
            'description' => ['nullable', 'string'],
            'position' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);
    }
}
