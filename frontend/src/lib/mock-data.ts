/**
 * Mock catalog data used when the AngkorStore frontend runs without a Laravel
 * backend (for example on a Vercel demo deployment).
 *
 * The mock API route handler at `app/api/v1/[[...path]]/route.ts` serves this
 * data and keeps cart / wishlist / order state in memory for the duration of
 * the server process. State resets when the serverless function cold-starts,
 * which is fine for a short demo.
 */

import type {
  Address,
  Brand,
  Cart,
  CartItem,
  CartSummary,
  Category,
  DeliveryZone,
  Order,
  OrderItem,
  PaymentMethod,
  Product,
  ProductImage,
  Review,
  StoreSettings,
  User,
  Variant,
} from "@/types/store";

export const CATEGORIES: Category[] = [
  {
    id: 1,
    parent_id: null,
    name: "Electronics",
    name_km: "ឧបករណ៍សម្រាប់ប្រើប្រាស់",
    slug: "electronics",
    description: "Phones, laptops and accessories.",
    image_path: null,
    position: 1,
    is_active: true,
    products_count: 4,
  },
  {
    id: 2,
    parent_id: null,
    name: "Fashion",
    name_km: "ស្នេហារណី",
    slug: "fashion",
    description: "Clothing, shoes and accessories.",
    image_path: null,
    position: 2,
    is_active: true,
    products_count: 3,
  },
  {
    id: 3,
    parent_id: null,
    name: "Home & Living",
    name_km: "ផ្នែកផែនដី",
    slug: "home-living",
    description: "Furniture and home essentials.",
    image_path: null,
    position: 3,
    is_active: true,
    products_count: 2,
  },
  {
    id: 4,
    parent_id: null,
    name: "Food & Grocery",
    name_km: "អាហារ និងអាហារផ្សេងៗ",
    slug: "food-grocery",
    description: "Snacks, drinks and groceries.",
    image_path: null,
    position: 4,
    is_active: true,
    products_count: 2,
  },
  {
    id: 5,
    parent_id: null,
    name: "Beauty & Personal Care",
    name_km: "សុខាភាព និងការទូទាត់ផ្សារ",
    slug: "beauty",
    description: "Skincare and personal care products.",
    image_path: null,
    position: 5,
    is_active: true,
    products_count: 1,
  },
];

export const BRANDS: Brand[] = [
  {
    id: 1,
    name: "Samsung",
    slug: "samsung",
    logo_path: null,
    is_active: true,
    products_count: 2,
  },
  {
    id: 2,
    name: "Apple",
    slug: "apple",
    logo_path: null,
    is_active: true,
    products_count: 2,
  },
  {
    id: 3,
    name: "Nike",
    slug: "nike",
    logo_path: null,
    is_active: true,
    products_count: 1,
  },
  {
    id: 4,
    name: "IKEA",
    slug: "ikea",
    logo_path: null,
    is_active: true,
    products_count: 1,
  },
  {
    id: 5,
    name: "L'Oréal",
    slug: "loreal",
    logo_path: null,
    is_active: true,
    products_count: 1,
  },
];

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

