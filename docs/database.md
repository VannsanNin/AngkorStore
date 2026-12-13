# AngkorStore database design

This document describes the target relational model for the AngkorStore B2C
store. It is a **design only**: release v0.1.0 ships no business migrations.
The Laravel application currently contains only the framework tables (users,
cache and jobs).

## Scope

The model covers the whole store domain:

- identity and access: users, roles, addresses
- catalog and inventory: products, variants, stock
- shopping: carts, coupons
- checkout and fulfilment: orders, payments, deliveries
- feedback: reviews

## Conventions

- **Engine:** MySQL 8.4, InnoDB, `utf8mb4` with `utf8mb4_0900_ai_ci`.
- **Primary keys:** `BIGINT UNSIGNED AUTO_INCREMENT`, named `id`.
- **Foreign keys:** `BIGINT UNSIGNED`, named `<entity>_id`; enforced with
  `ON DELETE RESTRICT` or `ON DELETE CASCADE` where documented below.
- **Money:** `DECIMAL(12,2)` plus a `CHAR(3)` ISO 4217 currency code. The base
  currency is **USD** because most Cambodian online stores price in USD;
  KHR is a display currency converted at checkout.
- **Timestamps:** `created_at` and `updated_at`; `deleted_at` for soft deletes.
- **Phone numbers:** stored in E.164 form, normally `+855...`.
- **Cambodian addresses:** province/khan, district/srok, commune/sangkat and
  village/phum are separate columns so shipping can be quoted by zone.
- **Statuses:** stored as short strings and validated by PHP enums once the
  business features are implemented.

## Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : owns
    USERS ||--o{ ROLE_USER : has
    ROLES ||--o{ ROLE_USER : assigned

    PRODUCT_CATEGORIES ||--o{ PRODUCT_CATEGORIES : contains
    PRODUCT_CATEGORIES ||--o{ PRODUCTS : groups
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    PRODUCT_VARIANTS ||--|| STOCK_ITEMS : tracks
    PRODUCT_VARIANTS ||--o{ STOCK_MOVEMENTS : logs
    USERS ||--o{ STOCK_MOVEMENTS : records

    USERS ||--o{ CARTS : owns
    COUPONS ||--o{ CARTS : applied_to
    CARTS ||--o{ CART_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ CART_ITEMS : added_as

    USERS ||--o{ ORDERS : places
    COUPONS ||--o{ ORDERS : discounts
    ORDERS ||--o{ ORDER_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : sold_as
    ORDERS ||--o{ ORDER_ADDRESSES : snapshots
    ORDERS ||--o{ ORDER_STATUS_HISTORY : tracks
    USERS ||--o{ ORDER_STATUS_HISTORY : changes
    COUPONS ||--o{ COUPON_REDEMPTIONS : redeemed
    USERS ||--o{ COUPON_REDEMPTIONS : uses
    ORDERS ||--o{ COUPON_REDEMPTIONS : records

    ORDERS ||--o{ PAYMENTS : paid_by
    PAYMENTS ||--o{ REFUNDS : refunds
    ORDERS ||--o{ DELIVERIES : fulfilled_by
    DELIVERIES ||--o{ DELIVERY_EVENTS : logs

    PRODUCTS ||--o{ REVIEWS : receives
    PRODUCT_VARIANTS ||--o{ REVIEWS : rates
    USERS ||--o{ REVIEWS : writes
    ORDER_ITEMS ||--o{ REVIEWS : verifies

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar phone UK
        varchar password
        varchar status
        datetime email_verified_at
        datetime phone_verified_at
        datetime last_login_at
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    ROLES {
        bigint id PK
        varchar name
        varchar slug UK
        varchar description
        datetime created_at
        datetime updated_at
    }

    ROLE_USER {
        bigint user_id PK, FK
        bigint role_id PK, FK
        datetime created_at
    }

    ADDRESSES {
        bigint id PK
        bigint user_id FK
        varchar label
        varchar recipient_name
        varchar phone
        varchar address_line_1
        varchar address_line_2
        varchar village
        varchar commune
        varchar district
        varchar province
        varchar postal_code
        char country_code
        boolean is_default_shipping
        boolean is_default_billing
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    PRODUCT_CATEGORIES {
        bigint id PK
        bigint parent_id FK
        varchar name
        varchar slug UK
        text description
        int position
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    PRODUCTS {
        bigint id PK
        bigint category_id FK
        varchar name
        varchar slug UK
        text short_description
        text description
        varchar brand
        varchar status
        boolean is_featured
        datetime published_at
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    PRODUCT_VARIANTS {
        bigint id PK
        bigint product_id FK
        varchar sku UK
        varchar name
        decimal price
        decimal compare_at_price
        char currency
        int weight_grams
        json option_values
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    STOCK_ITEMS {
        bigint id PK
        bigint variant_id FK, UK
        int quantity_on_hand
        int quantity_reserved
        int low_stock_threshold
        datetime created_at
        datetime updated_at
    }

    STOCK_MOVEMENTS {
        bigint id PK
        bigint variant_id FK
        bigint user_id FK
        varchar type
        int quantity
        varchar reference_type
        bigint reference_id
        varchar note
        datetime created_at
    }

    CARTS {
        bigint id PK
        bigint user_id FK
        bigint coupon_id FK
        varchar session_id
        char currency
        varchar status
        datetime expires_at
        datetime created_at
        datetime updated_at
    }

    CART_ITEMS {
        bigint id PK
        bigint cart_id FK
        bigint variant_id FK
        int quantity
        decimal unit_price
        datetime created_at
        datetime updated_at
    }

    COUPONS {
        bigint id PK
        varchar code UK
        varchar description
        varchar type
        decimal value
        decimal minimum_order_amount
        decimal maximum_discount
        int usage_limit
        int usage_limit_per_user
        int times_used
        boolean is_active
        datetime starts_at
        datetime ends_at
        datetime created_at
        datetime updated_at
    }

    COUPON_REDEMPTIONS {
        bigint id PK
        bigint coupon_id FK
        bigint user_id FK
        bigint order_id FK
        datetime redeemed_at
    }

    ORDERS {
        bigint id PK
        varchar number UK
        bigint user_id FK
        bigint coupon_id FK
        varchar status
        char currency
        decimal subtotal
        decimal discount_total
        decimal shipping_total
        decimal tax_total
        decimal grand_total
        varchar customer_email
        varchar customer_phone
        text notes
        datetime placed_at
        datetime cancelled_at
        datetime created_at
        datetime updated_at
    }

    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint variant_id FK
        varchar product_name
        varchar variant_name
        varchar sku
        int quantity
        decimal unit_price
        decimal line_total
        decimal discount_total
        datetime created_at
        datetime updated_at
    }

    ORDER_ADDRESSES {
        bigint id PK
        bigint order_id FK
        varchar type
        varchar recipient_name
        varchar phone
        varchar address_line_1
        varchar address_line_2
        varchar village
        varchar commune
        varchar district
        varchar province
        varchar postal_code
        char country_code
        datetime created_at
    }

    ORDER_STATUS_HISTORY {
        bigint id PK
        bigint order_id FK
        bigint changed_by FK
        varchar from_status
        varchar to_status
        varchar note
        datetime created_at
    }

    PAYMENTS {
        bigint id PK
        bigint order_id FK
        varchar provider
        varchar method
        varchar status
        decimal amount
        char currency
        varchar transaction_id UK
        varchar provider_reference
        datetime paid_at
        varchar failure_reason
        datetime created_at
        datetime updated_at
    }

    REFUNDS {
        bigint id PK
        bigint payment_id FK
        decimal amount
        varchar reason
        varchar status
        varchar provider_reference
        datetime processed_at
        datetime created_at
    }

    DELIVERIES {
        bigint id PK
        bigint order_id FK
        varchar carrier
        varchar tracking_number
        varchar status
        varchar recipient_name
        varchar phone
        decimal shipping_fee
        datetime estimated_delivery_at
        datetime shipped_at
        datetime delivered_at
        datetime created_at
        datetime updated_at
    }

    DELIVERY_EVENTS {
        bigint id PK
        bigint delivery_id FK
        varchar status
        varchar description
        varchar location
        datetime occurred_at
        datetime created_at
    }

    REVIEWS {
        bigint id PK
        bigint product_id FK
        bigint variant_id FK
        bigint user_id FK
        bigint order_item_id FK
        tinyint rating
        varchar title
        text body
        varchar status
        boolean is_verified_purchase
        datetime created_at
        datetime updated_at
    }
```

## Table notes

### Identity and access

**USERS**

- `email` is unique and nullable; `phone` is unique and required, because
  Cambodian customers often register with a phone number first.
- At least one of `email` or `phone` must be present. This is an application
  rule because MySQL unique indexes allow multiple `NULL` values.
- `password` stores a hash and is nullable for future social or OTP-only login.
- `status` is one of `active`, `suspended` or `pending`.
- `deleted_at` enables soft deletion without breaking orders and reviews.
- Indexes: `email`, `phone`, `status`.

**ROLES**

- RBAC lookup table seeded with `admin`, `staff` and `customer`.
- `slug` is unique and is the stable identifier used in code.

**ROLE_USER**

- Many-to-many pivot between users and roles with a composite primary key
  (`user_id`, `role_id`).
- `ON DELETE CASCADE` from both sides. A user always keeps at least the
  `customer` role; this is enforced in the application.

**ADDRESSES**

- Belongs to a user. `ON DELETE CASCADE` because an address has no meaning
  without its owner.
- `is_default_shipping` and `is_default_billing` are application-managed flags;
  only one of each may be true per user.
- `country_code` defaults to `KH`. Province, district, commune and village are
  stored separately to support Cambodian shipping zones.
- Index: `(user_id, is_default_shipping)`.

### Catalog and inventory

**PRODUCT_CATEGORIES**

- Self-referencing tree through `parent_id` (`ON DELETE SET NULL`), intended
  for two or three levels (for example *Fashion > Men > Shirts*).
- `slug` is unique. `position` controls display order among siblings.
- `is_active` hides a category without deleting it.

**PRODUCTS**

- Belongs to a category through `category_id` (`ON DELETE SET NULL`).
- `slug` is unique. `status` is `draft`, `active` or `archived`.
- Product-level content lives here; price and stock live on variants.
- `deleted_at` soft deletes products that already appear on orders.
- Indexes: `(status, published_at)`, `category_id`.

**PRODUCT_VARIANTS**

- Belongs to a product (`ON DELETE CASCADE`).
- `sku` is unique. `price` must be greater than or equal to zero.
- `option_values` is JSON such as `{"size":"M","color":"Red"}`. The same
  option set should not repeat within one product; enforce with a generated
  hash column or an application rule.
- `currency` defaults to `USD`. KHR is converted for display only.
- `is_active` allows disabling one variant without touching the product.

**STOCK_ITEMS**

- Exactly one row per variant, enforced by a unique `variant_id`.
- `quantity_on_hand` and `quantity_reserved` must be non-negative, and
  `quantity_reserved` must never exceed `quantity_on_hand`.
- Available stock is `quantity_on_hand - quantity_reserved`.
- `low_stock_threshold` drives back-office alerts.

**STOCK_MOVEMENTS**

- Append-only ledger. Rows are never updated or deleted.
- `quantity` is signed: positive for receipts and returns, negative for sales,
  reservations and write-offs.
- `type` is `receipt`, `sale`, `reservation`, `release`, `return` or
  `adjustment`.
- `reference_type` and `reference_id` point at the source document, for
  example an order or a manual adjustment.
- `user_id` is nullable for system-generated movements.
- Index: `(variant_id, created_at)`.

### Shopping

**CARTS**

- `user_id` is nullable so guests can shop before signing in.
- `session_id` identifies a guest cart and is indexed.
- `coupon_id` is nullable and set to `NULL` if the coupon is deleted.
- `status` is `active`, `converted`, `abandoned` or `expired`.
- `expires_at` lets a scheduled job release abandoned carts and their stock
  reservations.
- Application rule: at most one `active` cart per user and per session.

**CART_ITEMS**

- Unique `(cart_id, variant_id)` so a variant is added once and its quantity is
  increased instead of duplicated.
- `quantity` must be greater than zero.
- `unit_price` is a snapshot used to detect price changes before checkout.
- `ON DELETE CASCADE` from the cart; variants are soft deleted, so the
  restriction protects historical rows.

**COUPONS**

- `code` is unique and stored in upper case.
- `type` is `percentage` or `fixed`. `value` is a percentage for the former and
  an amount for the latter.
- `minimum_order_amount` and `maximum_discount` are optional guard rails.
- `usage_limit` limits total redemptions; `usage_limit_per_user` limits each
  customer. `times_used` is maintained transactionally.
- `starts_at` and `ends_at` define the validity window; `is_active` is a manual
  switch.
- Index: `(is_active, starts_at, ends_at)`.

**COUPON_REDEMPTIONS**

- One row per coupon use. Unique `(coupon_id, order_id)` prevents counting the
  same order twice.
- `user_id` is nullable for guest checkout. `order_id` cascades on delete.
- Index: `(user_id, coupon_id)` for per-customer limit checks.

### Orders

**ORDERS**

- `number` is a human-readable unique reference such as
  `AS-20261213-000123`.
- `user_id` is nullable for guest checkout and becomes `NULL` if the account is
  deleted; order history must remain intact.
- `coupon_id` is nullable and set to `NULL` if the coupon is removed.
- `status`: `pending`, `confirmed`, `processing`, `shipped`, `delivered`,
  `cancelled` or `refunded`.
- Money columns (`subtotal`, `discount_total`, `shipping_total`, `tax_total`,
  `grand_total`) are stored in the order currency, normally USD.
- `customer_email` and `customer_phone` are snapshots independent of the user
  profile.
- Indexes: `(user_id, created_at)`, `(status, created_at)`.

**ORDER_ITEMS**

- Belongs to an order (`ON DELETE CASCADE`).
- `product_name`, `variant_name`, `sku`, `unit_price`, `line_total` and
  `discount_total` are snapshots. Renaming or repricing a product later must
  not change an old order.
- `variant_id` is nullable so a deleted variant does not destroy history.
- Index: `order_id`.

**ORDER_ADDRESSES**

- Stores shipping and billing address snapshots with `type` set to `shipping`
  or `billing`.
- Unique `(order_id, type)`.
- Kept separate from `ADDRESSES` because customers edit or delete saved
  addresses after ordering.
- `ON DELETE CASCADE` from the order.

**ORDER_STATUS_HISTORY**

- Append-only audit trail of status transitions.
- `changed_by` is nullable for system transitions and set to `NULL` when a
  staff account is deleted.
- `from_status` is nullable for the first transition.
- Index: `(order_id, created_at)`.

### Payments

**PAYMENTS**

- Belongs to an order. An order may have several attempts, so the relation is
  one-to-many.
- `provider` is `aba_payway`, `wing`, `khqr`, `cod` or a future gateway.
- `method` is `card`, `bank_transfer`, `wallet`, `qr` or `cash`.
- `status`: `pending`, `authorized`, `paid`, `failed`, `refunded` or
  `partially_refunded`.
- `transaction_id` is unique when present; `provider_reference` stores the
  gateway's own identifier.
- `paid_at` and `failure_reason` support reconciliation.
- Index: `(order_id, status)`.

**REFUNDS**

- Belongs to a payment (`ON DELETE CASCADE`).
- `amount` must not exceed the payment amount; this is enforced in the
  application inside a transaction.
- `status`: `pending`, `processing`, `completed` or `failed`.
- `provider_reference` links the refund to the gateway record.

### Deliveries

**DELIVERIES**

- Belongs to an order (`ON DELETE CASCADE`). Split shipments are supported by
  allowing several deliveries per order.
- `carrier` stores the logistics partner, for example a local courier or
  Cambodia Post.
- `status`: `pending`, `assigned`, `picked_up`, `in_transit`,
  `out_for_delivery`, `delivered`, `failed` or `returned`.
- `tracking_number` is nullable until the carrier assigns one.
- `shipping_fee`, `estimated_delivery_at`, `shipped_at` and `delivered_at`
  support customer tracking and reconciliation.
- Index: `(order_id, status)`.

**DELIVERY_EVENTS**

- Append-only tracking timeline for a delivery.
- `status`, `description`, `location` and `occurred_at` are supplied by the
  carrier or by staff.
- Index: `(delivery_id, occurred_at)`.

### Reviews

**REVIEWS**

- `product_id` is required; `variant_id` is optional when the review is about a
  specific option.
- `user_id` is required. Deleting a user cascades their reviews.
- `order_item_id` is optional and unique when present. It proves a verified
  purchase and prevents reviewing the same line twice.
- `rating` is an integer from 1 to 5.
- `status` is `pending`, `approved` or `rejected`; only approved reviews are
  public.
- `is_verified_purchase` is set when `order_item_id` is present.
- Indexes: `(product_id, status, created_at)`, `(user_id, created_at)`.

## Referential actions

| Parent | Child | On delete |
| --- | --- | --- |
| `users` | `addresses`, `carts`, `reviews` | `CASCADE` |
| `users` | `orders`, `coupon_redemptions`, `order_status_history` | `SET NULL` |
| `roles` | `role_user` | `CASCADE` |
| `users` | `role_user` | `CASCADE` |
| `product_categories` | `product_categories` | `SET NULL` |
| `product_categories` | `products` | `SET NULL` |
| `products` | `product_variants`, `reviews` | `CASCADE` |
| `product_variants` | `stock_items`, `stock_movements` | `CASCADE` |
| `product_variants` | `cart_items`, `order_items`, `reviews` | `SET NULL` |
| `carts` | `cart_items` | `CASCADE` |
| `coupons` | `carts`, `orders` | `SET NULL` |
| `coupons` | `coupon_redemptions` | `CASCADE` |
| `orders` | `order_items`, `order_addresses`, `order_status_history`, `payments`, `deliveries` | `CASCADE` |
| `orders` | `coupon_redemptions` | `CASCADE` |
| `payments` | `refunds` | `CASCADE` |
| `deliveries` | `delivery_events` | `CASCADE` |
| `order_items` | `reviews` | `SET NULL` |

Products, variants, addresses and users are soft deleted where history must be
preserved, so cascades rarely run in production.

## Lifecycles

**Order**

`pending` → `confirmed` → `processing` → `shipped` → `delivered`

Any state before `shipped` may move to `cancelled`. A delivered or cancelled
order may move to `refunded` after a successful refund. Every transition writes
a row in `order_status_history`.

**Payment**

`pending` → `authorized` → `paid`

`pending` or `authorized` may become `failed`. `paid` may become `refunded` or
`partially_refunded`. Cash on delivery stays `pending` until the courier
collects the money.

**Delivery**

`pending` → `assigned` → `picked_up` → `in_transit` → `out_for_delivery` →
`delivered`

`failed` and `returned` are terminal branches. Each update appends to
`delivery_events`.

**Stock reservation**

1. Adding an item to a cart does not reserve stock.
2. Checkout starts a database transaction.
3. The service locks the `stock_items` row with `SELECT ... FOR UPDATE`.
4. It checks available stock and increments `quantity_reserved`.
5. It writes a negative `stock_movements` row of type `reservation`.
6. On payment success, `quantity_on_hand` and `quantity_reserved` both
   decrease and a `sale` movement is written.
7. On cancellation or expiry, `quantity_reserved` decreases and a `release`
   movement is written.

## Indexing guidelines

- Every foreign key gets an index, either explicitly or through a composite
  key.
- Product listing: `(status, published_at)` and `category_id`.
- Variant lookup by SKU is a unique index.
- Stock reconciliation: `(variant_id, created_at)` on `stock_movements`.
- Order history: `(user_id, created_at)` and `(status, created_at)`.
- Coupon checks: `(user_id, coupon_id)` on `coupon_redemptions`.
- Review listing: `(product_id, status, created_at)`.
- Avoid indexing free-text columns; add a full-text index on product names and
  descriptions only when search is implemented.

## Open decisions for later releases

- Whether to keep prices in USD only or to store both USD and KHR amounts.
- Which payment gateways to integrate first (ABA PayWay, Wing, KHQR or cash on
  delivery).
- Whether stock is reserved at cart, checkout or payment time. This design
  reserves at checkout.
- Whether reviews require moderation before publication. This design defaults
  to `pending`.
- Multi-warehouse stock. The current model assumes one stock pool per variant
  and would add a `warehouses` table plus a `warehouse_id` on stock tables.

## Not part of v0.1.0

No business migration, model, seeder or factory is created from this document
in release v0.1.0. The next release will turn these tables into Laravel
migrations with foreign keys, indexes and tests.
