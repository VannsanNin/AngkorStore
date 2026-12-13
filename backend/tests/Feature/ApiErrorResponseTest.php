<?php

namespace Tests\Feature;

use App\Http\Responses\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use RuntimeException;
use Tests\TestCase;

class ApiErrorResponseTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Route::post('/api/v1/_test/validation', function (Request $request) {
            $request->validate([
                'email' => ['required', 'email'],
            ]);

            return ApiResponse::success(['valid' => true]);
        });

        Route::get('/api/v1/_test/failure', function () {
            throw new RuntimeException('Test failure');
        });
    }

    public function test_unknown_api_endpoint_returns_the_not_found_envelope(): void
    {
        $this->getJson('/api/v1/does-not-exist')
            ->assertNotFound()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', ApiResponse::NOT_FOUND)
            ->assertJsonPath('error.message', 'The requested endpoint was not found.')
            ->assertJsonPath('error.details', null)
            ->assertJsonStructure(['meta' => ['timestamp']]);
    }

    public function test_validation_failure_returns_field_errors(): void
    {
        $this->postJson('/api/v1/_test/validation', ['email' => 'not-an-email'])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', ApiResponse::VALIDATION_FAILED)
            ->assertJsonPath('error.message', 'The given data was invalid.')
            ->assertJsonStructure(['error' => ['details' => ['email']]]);
    }

    public function test_wrong_http_method_returns_the_method_not_allowed_envelope(): void
    {
        $this->postJson('/api/v1/health')
            ->assertStatus(405)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', ApiResponse::METHOD_NOT_ALLOWED);
    }

    public function test_unexpected_exception_returns_the_server_error_envelope(): void
    {
        $this->getJson('/api/v1/_test/failure')
            ->assertStatus(500)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', ApiResponse::SERVER_ERROR)
            ->assertJsonPath('error.message', 'An unexpected error occurred. Please try again later.');
    }
}
