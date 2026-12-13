<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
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

        if (! $healthy) {
            return ApiResponse::error(
                ApiResponse::SERVICE_UNAVAILABLE,
                'One or more dependencies are unavailable.',
                ['checks' => $checks],
                503,
            );
        }

        return ApiResponse::success([
            'status' => 'ok',
            'checks' => $checks,
        ]);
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