export function PRODUCTS(): Product[] {
  const base = [
    {
      id: 101,
      name: "Samsung Galaxy A54",
      name_km: null,
      slug: "samsung-galaxy-a54",
      short_description:
        "A reliable mid-range smartphone with a great display.",
      short_description_km: null,
      description:
        "Samsung Galaxy A54 with 128GB storage, 8GB RAM and a 5000 mAh battery.",
      status: "published",
      is_featured: true,
      category: CATEGORIES[0],
      brand: BRANDS[0],
      images: [
        {
          id: 1,
          path: "https://cdn.dummyjson.com/product-images/beauty/powder-canister/1.webp",
          alt: "Samsung Galaxy A54",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1001,
          sku: "SGA54-128-BLK",
          name: "128GB / Black",
          price: 299,
          compare_at_price: 349,
          currency: "USD",
          weight_grams: 202,
          option_values: { storage: "128GB", color: "Black" },
          is_active: true,
          stock: 15,
        },
        {
          id: 1002,
          sku: "SGA54-128-WHT",
          name: "128GB / White",
          price: 299,
          compare_at_price: null,
          currency: "USD",
          weight_grams: 202,
          option_values: { storage: "128GB", color: "White" },
          is_active: true,
          stock: 8,
        },
      ],
      price: 299,
      compare_at_price: 349,
      currency: "USD",
      stock: 23,
      image:
        "https://cdn.dummyjson.com/product-images/beauty/powder-canister/1.webp",
      rating: 4.5,
      review_count: 12,
      meta_title: "Samsung Galaxy A54 - Buy Online Cambodia",
      meta_description:
        "Buy Samsung Galaxy A54 online in Cambodia with fast delivery.",
      published_at: "2026-01-10T00:00:00Z",
    },
    {
      id: 102,
      name: "iPhone 15",
      name_km: null,
      slug: "iphone-15",
      short_description: "Apple iPhone 15 with USB-C and Dynamic Island.",
      short_description_km: null,
      description:
        "Brand new iPhone 15, 128GB, in excellent condition with warranty.",
      status: "published",
      is_featured: true,
      category: CATEGORIES[0],
      brand: BRANDS[1],
      images: [
        {
          id: 2,
          path: "https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/1.webp",
          alt: "iPhone 15",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1003,
          sku: "IP15-128-BLUE",
          name: "128GB / Blue",
          price: 799,
          compare_at_price: 849,
          currency: "USD",
          weight_grams: 171,
          option_values: { storage: "128GB", color: "Blue" },
          is_active: true,
          stock: 5,
        },
      ],
      price: 799,
      compare_at_price: 849,
      currency: "USD",
      stock: 5,
      image:
        "https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/1.webp",
      rating: 4.8,
      review_count: 24,
      meta_title: "iPhone 15 - Best Price in Cambodia",
      meta_description: "Buy iPhone 15 online in Cambodia with fast delivery.",
      published_at: "2026-02-01T00:00:00Z",
    },
    {
      id: 103,
      name: "Nike Air Max Running Shoes",
      name_km: null,
      slug: "nike-air-max-running-shoes",
      short_description: "Comfortable running shoes for daily training.",
      short_description_km: null,
      description:
        "Nike Air Max cushioned running shoes, breathable mesh upper.",
      status: "published",
      is_featured: false,
      category: CATEGORIES[1],
      brand: BRANDS[2],
      images: [
        {
          id: 3,
          path: "https://cdn.dummyjson.com/product-images/beauty/red-lipstick/1.webp",
          alt: "Nike Air Max",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1004,
          sku: "NIKEAM-42-WHT",
          name: "Size 42 / White",
          price: 85,
          compare_at_price: null,
          currency: "USD",
          weight_grams: 850,
          option_values: { size: "42", color: "White" },
          is_active: true,
          stock: 20,
        },
      ],
      price: 85,
      compare_at_price: null,
      currency: "USD",
      stock: 20,
      image:
        "https://cdn.dummyjson.com/product-images/beauty/red-lipstick/1.webp",
      rating: 4.2,
      review_count: 7,
      meta_title: "Nike Air Max Running Shoes",
      meta_description: "Comfortable running shoes for daily training.",
      published_at: "2026-01-20T00:00:00Z",
    },
    {
      id: 104,
      name: "IKEA KALLAX Shelving Unit",
      name_km: null,
      slug: "ikea-kallax-shelving-unit",
      short_description: "Versatile cube shelving unit for home or office.",
      short_description_km: null,
      description:
        "IKEA KALLAX shelving unit, black-brown, 8 cube compartments.",
      status: "published",
      is_featured: false,
      category: CATEGORIES[2],
      brand: BRANDS[3],
      images: [
        {
          id: 4,
          path: "https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-bed/1.webp",
          alt: "IKEA KALLAX",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1005,
          sku: "IKEAKL-8-BLKBRN",
          name: "8-cube / Black-brown",
          price: 59,
          compare_at_price: 69,
          currency: "USD",
          weight_grams: 24000,
          option_values: { size: "8-cube", color: "Black-brown" },
          is_active: true,
          stock: 6,
        },
      ],
      price: 59,
      compare_at_price: 69,
      currency: "USD",
      stock: 6,
      image:
        "https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-bed/1.webp",
      rating: 4.6,
      review_count: 9,
      meta_title: "IKEA KALLAX Shelving Unit",
      meta_description: "Versatile cube shelving unit for home or office.",
      published_at: "2026-01-25T00:00:00Z",
    },
    {
      id: 105,
      name: "Organic Dried Mango",
      name_km: null,
      slug: "organic-dried-mango",
      short_description: "Sweet dried mango slices, no added sugar.",
      short_description_km: null,
      description: "Premium organic dried mango from local farms, 100g pack.",
      status: "published",
      is_featured: false,
      category: CATEGORIES[3],
      brand: null,
      images: [
        {
          id: 5,
          path: "https://cdn.dummyjson.com/product-images/groceries/apple/1.webp",
          alt: "Dried Mango",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1006,
          sku: "FOODDM-100G",
          name: "100g pack",
          price: 3.5,
          compare_at_price: null,
          currency: "USD",
          weight_grams: 100,
          option_values: null,
          is_active: true,
          stock: 50,
        },
      ],
      price: 3.5,
      compare_at_price: null,
      currency: "USD",
      stock: 50,
      image: "https://cdn.dummyjson.com/product-images/groceries/apple/1.webp",
      rating: 4.0,
      review_count: 4,
      meta_title: "Organic Dried Mango",
      meta_description: "Sweet dried mango slices, no added sugar.",
      published_at: "2026-02-10T00:00:00Z",
    },
    {
      id: 106,
      name: "L'Oréal Facial Cleanser",
      name_km: null,
      slug: "loreal-facial-cleanser",
      short_description: "Gentle facial cleanser for all skin types.",
      short_description_km: null,
      description: "L'Oréal gentle facial cleanser, 150ml tube.",
      status: "published",
      is_featured: false,
      category: CATEGORIES[4],
      brand: BRANDS[4],
      images: [
        {
          id: 6,
          path: "https://cdn.dummyjson.com/product-images/beauty/powder-canister/2.webp",
          alt: "Facial Cleanser",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1007,
          sku: "BEAUTYLC-150ML",
          name: "150ml",
          price: 12,
          compare_at_price: 15,
          currency: "USD",
          weight_grams: 180,
          option_values: null,
          is_active: true,
          stock: 30,
        },
      ],
      price: 12,
      compare_at_price: 15,
      currency: "USD",
      stock: 30,
      image:
        "https://cdn.dummyjson.com/product-images/beauty/powder-canister/2.webp",
      rating: 4.3,
      review_count: 11,
      meta_title: "L'Oréal Facial Cleanser",
      meta_description: "Gentle facial cleanser for all skin types.",
      published_at: "2026-02-15T00:00:00Z",
    },
    {
      id: 107,
      name: "Laptop Backpack",
      name_km: null,
      slug: "laptop-backpack",
      short_description: "Water-resistant backpack for laptops up to 15 inch.",
      short_description_km: null,
      description:
        "Durable laptop backpack with multiple compartments and USB charging port.",
      status: "published",
      is_featured: true,
      category: CATEGORIES[1],
      brand: null,
      images: [
        {
          id: 7,
          path: "https://cdn.dummyjson.com/product-images/furniture/knoll-saarinen-executive-conference-chair/1.webp",
          alt: "Laptop Backpack",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1008,
          sku: "ACCBP-15-BLK",
          name: "15 inch / Black",
          price: 28,
          compare_at_price: null,
          currency: "USD",
          weight_grams: 700,
          option_values: { size: "15 inch", color: "Black" },
          is_active: true,
          stock: 12,
        },
      ],
      price: 28,
      compare_at_price: null,
      currency: "USD",
      stock: 12,
      image:
        "https://cdn.dummyjson.com/product-images/furniture/knoll-saarinen-executive-conference-chair/1.webp",
      rating: 4.4,
      review_count: 6,
      meta_title: "Laptop Backpack - 15 Inch",
      meta_description: "Water-resistant backpack for laptops up to 15 inch.",
      published_at: "2026-01-30T00:00:00Z",
    },
    {
      id: 108,
      name: "Cotton Bed Sheet Set",
      name_km: null,
      slug: "cotton-bed-sheet-set",
      short_description: "Soft 100% cotton bed sheet set, queen size.",
      short_description_km: null,
      description:
        "Breathable cotton bed sheet set with 2 pillowcases, queen size.",
      status: "published",
      is_featured: false,
      category: CATEGORIES[2],
      brand: null,
      images: [
        {
          id: 8,
          path: "https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-sofa/1.webp",
          alt: "Cotton Bed Sheet",
          position: 1,
        },
      ],
      variants: [
        {
          id: 1009,
          sku: "HOMEBS-Q-WHT",
          name: "Queen / White",
          price: 22,
          compare_at_price: null,
          currency: "USD",
          weight_grams: 900,
          option_values: { size: "Queen", color: "White" },
          is_active: true,
          stock: 18,
        },
      ],
      price: 22,
      compare_at_price: null,
      currency: "USD",
      stock: 18,
      image:
        "https://cdn.dummyjson.com/product-images/furniture/annibale-colombo-sofa/1.webp",
      rating: 4.1,
      review_count: 5,
      meta_title: "Cotton Bed Sheet Set Queen",
      meta_description: "Soft 100% cotton bed sheet set, queen size.",
      published_at: "2026-02-05T00:00:00Z",
    },
  ];

  return base.map((p) => ({
    ...p,
    // Ensure every product has a top-level image used by cart line items.
    image: p.images?.[0]?.path ?? p.image,
  }));
}

