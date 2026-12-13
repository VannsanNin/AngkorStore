<?php

namespace Tests\Unit;

use App\Http\Responses\ApiResponse;
use Illuminate\Pagination\LengthAwarePaginator;
use Tests\TestCase;

class ApiResponseTest extends TestCase
{
    public function test_success_response_uses_the_shared_envelope(): void
    {
        $response = ApiResponse::success(['id' => 7], ['source' => 'test']);

        $payload = $response->getData(true);

        $this->assertSame(200, $response->getStatusCode());
        $this->assertTrue($payload['success']);
        $this->assertSame(['id' => 7], $payload['data']);
        $this->assertSame('test', $payload['meta']['source']);
        $this->assertArrayHasKey('timestamp', $payload['meta']);
        $this->assertArrayNotHasKey('links', $payload);
    }

    public function test_error_response_uses_the_shared_envelope(): void
    {
        $response = ApiResponse::error(
            ApiResponse::NOT_FOUND,
            'The requested resource was not found.',
            ['id' => 99],
            404,
        );

        $payload = $response->getData(true);

        $this->assertSame(404, $response->getStatusCode());
        $this->assertFalse($payload['success']);
        $this->assertSame('NOT_FOUND', $payload['error']['code']);
        $this->assertSame('The requested resource was not found.', $payload['error']['message']);
        $this->assertSame(['id' => 99], $payload['error']['details']);
        $this->assertArrayHasKey('timestamp', $payload['meta']);
    }

    public function test_error_response_always_has_a_details_key(): void
    {
        $payload = ApiResponse::error('CUSTOM_ERROR', 'Something failed.')->getData(true);

        $this->assertArrayHasKey('details', $payload['error']);
        $this->assertNull($payload['error']['details']);
    }

    public function test_paginated_response_includes_metadata_and_links(): void
    {
        $paginator = new LengthAwarePaginator(
            [['id' => 1], ['id' => 2]],
            5,
            2,
            1,
            ['path' => 'http://localhost/api/v1/products'],
        );

        $response = ApiResponse::paginated($paginator);

        $payload = $response->getData(true);

        $this->assertSame(200, $response->getStatusCode());
        $this->assertTrue($payload['success']);
        $this->assertSame([['id' => 1], ['id' => 2]], $payload['data']);
        $this->assertSame(
            [
                'current_page' => 1,
                'per_page' => 2,
                'total' => 5,
                'last_page' => 3,
                'from' => 1,
                'to' => 2,
            ],
            $payload['meta']['pagination'],
        );
        $this->assertSame('http://localhost/api/v1/products?page=1', $payload['links']['first']);
        $this->assertNull($payload['links']['prev']);
        $this->assertSame('http://localhost/api/v1/products?page=2', $payload['links']['next']);
        $this->assertSame('http://localhost/api/v1/products?page=3', $payload['links']['last']);
    }
}
