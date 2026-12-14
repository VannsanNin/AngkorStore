<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\ContactMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContactController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $messages = ContactMessage::query()
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->latest()
            ->paginate(min(max((int) $request->query('per_page', 20), 1), 100));

        return ApiResponse::paginated($messages);
    }

    public function updateStatus(Request $request, int $messageId): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:new,read,replied,closed']]);
        $message = ContactMessage::findOrFail($messageId);
        $message->update(['status' => $data['status']]);

        return ApiResponse::success($message);
    }
}
