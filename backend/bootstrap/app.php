<?php

use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Responses\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => EnsureUserHasRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $shouldReturnJson = static fn (Request $request): bool => $request->is('api/*') || $request->expectsJson();

        $exceptions->shouldRenderJsonWhen($shouldReturnJson);

        $exceptions->render(function (ValidationException $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            return ApiResponse::error(
                ApiResponse::VALIDATION_FAILED,
                'The given data was invalid.',
                $exception->errors(),
                422,
            );
        });

        $exceptions->render(function (AuthenticationException $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            return ApiResponse::error(
                ApiResponse::UNAUTHENTICATED,
                'Authentication is required to access this resource.',
                status: 401,
            );
        });

        $exceptions->render(function (AuthorizationException $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            return ApiResponse::error(
                ApiResponse::FORBIDDEN,
                'You are not allowed to perform this action.',
                status: 403,
            );
        });

        $exceptions->render(function (ModelNotFoundException $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            return ApiResponse::error(
                ApiResponse::NOT_FOUND,
                'The requested resource was not found.',
                status: 404,
            );
        });

        $exceptions->render(function (NotFoundHttpException $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            return ApiResponse::error(
                ApiResponse::NOT_FOUND,
                'The requested endpoint was not found.',
                status: 404,
            );
        });

        $exceptions->render(function (MethodNotAllowedHttpException $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            return ApiResponse::error(
                ApiResponse::METHOD_NOT_ALLOWED,
                'This HTTP method is not allowed for the requested endpoint.',
                status: 405,
            );
        });

        $exceptions->render(function (ThrottleRequestsException $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            $retryAfter = $exception->getHeaders()['Retry-After'] ?? null;

            return ApiResponse::error(
                ApiResponse::TOO_MANY_REQUESTS,
                'Too many requests. Please slow down and try again later.',
                $retryAfter === null ? null : ['retry_after' => $retryAfter],
                429,
            );
        });

        $exceptions->render(function (HttpExceptionInterface $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            $status = $exception->getStatusCode();
            $message = $exception->getMessage();

            $code = match ($status) {
                401 => ApiResponse::UNAUTHENTICATED,
                403 => ApiResponse::FORBIDDEN,
                404 => ApiResponse::NOT_FOUND,
                405 => ApiResponse::METHOD_NOT_ALLOWED,
                429 => ApiResponse::TOO_MANY_REQUESTS,
                default => ApiResponse::HTTP_ERROR,
            };

            return ApiResponse::error(
                $code,
                $message !== '' ? $message : 'The request could not be completed.',
                status: $status,
            );
        });

        $exceptions->render(function (Throwable $exception, Request $request) use ($shouldReturnJson): ?JsonResponse {
            if (! $shouldReturnJson($request)) {
                return null;
            }

            return ApiResponse::error(
                ApiResponse::SERVER_ERROR,
                'An unexpected error occurred. Please try again later.',
                status: 500,
            );
        });
    })->create();
