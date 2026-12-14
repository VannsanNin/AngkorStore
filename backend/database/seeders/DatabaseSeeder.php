<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            UserSeeder::class,
            CatalogSeeder::class,
            CouponSeeder::class,
            ContentSeeder::class,
            OrderSeeder::class,
            ReviewSeeder::class,
        ]);

        $admin = User::where('email', 'admin@angkorstore.test')->first();

        if ($admin !== null && AuditLog::count() === 0) {
            foreach ([
                ['action' => 'settings.updated', 'changes' => ['tax_rate' => '0']],
                ['action' => 'product.created', 'changes' => ['name' => 'iPhone 15 128GB']],
                ['action' => 'order.status_changed', 'changes' => ['status' => 'delivered']],
            ] as $log) {
                AuditLog::create($log + [
                    'user_id' => $admin->id,
                    'ip_address' => '127.0.0.1',
                    'created_at' => now()->subHours(random_int(1, 48)),
                ]);
            }
        }
    }
}