export const ALL_PRODUCTS: Product[] = PRODUCTS();

export function productBySlug(slug: string): Product | undefined {
  return ALL_PRODUCTS.find((p) => p.slug === slug);
}

export function productById(id: number): Product | undefined {
  return ALL_PRODUCTS.find((p) => p.id === id);
}

export const SETTINGS: StoreSettings = {
  store: {
    name: "AngkorStore",
    name_km: "AngkorStore",
    email: "demo@angkorstore.test",
    phone: "+855 12 345 678",
    address: "Phnom Penh, Cambodia",
  },
  currency: {
    base: "USD",
    khr_rate: 4100,
    supported: ["USD", "KHR"],
  },
  tax_rate: 0.1,
  free_shipping_threshold: 50,
  default_shipping_fee: 5,
  payment_methods: [
    {
      provider: "cod",
      method: "cod",
      label: "Cash on Delivery",
      enabled: true,
    },
    { provider: "wing", method: "wing", label: "Wing", enabled: true },
    { provider: "aba", method: "aba", label: "ABA Pay", enabled: true },
  ],
  delivery_zones: [
    {
      id: 1,
      name: "Phnom Penh",
      province: "Phnom Penh",
      fee: 0,
      estimated_days: 1,
      is_active: true,
      sort_order: 1,
    },
    {
      id: 2,
      name: "Siem Reap",
      province: "Siem Reap",
      fee: 5,
      estimated_days: 2,
      is_active: true,
      sort_order: 2,
    },
    {
      id: 3,
      name: "Sihanoukville",
      province: "Preah Sihanouk",
      fee: 5,
      estimated_days: 2,
      is_active: true,
      sort_order: 3,
    },
    {
      id: 4,
      name: "Provincial Areas",
      province: null,
      fee: 8,
      estimated_days: 3,
      is_active: true,
      sort_order: 4,
    },
  ],
};

