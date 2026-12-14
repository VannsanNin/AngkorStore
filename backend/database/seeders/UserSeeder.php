<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $roles = Role::pluck('id', 'slug');

        $admin = User::updateOrCreate(
            ['email' => 'admin@angkorstore.test'],
            [
                'name' => 'Sok Dara',
                'phone' => '+85510000001',
                'password' => Hash::make('password'),
                'status' => 'active',
                'email_verified_at' => now(),
            ],
        );
        $admin->roles()->syncWithoutDetaching([$roles['admin']]);

        $manager = User::updateOrCreate(
            ['email' => 'manager@angkorstore.test'],
            [
                'name' => 'Chan Srey',
                'phone' => '+85510000002',
                'password' => Hash::make('password'),
                'status' => 'active',
                'email_verified_at' => now(),
            ],
        );
        $manager->roles()->syncWithoutDetaching([$roles['manager']]);

        $staff = User::updateOrCreate(
            ['email' => 'staff@angkorstore.test'],
            [
                'name' => 'Vannak Heng',
                'phone' => '+85510000003',
                'password' => Hash::make('password'),
                'status' => 'active',
                'email_verified_at' => now(),
            ],
        );
        $staff->roles()->syncWithoutDetaching([$roles['staff']]);

        $customers = [
            ['name' => 'Sophea Meas', 'email' => 'customer@angkorstore.test', 'phone' => '+85511000001'],
            ['name' => 'Kosal Chea', 'email' => 'kosal@example.com', 'phone' => '+85511000002'],
            ['name' => 'Bopha Lim', 'email' => 'bopha@example.com', 'phone' => '+85511000003'],
            ['name' => 'Rithy Ngo', 'email' => 'rithy@example.com', 'phone' => '+85511000004'],
            ['name' => 'Sina Tan', 'email' => 'sina@example.com', 'phone' => '+85511000005'],
        ];

        foreach ($customers as $customer) {
            $user = User::updateOrCreate(
                ['email' => $customer['email']],
                [
                    'name' => $customer['name'],
                    'phone' => $customer['phone'],
                    'password' => Hash::make('password'),
                    'status' => 'active',
                    'email_verified_at' => now(),
                ],
            );
            $user->roles()->syncWithoutDetaching([$roles['customer']]);

            $user->addresses()->updateOrCreate(
                ['label' => 'Home'],
                [
                    'recipient_name' => $customer['name'],
                    'phone' => $customer['phone'],
                    'address_line_1' => 'St. 271, Sangkat Toul Tom Poung',
                    'village' => 'Toul Tom Poung',
                    'commune' => 'Toul Tom Poung',
                    'district' => 'Chamkar Mon',
                    'province' => 'Phnom Penh',
                    'postal_code' => '120101',
                    'country_code' => 'KH',
                    'is_default_shipping' => true,
                    'is_default_billing' => true,
                ],
            );
        }
    }
}
