<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categories = $this->seedCategories();
        $brands = $this->seedBrands();

        $products = $this->products();
        $imagePool = array_map(fn (int $i) => "uploads/products/p{$i}.jpg", range(1, 12));

        foreach ($products as $index => $row) {
            $category = $categories[$row['category']];
            $brand = $brands[$row['brand']] ?? null;

            $product = Product::updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'name_km' => $row['name_km'],
                    'category_id' => $category->id,
                    'brand_id' => $brand?->id,
                    'short_description' => $row['short'],
                    'short_description_km' => $row['short_km'] ?? null,
                    'description' => $row['description'] ?? $row['short'],
                    'description_km' => $row['description_km'] ?? null,
                    'status' => 'active',
                    'is_featured' => $row['featured'] ?? false,
                    'meta_title' => $row['name'].' | AngkorStore',
                    'meta_description' => Str::limit($row['short'], 150),
                    'published_at' => now()->subDays($index),
                ],
            );

            if ($product->images()->count() === 0) {
                $image = $imagePool[$index % count($imagePool)];
                $product->images()->create(['path' => $image, 'alt' => $row['name'], 'position' => 0]);
                $product->images()->create([
                    'path' => $imagePool[($index + 3) % count($imagePool)],
                    'alt' => $row['name'].' detail',
                    'position' => 1,
                ]);
            }

            $options = $this->optionsFor($row['variant'], (float) $row['price']);
            foreach ($options as $optionIndex => $option) {
                $sku = 'AS-'.str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT).'-'.strtoupper(Str::substr(Str::slug($option['label'], ''), 0, 8));

                $variant = ProductVariant::updateOrCreate(
                    ['sku' => $sku],
                    [
                        'product_id' => $product->id,
                        'name' => $option['label'] === 'Default' ? null : $option['label'],
                        'price' => $option['price'],
                        'compare_at_price' => $row['compare'] ?? null,
                        'currency' => 'USD',
                        'weight_grams' => $row['weight'] ?? null,
                        'option_values' => $option['label'] === 'Default' ? null : ['option' => $option['label']],
                        'is_active' => true,
                    ],
                );

                $stock = $this->stockFor($index + $optionIndex);
                $variant->stockItem()->updateOrCreate(
                    ['variant_id' => $variant->id],
                    [
                        'quantity_on_hand' => $stock,
                        'quantity_reserved' => 0,
                        'low_stock_threshold' => 5,
                    ],
                );
            }
        }
    }

    /**
     * @return array<string, ProductCategory>
     */
    private function seedCategories(): array
    {
        $tree = [
            'fashion' => ['name' => 'Fashion', 'name_km' => 'ម៉ូដ', 'children' => [
                'fashion-men' => ['name' => 'Men', 'name_km' => 'បុរស'],
                'fashion-women' => ['name' => 'Women', 'name_km' => 'ស្ត្រី'],
            ]],
            'electronics' => ['name' => 'Electronics', 'name_km' => 'អេឡិចត្រូនិក', 'children' => [
                'electronics-phones' => ['name' => 'Phones', 'name_km' => 'ទូរស័ព្ទ'],
                'electronics-laptops' => ['name' => 'Laptops', 'name_km' => 'កុំព្យូទ័រ'],
                'electronics-audio' => ['name' => 'Audio', 'name_km' => 'សំឡេង'],
            ]],
            'beauty' => ['name' => 'Beauty', 'name_km' => 'សម្ផស្ស', 'children' => [
                'beauty-skincare' => ['name' => 'Skincare', 'name_km' => 'ថែរក្សាស្បែក'],
                'beauty-makeup' => ['name' => 'Makeup', 'name_km' => 'គ្រឿងសម្អាង'],
            ]],
            'home' => ['name' => 'Home & Living', 'name_km' => 'ផ្ទះ', 'children' => [
                'home-kitchen' => ['name' => 'Kitchen', 'name_km' => 'ផ្ទះបាយ'],
                'home-furniture' => ['name' => 'Furniture', 'name_km' => 'គ្រឿងសង្ហារឹម'],
            ]],
            'sports' => ['name' => 'Sports & Outdoors', 'name_km' => 'កីឡា'],
            'groceries' => ['name' => 'Groceries', 'name_km' => 'គ្រឿងទេស'],
            'toys-books' => ['name' => 'Toys & Books', 'name_km' => 'ប្រដាប់ក្មេងលេង'],
        ];

        $result = [];
        $position = 0;

        foreach ($tree as $slug => $data) {
            $parent = ProductCategory::updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $data['name'],
                    'name_km' => $data['name_km'],
                    'parent_id' => null,
                    'position' => $position++,
                    'is_active' => true,
                ],
            );
            $result[$slug] = $parent;

            foreach ($data['children'] ?? [] as $childSlug => $child) {
                $result[$childSlug] = ProductCategory::updateOrCreate(
                    ['slug' => $childSlug],
                    [
                        'name' => $child['name'],
                        'name_km' => $child['name_km'],
                        'parent_id' => $parent->id,
                        'position' => $position++,
                        'is_active' => true,
                    ],
                );
            }
        }

        return $result;
    }

    /**
     * @return array<string, Brand>
     */
    private function seedBrands(): array
    {
        $names = [
            'Apple', 'Samsung', 'Xiaomi', 'Sony', 'Nike', 'Adidas', 'Uniqlo', "Levi's",
            'Dell', 'Asus', 'JBL', 'Anker', "L'Oréal", 'CeraVe', 'La Roche-Posay', 'Maybelline',
            'MAC', 'Philips', 'IKEA', 'Giant', 'Nestlé', 'Coca-Cola', 'LEGO', 'H&M',
        ];

        $brands = [];
        foreach ($names as $name) {
            $brands[$name] = Brand::updateOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'is_active' => true],
            );
        }

        return $brands;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function products(): array
    {
        return [
            ['name' => 'Classic Cotton T-Shirt', 'name_km' => 'អាវយឺតកប្បាស', 'slug' => 'classic-cotton-tshirt', 'category' => 'fashion-men', 'brand' => 'Uniqlo', 'price' => 12.90, 'variant' => 'size', 'featured' => true, 'short' => 'Soft combed cotton crew-neck tee for everyday wear.'],
            ['name' => 'Slim Fit Denim Jeans', 'name_km' => 'ខោខូវប៊យ', 'slug' => 'slim-fit-denim-jeans', 'category' => 'fashion-men', 'brand' => "Levi's", 'price' => 54.90, 'compare' => 69.90, 'variant' => 'size', 'short' => 'Stretch denim with a modern slim cut.'],
            ['name' => 'Dri-FIT Running Shorts', 'name_km' => 'ខោរត់', 'slug' => 'dri-fit-running-shorts', 'category' => 'fashion-men', 'brand' => 'Nike', 'price' => 24.90, 'variant' => 'size', 'short' => 'Lightweight shorts with sweat-wicking fabric.'],
            ['name' => 'Oxford Formal Shirt', 'name_km' => 'អាវយឺតផ្លូវការ', 'slug' => 'oxford-formal-shirt', 'category' => 'fashion-men', 'brand' => 'Uniqlo', 'price' => 29.90, 'variant' => 'size', 'short' => 'Breathable Oxford cotton for the office.'],

            ['name' => 'Floral Summer Dress', 'name_km' => 'រ៉ូបរដូវក្តៅ', 'slug' => 'floral-summer-dress', 'category' => 'fashion-women', 'brand' => 'H&M', 'price' => 34.90, 'variant' => 'size', 'featured' => true, 'short' => 'Flowy viscose dress with a floral print.'],
            ['name' => 'Silk Blend Scarf', 'name_km' => 'កន្សែងសូត្រ', 'slug' => 'silk-blend-scarf', 'category' => 'fashion-women', 'brand' => 'H&M', 'price' => 18.50, 'variant' => 'color', 'short' => 'Hand-finished silk blend scarf.'],
            ['name' => 'Oversized Denim Jacket', 'name_km' => 'អាវខូវប៊យ', 'slug' => 'oversized-denim-jacket', 'category' => 'fashion-women', 'brand' => "Levi's", 'price' => 59.90, 'compare' => 79.90, 'variant' => 'size', 'short' => 'Relaxed fit denim jacket with a vintage wash.'],

            ['name' => 'iPhone 15 128GB', 'name_km' => 'អាយហ្វូន 15', 'slug' => 'iphone-15', 'category' => 'electronics-phones', 'brand' => 'Apple', 'price' => 899.00, 'variant' => 'storage', 'featured' => true, 'short' => 'A16 Bionic chip, Dynamic Island and USB-C.'],
            ['name' => 'Samsung Galaxy A54', 'name_km' => 'សាំសុង ហ្គាឡាក់ស៊ី A54', 'slug' => 'samsung-galaxy-a54', 'category' => 'electronics-phones', 'brand' => 'Samsung', 'price' => 329.00, 'compare' => 379.00, 'variant' => 'storage', 'featured' => true, 'short' => '5G phone with a 50MP OIS camera.'],
            ['name' => 'Xiaomi Redmi Note 13', 'name_km' => 'ស៊ីអាវមី រ៉េដមី Note 13', 'slug' => 'xiaomi-redmi-note-13', 'category' => 'electronics-phones', 'brand' => 'Xiaomi', 'price' => 249.00, 'variant' => 'storage', 'short' => '120Hz AMOLED display and 33W fast charging.'],
            ['name' => 'iPhone 15 Pro Max', 'name_km' => 'អាយហ្វូន 15 ប្រូម៉ាក', 'slug' => 'iphone-15-pro-max', 'category' => 'electronics-phones', 'brand' => 'Apple', 'price' => 1199.00, 'variant' => 'storage', 'featured' => true, 'short' => 'Titanium design with the A17 Pro chip.'],

            ['name' => 'MacBook Air M2 13"', 'name_km' => 'ម៉ាកប៊ុក អែម២', 'slug' => 'macbook-air-m2', 'category' => 'electronics-laptops', 'brand' => 'Apple', 'price' => 1099.00, 'variant' => 'storage', 'featured' => true, 'short' => 'Fanless M2 laptop with 18-hour battery life.'],
            ['name' => 'Dell XPS 13', 'name_km' => 'ដែល XPS 13', 'slug' => 'dell-xps-13', 'category' => 'electronics-laptops', 'brand' => 'Dell', 'price' => 999.00, 'variant' => 'storage', 'short' => 'Compact ultrabook with an InfinityEdge display.'],
            ['name' => 'Asus Vivobook 15', 'name_km' => 'អាស៊ូស វីវ៉ូប៊ុក 15', 'slug' => 'asus-vivobook-15', 'category' => 'electronics-laptops', 'brand' => 'Asus', 'price' => 649.00, 'compare' => 699.00, 'variant' => 'storage', 'short' => 'Everyday laptop with a full-size keyboard.'],

            ['name' => 'Sony WH-1000XM5', 'name_km' => 'សូនី ហ៊ូដការស្តាប់', 'slug' => 'sony-wh-1000xm5', 'category' => 'electronics-audio', 'brand' => 'Sony', 'price' => 349.00, 'compare' => 399.00, 'variant' => 'color', 'featured' => true, 'short' => 'Industry-leading noise cancelling headphones.'],
            ['name' => 'AirPods Pro 2', 'name_km' => 'អ៊ែរផត ប្រូ 2', 'slug' => 'airpods-pro-2', 'category' => 'electronics-audio', 'brand' => 'Apple', 'price' => 249.00, 'variant' => 'single', 'short' => 'Adaptive audio with USB-C charging case.'],
            ['name' => 'JBL Flip 6 Speaker', 'name_km' => 'JBL ហ្វ្លីប 6', 'slug' => 'jbl-flip-6', 'category' => 'electronics-audio', 'brand' => 'JBL', 'price' => 119.00, 'variant' => 'color', 'short' => 'Portable waterproof Bluetooth speaker.'],
            ['name' => 'Anker Soundcore Mini', 'name_km' => 'អានឃ័រ សំឡេង', 'slug' => 'anker-soundcore-mini', 'category' => 'electronics-audio', 'brand' => 'Anker', 'price' => 39.90, 'variant' => 'color', 'short' => 'Pocket speaker with 15-hour playtime.'],

            ['name' => "L'Oréal Hyaluronic Serum", 'name_km' => 'សេរ៉ូម L\'Oréal', 'slug' => 'loreal-hyaluronic-serum', 'category' => 'beauty-skincare', 'brand' => "L'Oréal", 'price' => 29.90, 'compare' => 34.90, 'variant' => 'single', 'featured' => true, 'short' => 'Hydrating serum with 1.5% hyaluronic acid.'],
            ['name' => 'CeraVe Moisturising Cream', 'name_km' => 'ក្រែម CeraVe', 'slug' => 'cerave-moisturising-cream', 'category' => 'beauty-skincare', 'brand' => 'CeraVe', 'price' => 21.50, 'variant' => 'single', 'short' => 'Ceramide-rich cream for dry skin.'],
            ['name' => 'Anthelios SPF50 Sunscreen', 'name_km' => 'ក្រែមការពារកម្តៅថ្ងៃ', 'slug' => 'anthelios-spf50', 'category' => 'beauty-skincare', 'brand' => 'La Roche-Posay', 'price' => 27.90, 'variant' => 'single', 'short' => 'Lightweight facial sunscreen, SPF 50+.'],

            ['name' => 'Maybelline Lash Sensational', 'name_km' => 'ម៉ាស្ការ៉ា Maybelline', 'slug' => 'maybelline-lash-sensational', 'category' => 'beauty-makeup', 'brand' => 'Maybelline', 'price' => 13.90, 'variant' => 'single', 'short' => 'Volumising mascara with a fan brush.'],
            ['name' => 'MAC Matte Lipstick Set', 'name_km' => 'ក្រដាសប្រាមាត់ MAC', 'slug' => 'mac-matte-lipstick-set', 'category' => 'beauty-makeup', 'brand' => 'MAC', 'price' => 45.00, 'compare' => 55.00, 'variant' => 'color', 'short' => 'Three iconic matte shades in one set.'],

            ['name' => 'Philips Airfryer XL', 'name_km' => 'ម៉ាស៊ីនចៀន Philips', 'slug' => 'philips-airfryer-xl', 'category' => 'home-kitchen', 'brand' => 'Philips', 'price' => 129.00, 'compare' => 159.00, 'variant' => 'single', 'featured' => true, 'short' => 'Fry with up to 90% less oil.'],
            ['name' => 'Stainless Cookware Set', 'name_km' => 'ឆ្នាំងចម្អិនអាហារ', 'slug' => 'stainless-cookware-set', 'category' => 'home-kitchen', 'brand' => 'IKEA', 'price' => 89.00, 'variant' => 'single', 'short' => 'Five-piece stainless steel cookware set.'],
            ['name' => 'Ceramic Dinner Plates', 'name_km' => 'ចានបាយសេរ៉ាមិច', 'slug' => 'ceramic-dinner-plates', 'category' => 'home-kitchen', 'brand' => 'IKEA', 'price' => 39.00, 'variant' => 'color', 'short' => 'Set of six stoneware dinner plates.'],
            ['name' => 'Electric Glass Kettle', 'name_km' => 'កំសៀវអគ្គិសនី', 'slug' => 'electric-glass-kettle', 'category' => 'home-kitchen', 'brand' => 'Philips', 'price' => 35.00, 'variant' => 'single', 'short' => '1.7L kettle with auto shut-off.'],

            ['name' => 'Ergonomic Office Chair', 'name_km' => 'កៅអីការិយាល័យ', 'slug' => 'ergonomic-office-chair', 'category' => 'home-furniture', 'brand' => 'IKEA', 'price' => 149.00, 'compare' => 189.00, 'variant' => 'single', 'featured' => true, 'short' => 'Adjustable lumbar support and headrest.'],
            ['name' => 'Minimalist Study Desk', 'name_km' => 'តុអានសៀវភៅ', 'slug' => 'minimalist-study-desk', 'category' => 'home-furniture', 'brand' => 'IKEA', 'price' => 179.00, 'variant' => 'color', 'short' => 'Solid wood desk with cable management.'],
            ['name' => 'Warm Floor Lamp', 'name_km' => 'ចង្កៀងជាន់', 'slug' => 'warm-floor-lamp', 'category' => 'home-furniture', 'brand' => 'IKEA', 'price' => 45.00, 'variant' => 'single', 'short' => 'Soft ambient lighting for any room.'],

            ['name' => 'Non-Slip Yoga Mat', 'name_km' => 'កម្រាលយូហ្គា', 'slug' => 'non-slip-yoga-mat', 'category' => 'sports', 'brand' => 'Adidas', 'price' => 25.00, 'variant' => 'color', 'short' => '6mm cushioned mat with carry strap.'],
            ['name' => 'Match Football Size 5', 'name_km' => 'បាល់ទាត់', 'slug' => 'match-football-size-5', 'category' => 'sports', 'brand' => 'Adidas', 'price' => 30.00, 'variant' => 'single', 'short' => 'FIFA-quality match ball.'],
            ['name' => 'Adjustable Dumbbell Set', 'name_km' => 'ដុមប៊ែល', 'slug' => 'adjustable-dumbbell-set', 'category' => 'sports', 'brand' => 'Nike', 'price' => 79.00, 'variant' => 'single', 'short' => 'Pair of adjustable dumbbells, 2x10kg.'],
            ['name' => 'Mountain Bike 27.5"', 'name_km' => 'កង់ភ្នំ', 'slug' => 'mountain-bike-275', 'category' => 'sports', 'brand' => 'Giant', 'price' => 350.00, 'compare' => 420.00, 'variant' => 'color', 'short' => '21-speed alloy mountain bike.'],

            ['name' => 'Jasmine Rice 5kg', 'name_km' => 'អង្ករម្លិះ ៥គីឡូ', 'slug' => 'jasmine-rice-5kg', 'category' => 'groceries', 'brand' => 'Nestlé', 'price' => 8.50, 'variant' => 'single', 'short' => 'Premium Cambodian fragrant rice.'],
            ['name' => 'Premium Coffee Beans 1kg', 'name_km' => 'គ្រាប់កាហ្វេ 1គីឡូ', 'slug' => 'premium-coffee-beans', 'category' => 'groceries', 'brand' => 'Nestlé', 'price' => 12.00, 'variant' => 'single', 'short' => 'Medium roast arabica beans.'],
            ['name' => 'Organic Wild Honey', 'name_km' => 'ទឹកឃ្មុំធម្មជាតិ', 'slug' => 'organic-wild-honey', 'category' => 'groceries', 'brand' => 'Nestlé', 'price' => 9.90, 'variant' => 'single', 'short' => 'Raw honey from Mondulkiri forests.'],
            ['name' => 'Instant Noodles 30 Pack', 'name_km' => 'មីកញ្ចប់ ៣០', 'slug' => 'instant-noodles-30-pack', 'category' => 'groceries', 'brand' => 'Nestlé', 'price' => 4.50, 'variant' => 'single', 'short' => 'Chicken flavour instant noodles.'],
            ['name' => 'Coca-Cola 24 Cans', 'name_km' => 'កូកាកូឡា ២៤', 'slug' => 'coca-cola-24-cans', 'category' => 'groceries', 'brand' => 'Coca-Cola', 'price' => 12.90, 'variant' => 'single', 'short' => 'Case of 24 x 330ml cans.'],

            ['name' => 'LEGO Classic Creative Set', 'name_km' => 'ឡេហ្គូ សំណុំច្នៃប្រឌិត', 'slug' => 'lego-classic-creative-set', 'category' => 'toys-books', 'brand' => 'LEGO', 'price' => 49.00, 'variant' => 'single', 'featured' => true, 'short' => '900 colourful bricks for open-ended play.'],
            ['name' => 'History of Angkor Book', 'name_km' => 'សៀវភៅប្រវត្តិអង្គរ', 'slug' => 'history-of-angkor-book', 'category' => 'toys-books', 'brand' => 'H&M', 'price' => 15.00, 'variant' => 'single', 'short' => 'Illustrated history of the Khmer Empire.'],
            ['name' => 'Remote Control Car', 'name_km' => 'ឡានបញ្ជា', 'slug' => 'remote-control-car', 'category' => 'toys-books', 'brand' => 'LEGO', 'price' => 35.00, 'variant' => 'color', 'short' => 'Rechargeable 4WD RC car.'],
            ['name' => 'Plush Teddy Bear', 'name_km' => 'ខ្លាឃ្មុំកម្ម', 'slug' => 'plush-teddy-bear', 'category' => 'toys-books', 'brand' => 'H&M', 'price' => 18.00, 'variant' => 'color', 'short' => 'Soft 40cm teddy bear.'],
        ];
    }

    /**
     * @return array<int, array{label: string, price: float}>
     */
    private function optionsFor(string $type, float $price): array
    {
        return match ($type) {
            'size' => [
                ['label' => 'S', 'price' => $price],
                ['label' => 'M', 'price' => $price],
                ['label' => 'L', 'price' => $price],
            ],
            'color' => [
                ['label' => 'Black', 'price' => $price],
                ['label' => 'White', 'price' => $price],
            ],
            'storage' => [
                ['label' => '128GB', 'price' => $price],
                ['label' => '256GB', 'price' => round($price * 1.12, 2)],
            ],
            default => [
                ['label' => 'Default', 'price' => $price],
            ],
        };
    }

    private function stockFor(int $index): int
    {
        return match (true) {
            $index % 17 === 0 => 0,
            $index % 7 === 0 => 4,
            default => 15 + (($index * 7) % 60),
        };
    }
}
