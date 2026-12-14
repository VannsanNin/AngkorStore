<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $logs = AuditLog::with('user')
            ->when($request->query('action'), fn ($query, $action) => $query->where('action', 'like', "%{$action}%"))
            ->when($request->query('user_id'), fn ($query, $userId) => $query->where('user_id', $userId))
            ->latest('created_at')
            ->paginate(min(max((int) $request->query('per_page', 30), 1), 100));

        return ApiResponse::paginated($logs, fn (AuditLog $log) => [
            'id' => $log->id,
            'action' => $log->action,
            'subject_type' => $log->subject_type,
            'subject_id' => $log->subject_id,
            'changes' => $log->changes,
            'user' => $log->user?->only(['id', 'name', 'email']),
            'ip_address' => $log->ip_address,
            'created_at' => $log->created_at?->toIso8601String(),
        ]);
    }
}
