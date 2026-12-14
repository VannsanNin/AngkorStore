<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogger
{
    public function log(string $action, ?object $subject = null, array $changes = [], ?Request $request = null): void
    {
        AuditLog::create([
            'user_id' => auth('api')->id() ?? auth()->id(),
            'action' => $action,
            'subject_type' => $subject !== null ? $subject::class : null,
            'subject_id' => $subject->id ?? null,
            'changes' => $changes === [] ? null : $changes,
            'ip_address' => $request?->ip(),
            'created_at' => now(),
        ]);
    }
}