export const DEMO_USER: User = {
  id: 1,
  name: "Demo Customer",
  email: "demo@angkorstore.test",
  phone: "+855 12 345 678",
  status: "active",
  email_verified_at: "2026-01-01T00:00:00Z",
  roles: ["customer"],
};

export function emptyCart(sessionId: string): Cart {
  return {
    id: 1,
    status: "open",
    currency: "USD",
    coupon: null,
    items: [],
    item_count: 0,
    subtotal: 0,
  };
}

export function emptySummary(): CartSummary {
  return { subtotal: 0, discount: 0, shipping: 0, tax: 0, total: 0 };
}

export function buildCart(
  sessionId: string,
  items: CartItem[] = [],
): { cart: Cart; summary: CartSummary } {
  const subtotal = money(items.reduce((s, it) => s + it.line_total, 0));
  const shipping =
    subtotal >= SETTINGS.free_shipping_threshold
      ? 0
      : SETTINGS.default_shipping_fee;
  const tax = money(subtotal * SETTINGS.tax_rate);
  const total = money(subtotal + shipping + tax);

  const cart: Cart = {
    id: 1,
    status: "open",
    currency: "USD",
    coupon: null,
    items,
    item_count: items.reduce((s, it) => s + it.quantity, 0),
    subtotal,
  };

  const summary: CartSummary = { subtotal, discount: 0, shipping, tax, total };
  return { cart, summary };
}

