<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('app:seed-if-empty', function () {
    if (User::query()->exists()) {
        $this->info('Database already contains data; skipping seed.');

        return 0;
    }

    $this->info('Seeding the store database...');
    $this->call('db:seed', ['--force' => true]);

    return 0;
})->purpose('Seed the database only when it is empty');
