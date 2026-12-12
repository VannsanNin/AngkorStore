<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Throwable;

class HealthController extends Controller
{
    /**
     * Report the status of the API and its dependencies.
     */
    public function index(): JsonResponse
    {
        $checks = [
            'database' => $this->check(fn () => DB::select('select 1')),
            'redis' => $this->check(fn () => Redis::connection()->ping()),
        ];

        $healthy = ! in_array('failed', $checks, true);

        return response()->json([
            'success' => $healthy,
            'data' => [
                'status' => $healthy ? 'ok' : 'unavailable',
                'checks' => $checks,
            ],
            'meta' => [
                'timestamp' => now()->toIso8601String(),
            ],
        ], $healthy ? 200 : 503);
    }

    /**
     * Run one dependency probe. Return "ok" or "failed".
     */
    private function check(callable $probe): string
    {
        try {
            $probe();

            return 'ok';
        } catch (Throwable $exception) {
            Log::error('Health check failed', [
                'message' => $exception->getMessage(),
            ]);

            return 'failed';
        }
    }
}
