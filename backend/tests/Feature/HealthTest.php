<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_endpoint_returns_ok_when_dependencies_respond(): void
    {
        DB::shouldReceive('select')->once()->with('select 1')->andReturn([]);

        $connection = Mockery::mock();
        $connection->shouldReceive('ping')->once()->andReturn(true);
        Redis::shouldReceive('connection')->once()->andReturn($connection);

        $response = $this->getJson('/api/v1/health');

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'ok')
            ->assertJsonPath('data.checks.database', 'ok')
            ->assertJsonPath('data.checks.redis', 'ok')
            ->assertJsonStructure(['meta' => ['timestamp']]);
    }

    public function test_health_endpoint_reports_database_failure(): void
    {
        DB::shouldReceive('select')->once()->andThrow(new RuntimeException('database down'));

        $connection = Mockery::mock();
        $connection->shouldReceive('ping')->once()->andReturn(true);
        Redis::shouldReceive('connection')->once()->andReturn($connection);

        $response = $this->getJson('/api/v1/health');

        $response
            ->assertStatus(503)
            ->assertJsonPath('success', false)
            ->assertJsonPath('data.status', 'unavailable')
            ->assertJsonPath('data.checks.database', 'failed')
            ->assertJsonPath('data.checks.redis', 'ok');
    }

    public function test_health_endpoint_reports_redis_failure(): void
    {
        DB::shouldReceive('select')->once()->andReturn([]);
        Redis::shouldReceive('connection')->once()->andThrow(new RuntimeException('redis down'));

        $response = $this->getJson('/api/v1/health');

        $response
            ->assertStatus(503)
            ->assertJsonPath('success', false)
            ->assertJsonPath('data.checks.database', 'ok')
            ->assertJsonPath('data.checks.redis', 'failed');
    }
}
