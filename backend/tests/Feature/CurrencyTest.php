<?php

namespace Tests\Feature;

use App\Models\StoreSetting;
use App\Services\CurrencyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CurrencyTest extends TestCase
{
    use RefreshDatabase;

    public function test_configured_rate_converts_usd_to_khr(): void
    {
        StoreSetting::set('khr_rate', '4100');

        $service = app(CurrencyService::class);

        $this->assertSame(41000.0, $service->convert(10, 'USD', 'KHR'));
        $this->assertSame(10.0, $service->convert(41000, 'KHR', 'USD'));
    }

    public function test_display_returns_both_currencies(): void
    {
        StoreSetting::set('khr_rate', '4000');

        $display = app(CurrencyService::class)->display(12.5);

        $this->assertSame(12.5, $display['usd']);
        $this->assertSame(50000.0, $display['khr']);
    }
}
