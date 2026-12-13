<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;
use Symfony\Component\HttpFoundation\Response;

/**
 * Builds every JSON response returned by the API.
 *
 * The same envelope is used for success, error, validation and pagination
 * responses so clients only need to learn one format.
 */
final class ApiResponse
{
    public const VALIDATION_FAILED = 'VALIDATION_FAILED';

    public const UNAUTHENTICATED = 'UNAUTHENTICATED';

    public const FORBIDDEN = 'FORBIDDEN';

    public const NOT_FOUND = 'NOT_FOUND';

    public const METHOD_NOT_ALLOWED = 'METHOD_NOT_ALLOWED';

    public const TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS';

    public const SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE';

    public const SERVER_ERROR = 'SERVER_ERROR';

    public const HTTP_ERROR = 'HTTP_ERROR';

    /**
     * Build a successful response.
     *
     * @param  array<string, mixed>  $meta
     * @param  array<string, string|null>  $links
     */
    public static function success(
        mixed $data = null,
        array $meta = [],
        array $links = [],
        int $status = Response::HTTP_OK,
    ): JsonResponse {
        $payload = [
            'success' => true,
            'data' => $data,
            'meta' => self::meta($meta),
        ];

        if ($links !== []) {
            $payload['links'] = $links;
        }

        return response()->json($payload, $status);
    }

    /**
     * Build an error response.
     *
     * @param  array<string, mixed>|null  $details
     * @param  array<string, mixed>  $meta
     */
    public static function error(
        string $code,
        string $message,
        ?array $details = null,
        int $status = Response::HTTP_BAD_REQUEST,
        array $meta = [],
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'error' => [
                'code' => $code,
                'message' => $message,
                'details' => $details,
            ],
            'meta' => self::meta($meta),
        ], $status);
    }

    /**
     * Build a paginated successful response.
     *
     * @param  LengthAwarePaginator<int, mixed>  $paginator
     * @param  (callable(mixed): mixed)|null  $transform
     * @param  array<string, mixed>  $meta
     */
    public static function paginated(
        LengthAwarePaginator $paginator,
        ?callable $transform = null,
        array $meta = [],
    ): JsonResponse {
        $items = $paginator->getCollection();

        if ($transform !== null) {
            $items = $items->map($transform);
        }

        $meta['pagination'] = [
            'current_page' => $paginator->currentPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'last_page' => $paginator->lastPage(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
        ];

        return self::success(
            $items->values()->all(),
            $meta,
            [
                'first' => $paginator->url(1),
                'prev' => $paginator->previousPageUrl(),
                'next' => $paginator->nextPageUrl(),
                'last' => $paginator->url($paginator->lastPage()),
            ],
        );
    }

    /**
     * Add the shared metadata to a response.
     *
     * @param  array<string, mixed>  $meta
     * @return array<string, mixed>
     */
    private static function meta(array $meta): array
    {
        return array_merge(['timestamp' => now()->toIso8601String()], $meta);
    }
}
