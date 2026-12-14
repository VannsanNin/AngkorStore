export interface Category {
  id: number;
  parent_id: number | null;
  name: string;
  name_km: string | null;
  slug: string;
  description: string | null;
  image_path: string | null;
  position: number;
  is_active: boolean;
  products_count?: number;
  children?: Category[];
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  logo_path: string | null;
  is_active: boolean;
  products_count?: number;
}

export interface Variant {
  id: number;
  sku: string;
  name: string | null;
  price: number;
  compare_at_price: number | null;
  currency: string;
  weight_grams: number | null;
  option_values: Record<string, string> | null;
  is_active: boolean;
  stock?: number;
  low_stock_threshold?: number;
}

export interface ProductImage {
  id: number;
  path: string;
  alt: string | null;
  position: number;
}

export interface Product {
  id: number;
  name: string;
  name_km: string | null;
  slug: string;
  short_description: string | null;
  short_description_km: string | null;
  description?: string | null;
  description_km?: string | null;
  status: string;
  is_featured: boolean;
  category?: Category | null;
  brand?: Brand | null;
  images: ProductImage[];
  variants?: Variant[];
  price: number;
  compare_at_price: number | null;
  currency: string;
  stock: number;
  image: string | null;
  rating?: number;
  review_count?: number;
  meta_title: string | null;
  meta_description: string | null;
  published_at: string | null;
}

export interface Review {
  id: number;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  is_verified_purchase: boolean;
  user?: { id: number; name: string } | null;
  product?: { id: number; name: string; slug: string } | null;
  created_at: string | null;
}

export interface CartItem {
  id: number;
  quantity: number;
  unit_price: number;
  line_total: number;
  variant_id: number;
  variant: {
    id: number;
    sku: string;
    name: string | null;
    price: number;
    option_values: Record<string, string> | null;
    stock: number;
  } | null;
  product: {
    id: number;
    name: string;
    name_km: string | null;
    slug: string;
    image: string | null;
  } | null;
}

export interface Cart {
  id: number;
  status: string;
  currency: string;
  coupon: {
    id: number;
    code: string;
    type: string;
    value: number;
  } | null;
  items: CartItem[];
  item_count: number;
  subtotal: number;
}

export interface CartSummary {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
}

export interface CartPayload {
  cart: Cart;
  summary: CartSummary;
}

export interface Address {
  id: number;
  label: string | null;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string | null;
  village: string | null;
  commune: string | null;
  district: string | null;
  province: string;
  postal_code: string | null;
  country_code: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
}

export interface OrderItem {
  id: number;
  product_name: string;
  variant_name: string | null;
  sku: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  discount_total: number;
  variant_id: number | null;
}

export interface OrderAddress {
  type: string;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string | null;
  village: string | null;
  commune: string | null;
  district: string | null;
  province: string;
  postal_code: string | null;
  country_code: string;
}

export interface Order {
  id: number;
  number: string;
  status: string;
  currency: string;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  tax_total: number;
  grand_total: number;
  customer_email: string | null;
  customer_phone: string;
  notes: string | null;
  placed_at: string | null;
  cancelled_at: string | null;
  created_at: string | null;
  items: OrderItem[];
  addresses?: OrderAddress[];
  payment?: {
    id: number;
    provider: string;
    method: string;
    status: string;
    amount: number;
    paid_at: string | null;
  } | null;
  delivery?: {
    carrier: string | null;
    tracking_number: string | null;
    status: string;
    shipped_at: string | null;
    delivered_at: string | null;
  } | null;
  status_history?: {
    from_status: string | null;
    to_status: string;
    note: string | null;
    created_at: string | null;
  }[];
}

export interface PaymentMethod {
  provider: string;
  method: string;
  label: string;
  enabled: boolean;
}

export interface DeliveryZone {
  id: number;
  name: string;
  province: string | null;
  fee: number;
  estimated_days: number;
  is_active: boolean;
  sort_order: number;
}

export interface CheckoutOptions {
  payment_methods: PaymentMethod[];
  delivery_zones: DeliveryZone[];
  currencies: string[];
}

export interface PaymentInstructions {
  provider: string;
  status: string;
  reference?: string;
  qr_string?: string | null;
  qr_image_url?: string | null;
  deep_link?: string;
  redirect_url?: string | null;
  instructions: string;
  sandbox?: boolean;
}

export interface CheckoutResult {
  order: Order;
  payment: {
    id: number;
    provider: string;
    method: string;
    status: string;
    amount: number;
    currency: string;
  };
  instructions: PaymentInstructions;
}

export interface StoreSettings {
  store: {
    name: string;
    name_km: string;
    email: string;
    phone: string;
    address: string;
  };
  currency: {
    base: string;
    khr_rate: number;
    supported: string[];
  };
  tax_rate: number;
  free_shipping_threshold: number;
  default_shipping_fee: number;
  payment_methods: PaymentMethod[];
  delivery_zones: DeliveryZone[];
}

export interface Banner {
  id: number;
  title: string;
  title_km: string | null;
  subtitle: string | null;
  subtitle_km: string | null;
  image_path: string | null;
  link_url: string | null;
  position: string;
  sort_order: number;
  is_active: boolean;
}

export interface HomeData {
  banners: Banner[];
  categories: Category[];
  featured: Product[];
  new_arrivals: Product[];
  best_sellers: Product[];
  flash_sales: Product[];
}

export interface WishlistEntry {
  id: number;
  product: Product | null;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  email_verified_at: string | null;
  roles?: string[];
  created_at?: string | null;
  orders_count?: number;
}

export interface AdminStats {
  revenue: number;
  orders: number;
  customers: number;
  products: number;
  low_stock: number;
  pending_reviews: number;
  new_messages: number;
  average_order_value: number;
}

export interface DashboardData {
  stats: AdminStats;
  top_products: {
    sku: string;
    product_name: string;
    units: number;
    revenue: number;
  }[];
  sales_by_day: { day: string; revenue: number; orders: number }[];
  recent_orders: {
    id: number;
    number: string;
    status: string;
    grand_total: number;
    customer_email: string | null;
    created_at: string | null;
  }[];
  low_stock_variants: {
    sku: string;
    product: string | null;
    on_hand: number | null;
    threshold: number | null;
  }[];
}

export interface AuditLog {
  id: number;
  action: string;
  subject_type: string | null;
  subject_id: number | null;
  changes: Record<string, unknown> | null;
  user: { id: number; name: string; email: string } | null;
  ip_address: string | null;
  created_at: string | null;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  description: string | null;
  type: string;
  value: number;
  minimum_order_amount: number | null;
  maximum_discount: number | null;
  usage_limit: number | null;
  usage_limit_per_user: number | null;
  times_used: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

export interface Paginated<T> {
  items: T[];
  currentPage: number;
  lastPage: number;
  total: number;
}

export type Locale = "en" | "km";
export type Currency = "USD" | "KHR";
