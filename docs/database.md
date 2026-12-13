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