export function cartItemFromVariant(
  variant: Variant,
  product: Product | null,
  quantity: number,
): CartItem {
  const unit_price = money(variant.price);
  const line_total = money(unit_price * quantity);
  return {
    id: Date.now() + Math.floor(Math.random() * 1000),
    quantity,
    unit_price,
    line_total,
    variant_id: variant.id,
    variant: {
      id: variant.id,
      sku: variant.sku,
      name: variant.name,
      price: variant.price,
      option_values: variant.option_values,
      stock: variant.stock ?? 0,
    },
    product: product
      ? {
          id: product.id,
          name: product.name,
          name_km: product.name_km,
          slug: product.slug,
          image: product.image,
        }
      : null,
  };
}

export function emptyAddress(): Address {
  return {
    id: 0,
    label: null,
    recipient_name: "",
    phone: "",
    address_line_1: "",
    address_line_2: null,
    village: null,
    commune: null,
    district: null,
    province: "Phnom Penh",
    postal_code: null,
    country_code: "KH",
    is_default_shipping: false,
    is_default_billing: false,
  };
}

export const DEMO_ADDRESS: Address = {
  id: 1,
  label: "Home",
  recipient_name: "Demo Customer",
  phone: "+855 12 345 678",
  address_line_1: "Street 123, Sangkat Phsar Thmei",
  address_line_2: null,
  village: null,
  commune: null,
  district: null,
  province: "Phnom Penh",
  postal_code: "12201",
  country_code: "KH",
  is_default_shipping: true,
  is_default_billing: true,
};

export function demoOrder(number: string): Order {
  return {
    id: 1000,
    number,
    status: "processing",
    currency: "USD",
    subtotal: 0,
    discount_total: 0,
    shipping_total: 0,
    tax_total: 0,
    grand_total: 0,
    customer_email: DEMO_USER.email,
    customer_phone: DEMO_USER.phone ?? "",
    notes: null,
    placed_at: new Date().toISOString(),
    cancelled_at: null,
    created_at: new Date().toISOString(),
    items: [],
  };
}

export function demoReview(productId: number): Review {
  return {
    id: 1,
    rating: 5,
    title: "Great product!",
    body: "I love this item. Fast delivery to Phnom Penh.",
    status: "approved",
    is_verified_purchase: true,
    user: { id: 1, name: "Demo Customer" },
    product: {
      id: productId,
      name: productById(productId)?.name ?? "Product",
      slug: productById(productId)?.slug ?? "",
    },
    created_at: "2026-02-20T00:00:00Z",
  };
}
