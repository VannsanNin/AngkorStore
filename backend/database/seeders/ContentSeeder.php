<?php

namespace Database\Seeders;

use App\Models\Banner;
use App\Models\ContactMessage;
use App\Models\DeliveryZone;
use App\Models\StoreSetting;
use Illuminate\Database\Seeder;

class ContentSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            'store_name' => 'AngkorStore',
            'store_name_km' => 'អង្គរ ស្តូរ',
            'store_email' => 'support@angkorstore.test',
            'store_phone' => '+855 12 345 678',
            'store_address' => 'Street 271, Phnom Penh, Cambodia',
            'base_currency' => 'USD',
            'khr_rate' => '4100',
            'tax_rate' => '0',
            'free_shipping_threshold' => '50',
            'default_shipping_fee' => '2.00',
            'low_stock_threshold' => '5',
            'social_facebook' => 'https://facebook.com/angkorstore',
            'social_instagram' => 'https://instagram.com/angkorstore',
        ];

        foreach ($settings as $key => $value) {
            StoreSetting::set($key, $value, $this->groupFor($key));
        }

        $banners = [
            ['title' => "Cambodia's favourite online store", 'title_km' => 'ហាងអនឡាញពេញនិយម', 'subtitle' => 'Free delivery in Phnom Penh over $50', 'subtitle_km' => 'ដឹកជញ្ជូនឥតគិតថ្លៃ', 'image_path' => 'uploads/banners/hero-1.jpg', 'link_url' => '/products', 'position' => 'home_hero', 'sort_order' => 1],
            ['title' => 'Khmer New Year Sale', 'title_km' => 'បុណ្យចូលឆ្នាំខ្មែរ', 'subtitle' => 'Up to 40% off selected items', 'subtitle_km' => 'បញ្ចុះតម្លៃដល់ ៤០%', 'image_path' => 'uploads/banners/hero-2.jpg', 'link_url' => '/products?sort=price_asc', 'position' => 'home_hero', 'sort_order' => 2],
            ['title' => 'Fast delivery', 'title_km' => 'ដឹកជញ្ជូនរហ័ស', 'subtitle' => 'Same-day delivery in Phnom Penh', 'subtitle_km' => 'ដឹកជញ្ជូនថ្ងៃតែមួយ', 'image_path' => 'uploads/banners/hero-3.jpg', 'link_url' => '/products', 'position' => 'home_hero', 'sort_order' => 3],
        ];

        foreach ($banners as $banner) {
            Banner::updateOrCreate(['title' => $banner['title']], $banner + ['is_active' => true]);
        }

        $zones = [
            ['name' => 'Phnom Penh', 'province' => 'Phnom Penh', 'fee' => 1.50, 'estimated_days' => 1],
            ['name' => 'Siem Reap', 'province' => 'Siem Reap', 'fee' => 3.00, 'estimated_days' => 2],
            ['name' => 'Battambang', 'province' => 'Battambang', 'fee' => 3.50, 'estimated_days' => 3],
            ['name' => 'Sihanoukville', 'province' => 'Preah Sihanouk', 'fee' => 4.00, 'estimated_days' => 3],
            ['name' => 'Other provinces', 'province' => null, 'fee' => 4.50, 'estimated_days' => 4],
        ];

        foreach ($zones as $zone) {
            DeliveryZone::updateOrCreate(['name' => $zone['name']], $zone + ['is_active' => true]);
        }

        $messages = [
            ['name' => 'Dara Sok', 'email' => 'dara@example.com', 'phone' => '+85512000111', 'subject' => 'Delivery to Siem Reap', 'message' => 'Do you deliver electronics to Siem Reap within two days?', 'status' => 'new'],
            ['name' => 'Mealea Chan', 'email' => 'mealea@example.com', 'phone' => null, 'subject' => 'Bulk order request', 'message' => 'I would like a quote for 50 office chairs.', 'status' => 'read'],
        ];

        foreach ($messages as $message) {
            ContactMessage::updateOrCreate(
                ['email' => $message['email'], 'subject' => $message['subject']],
                $message,
            );
        }
    }

    private function groupFor(string $key): string
    {
        return match (true) {
            str_contains($key, 'shipping'), str_contains($key, 'tax'), str_contains($key, 'currency'), str_contains($key, 'khr') => 'commerce',
            default => 'general',
        };
    }
}
