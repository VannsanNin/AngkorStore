<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            ['name' => 'Super Admin', 'slug' => 'admin', 'description' => 'Full access to every part of the store.'],
            ['name' => 'Manager', 'slug' => 'manager', 'description' => 'Manages catalogue, orders, customers and content.'],
            ['name' => 'Staff', 'slug' => 'staff', 'description' => 'Handles day-to-day order processing.'],
            ['name' => 'Customer', 'slug' => 'customer', 'description' => 'Shopper account with no admin access.'],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(['slug' => $role['slug']], $role);
        }
    }
}
