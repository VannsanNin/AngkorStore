<?php

namespace App\Services;

use App\Models\StoreSetting;

class CurrencyService
{
    public function rate(): float
    {
        return (float) StoreSetting::get('khr_rate', '4100');
    }

    public function base(): string
    {
        return (string) StoreSetting::get('base_currency', 'USD');
    }

    public function convert(float $amount, string $from = 'USD', string $to = 'KHR'): float
    {
        if (strtoupper($from) === strtoupper($to)) {
            return round($amount, 2);
        }

        $rate = $this->rate();

        if (strtoupper($from) === 'USD' && strtoupper($to) === 'KHR') {
            return round($amount * $rate, 0);
        }

        if (strtoupper($from) === 'KHR' && strtoupper($to) === 'USD') {
            return round($amount / max($rate, 1), 2);
        }

        return round($amount, 2);
    }

    /** @return array<string, float|string> */
    public function display(float $usd): array
    {
        return [
            'usd' => round($usd, 2),
            'khr' => $this->convert($usd, 'USD', 'KHR'),
            'rate' => $this->rate(),
        ];
    }
}
