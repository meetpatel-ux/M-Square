# M Square — Finalized Full-Stack Architecture Blueprint

> **Scope:** Local men's apparel e-commerce & hyperlocal Chikhli fulfillment platform (Shirts, T-Shirts, Hoodies, Baggy Pants, Track Pants, Socks, and Men's essentials), built to scale seamlessly to **Women** and **Kids** catalogs in future phases without schema or API rewrites.

---

## 1. Locked Technology Stack

| Layer | Selection | Why |
| :--- | :--- | :--- |
| **Frontend (Storefront + Admin/POS + Rider PWA)** | **Next.js 15+ (App Router, TypeScript)**, Tailwind CSS, shadcn/ui, TanStack Query v5, Zustand | Fast mobile-first SSR/ISR, local SEO, on-demand cache revalidation when Admin updates dynamic prices, unified TypeScript UI for shoppers, Chikhli staff, and riders. |
| **Backend API** | **Node.js 22 + TypeScript** (NestJS or Fastify Modular Monolith) + **OpenAPI 3.1 / Swagger** | Strict DTO/schema validation, clean domain boundaries, and 1-click OpenAPI export into **Postman**. |
| **Primary Database** | **PostgreSQL 16 + Prisma ORM** | ACID `SELECT ... FOR UPDATE` row locking (prevents online + walk-in overselling), `CHECK` constraints on stock, and `JSONB` for apparel specs & pricing schedules. *(Preferred over MySQL for concurrency locking & constraint integrity.)* |
| **Cache & Background Jobs** | **Redis 7 + BullMQ** | 15-min checkout stock-hold expiration, OTP rate limiting, Google Maps road-distance cache, idempotency cache, WhatsApp notification queues. |
| **Payments** | **Razorpay (UPI Intent/QR + Checkout)** + **Cash on Delivery (COD)** + **Counter Cash/UPI** | Instant UPI payment reconciliation via signed Razorpay webhooks (`X-Razorpay-Signature`) alongside local COD and Chikhli counter walk-in sales. |
| **Notifications & Auth** | **Phone OTP** (MSG91 / Fast2SMS) + **WhatsApp Business API** (Interakt / Meta Cloud) | High local conversion with mobile OTP login; automated WhatsApp order confirmations, Pickup QR codes, and rider/exchange alerts. |
| **Media Storage & Maps** | **Cloudflare R2 + ImageKit** + **Google Maps Distance Matrix API** (cached) | Zero egress fees for garment photos & defect-return uploads; accurate road distance from Chikhli warehouse cached per pincode/geohash. |
| **API Testing & CI** | **Postman** + **Newman CLI** + **GitHub Actions** | Automated API regression testing on every PR, including Razorpay HMAC webhook simulation. |

---

## 2. System Architecture Overview

```mermaid
flowchart TB
    subgraph Clients["Client Interfaces (Next.js App Router)"]
        Store["Customer Storefront (Men Now / Women & Kids Later)"]
        Admin["Admin & Chikhli Warehouse Portal (Dynamic Pricing, Packing, Walk-in POS)"]
        Rider["Local Delivery Rider PWA (24-48h Runs & Exchanges)"]
        Postman["Postman / Newman CI"]
    end

    subgraph Edge["Edge & Storage"]
        CF["Cloudflare CDN & WAF"]
        R2["Cloudflare R2 + ImageKit (Product & Defect Media)"]
    end

    subgraph Backend["Node.js Backend Modular Monolith (/api/v1)"]
        API["API Gateway (Auth, Rate Limit, Idempotency)"]
        Catalog["Catalog & Audience Engine"]
        Pricing["Dynamic Pricing & Premium-Coupon Engine"]
        Fulfill["Chikhli Distance Fee & SLA Engine"]
        Inventory["Unified Inventory & Walk-in POS Sync"]
        Orders["Orders, Razorpay/COD & Exchange Engine"]
        Jobs["BullMQ Worker (Hold Expiry, Price Alerts, WhatsApp)"]
    end

    subgraph Data["Data Layer"]
        PG[("PostgreSQL 16 (ACID Core)")]
        Redis[("Redis 7 (Locks, Cache, Queues)")]
    end

    subgraph External["External APIs"]
        RZP["Razorpay UPI & Webhooks"]
        WA["WhatsApp & SMS OTP"]
        Maps["Google Maps Distance Matrix"]
    end

    Store --> CF
    Admin --> CF
    Rider --> CF
    CF --> API
    Postman --> API
    Store --> R2
    Admin --> R2

    API --> Catalog
    API --> Pricing
    API --> Fulfill
    API --> Inventory
    API --> Orders

    Catalog --> PG
    Pricing --> PG
    Pricing --> Redis
    Fulfill --> PG
    Fulfill --> Redis
    Inventory --> PG
    Orders --> PG
    Orders --> Jobs
    Jobs --> Redis
    Jobs --> PG

    Orders --> RZP
    RZP -->|"Signed Webhook"| API
    Jobs --> WA
    Fulfill --> Maps
```

---

## 3. Core Business Logic Modules

### 3.1 Hyperlocal Chikhli Delivery Charge & 24–48h SLA Engine

1. **Warehouse Pickup (`WAREHOUSE_PICKUP`):**
   - Delivery fee is always **₹0**.
   - Generates a **6-digit Pickup OTP + QR code** once packed at Chikhli HQ.
   - Unclaimed unpaid pickup holds auto-expire after a configurable hold window (e.g., 48 hours).
2. **Local Home Delivery (`LOCAL_DELIVERY`):**
   - **Free Delivery Override:** If final merchandise subtotal (after item discounts & eligible coupons) is **above ₹1,500** (`> 150000` paise), `delivery_fee_paise = 0`.
   - **Distance-Based Delivery Slabs (Orders `<= ₹1,500`):** Driven by cached driving distance from Chikhli HQ (`delivery_zones` table — editable anytime in Admin):

| Distance from Chikhli Warehouse | Delivery Charge | Target SLA | Notes |
| :--- | :--- | :--- | :--- |
| **`0 – 2.5 km`** | **₹10** (`1000` paise) | Same day / <24 hrs | Core Chikhli town |
| **`2.5 – 5 km`** | **₹15** or **₹20** *(Admin-configurable)* | Within 24 hrs | *(Confirm exact slab before launch)* |
| **`5 – 10 km`** | **₹20** (`2000` paise) | 24–36 hrs | Nearby villages/towns |
| **`10 – 20 km`** | **₹35** (`3500` paise) | 24–48 hrs | Mid-radius local area |
| **`20+ km` (up to max serviceable radius, e.g., 35–40 km)** | **Dynamic up to ₹100** (`3500` + per-km step, capped at `10000` paise) | Max 48 hrs | Extended local coverage |
| **Beyond Max Radius** | Not deliverable at home | — | Prompts **Chikhli Warehouse Pickup (₹0)** |

   - **Distance Lookup Optimization:** Customer's selected map pin / pincode checks `distance_cache` (Redis/PostgreSQL) first. Only cache misses hit **Google Maps Distance Matrix API** (driving distance), storing the result for 30 days.

---

### 3.2 All-Day Dynamic Pricing, Per-Item Discounts & Coupon Exclusion Rule

Admin can manually adjust product/variant prices and discounts at any time of day—or schedule time-windowed dynamic drops—directly from `/ops/pricing`.

#### Exact Calculation Pipeline (100% Server-Side)
1. **Resolve Active Dynamic Price per Variant:**
   - Start with `variant.base_selling_price_paise` (or active `price_schedule` override if a time window is currently running).
2. **Apply Per-Item / Per-Product Discount:**
   - Admin sets `discount_type` (`NONE` | `PERCENT` | `FLAT`), `discount_value`, and the **`is_premium_discount`** flag per item.
   - `discounted_unit_price = applyDiscount(active_price, discount_type, discount_value)`.
3. **Apply Coupon Rules (Premium Discount Exclusion):**
   - Items where `is_premium_discount === true` are **strictly excluded** from all coupon codes (`coupon_eligible = false`).
   - **All-Premium Cart:** If every item in the cart has `is_premium_discount === true` and the customer tries to apply a coupon, return HTTP `422`: *"Coupon cannot be applied because your items already have a Premium Discount."*
   - **Mixed Cart (Premium + Regular Items):** Coupon applies **only** to the subtotal of non-premium items (`is_premium_discount === false`), while premium items keep their existing discount unchanged. *(Note: can also be toggled to whole-cart block via Admin setting if preferred.)*
4. **Check Free Delivery Threshold (`> ₹1,500`):**
   - Compute `net_merchandise_total = sum(line_final_totals)`.
   - If `net_merchandise_total > 150000` paise → `delivery_fee = 0`, else apply distance slab.
5. **Dynamic Price Drift Guard (`409 PRICE_UPDATED`):**
   - Because Admin can update prices any time of day, `POST /orders` verifies the client's `expected_total_paise` against the live recalculated server total. If Admin updated a price seconds earlier, the backend returns `409` with the refreshed breakdown so the user confirms the new price before paying.
   - On every Admin price/discount save, backend purges Redis cache and triggers Next.js `revalidateTag` so the storefront reflects new prices immediately.

---

### 3.3 Unified Inventory: Online Orders + Chikhli Walk-In POS

Both online buyers and walk-in shoppers at the Chikhli warehouse pull from the exact same `inventory_items` table (`qty_on_hand`, `qty_reserved`, `CHECK (qty_on_hand >= qty_reserved)`):

- **Online Checkout (`POST /orders`):** Runs `SELECT ... FOR UPDATE` in PostgreSQL to increment `qty_reserved` for 15 minutes while Razorpay UPI completes (or immediately commits for COD). A BullMQ delayed job automatically releases `qty_reserved` if UPI payment expires/fails.
- **Chikhli Walk-In POS (`/ops/pos`):** Staff scans a garment barcode/SKU, applies any walk-in discount, accepts Cash or Counter UPI, and atomically decrements `qty_on_hand` (`reason = 'WALKIN_POS'`) inside `inventory_movements`.

---

### 3.4 Defect & Size-Exchange Workflow (`returns_exchanges`)

- **Eligibility:** Configurable **3–7 day window** (default 7 days) from `DELIVERED` or `PICKED_UP` timestamp for **Size Issues** or **Manufacturing Defects** (photo proof uploaded to Cloudflare R2 for defects).
- **Fulfillment Options:**
  1. **Chikhli Warehouse Drop-Off:** Customer brings item to Chikhli counter; staff inspects and performs instant size swap or refund/credit.
  2. **Local Rider Pickup & Swap:** Rider picks up the original item and delivers the replacement size in a single trip (replacement SKU is `qty_reserved` immediately upon approval so the requested size doesn't sell out).

---

## 4. Database Schema (PostgreSQL + Prisma)

```mermaid
erDiagram
    AUDIENCES ||--o{ PRODUCT_AUDIENCES : maps
    PRODUCTS ||--o{ PRODUCT_AUDIENCES : belongs_to
    CATEGORIES ||--o{ CATEGORIES : parent_of
    CATEGORIES ||--o{ PRODUCTS : classifies
    SIZE_CHARTS ||--o{ PRODUCTS : guides
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has_skus
    PRODUCT_VARIANTS ||--o{ PRICE_SCHEDULES : dynamic_pricing
    WAREHOUSES ||--o{ INVENTORY_ITEMS : stocks
    PRODUCT_VARIANTS ||--o{ INVENTORY_ITEMS : tracked_in
    INVENTORY_ITEMS ||--o{ INVENTORY_MOVEMENTS : audits

    USERS ||--o{ USER_ADDRESSES : saves
    USERS ||--o{ ORDERS : places
    WAREHOUSES ||--o{ ORDERS : fulfills
    ORDERS ||--o{ ORDER_ITEMS : snapshots
    ORDERS ||--o{ ORDER_FULFILLMENTS : tracks
    ORDERS ||--o{ PAYMENTS : settles
    ORDERS ||--o{ RETURN_EXCHANGE_REQUESTS : handles
```

### Key Tables & Columns (All Prices in Paise `INT`)

- **`audiences`**: `id`, `slug` (`men`, `women`, `kids`), `name`, `is_active` (`true` for `men`, `false` for `women`/`kids` initially)
- **`categories`**: `id`, `parent_id`, `slug` (`shirts`, `t-shirts`, `hoodies`, `baggy-pants`, `track-pants`, `socks`), `size_type` (`ALPHA`, `WAIST`, `SHOE_SOCK`)
- **`size_charts`**: `id`, `audience_id`, `category_id`, `measurements_json`
- **`products`**: `id`, `category_id`, `size_chart_id`, `title`, `slug`, `fabric`, `fit_type`, `attributes_json`, `is_active`
- **`product_variants`**: `id`, `product_id`, `sku` (unique), `barcode`, `color_name`, `color_hex`, `size_label`, `mrp_paise`, `base_selling_price_paise`, `discount_type` (`NONE`/`PERCENT`/`FLAT`), `discount_value`, `is_premium_discount` (`boolean`), `is_active`
- **`price_schedules`**: `id`, `variant_id` (or `product_id`), `override_price_paise`, `discount_type`, `discount_value`, `is_premium_discount`, `starts_at`, `ends_at`, `priority`, `is_active`
- **`coupons`**: `id`, `code` (unique), `discount_type`, `discount_value`, `max_discount_paise`, `min_eligible_subtotal_paise`, `exclude_premium_items` (`true`), `starts_at`, `ends_at`, `usage_limit`
- **`warehouses`**: `id`, `code` (`CHIKHLI-HQ`), `name`, `address`, `pincode`, `lat`, `lng`, `pickup_hours_json`
- **`inventory_items`**: `id`, `warehouse_id`, `variant_id`, `qty_on_hand`, `qty_reserved`, `low_stock_threshold`
- **`inventory_movements`**: `id`, `inventory_item_id`, `delta`, `reason` (`RESERVE`, `RELEASE`, `ONLINE_SALE`, `WALKIN_POS`, `RESTOCK`, `EXCHANGE_IN`, `EXCHANGE_OUT`), `reference_id`, `actor_id`, `created_at`
- **`delivery_zones` & `distance_cache`**:
  - `delivery_zones`: `id`, `warehouse_id`, `name`, `min_km`, `max_km`, `base_fee_paise`, `per_km_extra_paise`, `max_fee_paise`, `eta_min_hours`, `eta_max_hours`, `is_active`
  - `distance_cache`: `cache_key` (pincode / rounded `lat,lng`), `road_distance_km`, `duration_mins`, `expires_at`
- **`orders` & `order_items`**:
  - `orders`: `order_number`, `user_id`, `channel` (`ONLINE` | `WALKIN_POS`), `fulfillment_mode` (`WAREHOUSE_PICKUP` | `LOCAL_DELIVERY` | `COUNTER_POS`), `payment_method` (`RAZORPAY_UPI` | `COD` | `COUNTER_CASH` | `COUNTER_UPI`), `payment_status`, `status`, `mrp_total_paise`, `item_discount_total_paise`, `coupon_discount_total_paise`, `delivery_fee_paise`, `grand_total_paise`, `distance_km_snapshot`, `promised_by`, `shipping_snapshot_json`
  - `order_items`: `variant_id`, `sku_snapshot`, `mrp_paise`, `base_price_paise`, `item_discount_paise`, `is_premium_discount`, `coupon_discount_paise`, `final_line_total_paise`, `quantity`
- **`order_fulfillments`**: `order_id`, `pickup_otp_hash`, `pickup_qr_token`, `rider_id`, `delivery_otp_hash`, `cod_collected_paise`, `dispatched_at`, `completed_at`
- **`payments`**: `order_id`, `provider` (`RAZORPAY` | `COD` | `POS`), `provider_order_id`, `provider_payment_id`, `amount_paise`, `status`, `idempotency_key` (unique), `raw_webhook_json`
- **`return_exchange_requests`**: `id`, `order_id`, `order_item_id`, `type` (`SIZE_EXCHANGE` | `DEFECT_RETURN`), `reason_notes`, `defect_photo_urls_json`, `replacement_variant_id`, `handover_mode` (`WAREHOUSE_DROP` | `RIDER_PICKUP`), `status`, `rider_id`

---

## 5. Order Lifecycle & Checkout Concurrency

```mermaid
sequenceDiagram
    actor User as Customer
    participant Web as Next.js Storefront
    participant API as Node.js API
    participant PG as PostgreSQL
    participant Worker as BullMQ (Redis)
    participant RZP as Razorpay UPI

    User->>Web: Select Chikhli Pickup or Home Delivery + Pin/Address
    Web->>API: POST /api/v1/checkout/quote (items, coupon, mode, lat/lng)
    API-->>Web: Live Dynamic Prices + Premium Coupon Check + Distance Fee (or ₹0 > ₹1500)

    User->>Web: Place Order (Idempotency-Key + expected_total_paise)
    Web->>API: POST /api/v1/orders
    API->>PG: Recompute dynamic total -> compare expected_total_paise
    alt Price changed by Admin mid-checkout
        API-->>Web: 409 PRICE_UPDATED (fresh quote returned)
    else Price matches
        API->>PG: SELECT inventory FOR UPDATE -> reserve qty_reserved
        API->>Worker: Enqueue 15m reservation expiry
        alt Razorpay UPI
            API->>RZP: Create Razorpay Order (method=upi priority)
            RZP-->>API: razorpay_order_id
            API-->>Web: 201 Created + Razorpay options
            User->>RZP: Pays via GPay/PhonePe/UPI
            RZP->>API: POST /webhooks/razorpay (HMAC Verified)
            API->>PG: Confirm order, deduct qty_on_hand & qty_reserved
            API->>Worker: Send WhatsApp confirmation + Pickup QR (if Pickup)
        else COD
            API->>PG: Confirm COD order
            API->>Worker: Send WhatsApp confirmation
            API-->>Web: 201 Created
        end
    end
```

---

## 6. REST API v1 & Postman Engineering Plan

### Core API Groups (`/api/v1`)
- **Auth:** `POST /auth/otp/send`, `POST /auth/otp/verify`, `POST /auth/refresh`
- **Catalog:** `GET /catalog/audiences`, `GET /catalog/categories`, `GET /catalog/products`, `GET /catalog/products/:slug`
- **Pricing & Delivery Quotes:**
  - `POST /delivery/check-serviceability` (returns Chikhli road km, tier fee, 24–48h ETA)
  - `POST /checkout/quote` (evaluates live dynamic item discounts, `is_premium_discount` coupon eligibility, `> ₹1,500` free delivery, and pickup `₹0`)
- **Orders & Payments:** `POST /orders`, `GET /orders/:orderNumber`, `POST /orders/:id/cancel`, `POST /webhooks/razorpay`
- **Returns & Exchanges:** `POST /orders/:id/exchanges`, `GET /orders/:id/exchanges`
- **Admin, Dynamic Pricing & Chikhli Warehouse POS (`/ops/*`):**
  - `POST /ops/products`, `PATCH /ops/variants/:id/pricing` (instant price/discount/%/premium toggle + cache revalidation)
  - `POST /ops/price-schedules` (time-based dynamic pricing)
  - `PATCH /ops/delivery-zones` (edit distance km slabs & caps)
  - `POST /ops/pos/walkin-sale` (Chikhli counter quick sale + instant inventory sync)
  - `GET /ops/orders`, `PATCH /ops/orders/:id/pack`, `POST /ops/pickup/verify`, `POST /ops/delivery/assign`, `PATCH /ops/exchanges/:id`
- **Rider PWA (`/rider/*`):** `GET /rider/tasks`, `POST /rider/deliveries/:id/complete` (Delivery OTP + COD cash collected), `POST /rider/exchanges/:id/complete`

### Postman Automation Setup
1. **Auto-Generated OpenAPI JSON (`/api/docs-json`):** Directly synced into Postman Collection.
2. **Dynamic Postman Scripts:**
   - **Idempotency Header:** Auto-sets `Idempotency-Key: {{$guid}}` on order/payment/POS `POST` calls.
   - **Token Chaining:** `/auth/otp/verify` test script automatically stores `accessToken` into the active Postman environment (`local` / `staging`).
   - **Razorpay Local Webhook Signing:** Pre-request script computes `X-Razorpay-Signature` via `CryptoJS.HmacSHA256(pm.request.body.raw, secret)` so UPI webhook flows can be tested end-to-end locally in Postman.
   - **Price-Drift & Coupon Tests:** Automated assertions verify:
     - `is_premium_discount = true` items reject/skip coupons.
     - Orders `> ₹1,500` return `deliveryFeePaise === 0`.
     - Distance `<= 2.5 km` returns `1000` paise (₹10), `5–10 km` returns `2000` paise (₹20), `10–20 km` returns `3500` paise (₹35), `> 20 km` capped `<= 10000` paise (₹100).

---

## 7. Next.js Monorepo Project Structure (Ready to Scaffold)

```text
m-square/
├── apps/
│   ├── web/                    # Next.js 15+ (Storefront + /ops Admin/POS + /rider PWA)
│   └── api/                    # Node.js TypeScript Backend (NestJS/Fastify + Prisma + BullMQ)
├── packages/
│   └── shared/                 # Shared TypeScript types, Zod schemas, currency/paise helpers
├── postman/
│   ├── msquare.collection.json # Pre-configured Postman collection
│   └── local.env.json          # Local environment variables
├── docker-compose.yml          # PostgreSQL 16 + Redis 7 for local dev
└── docs/
    └── ARCHITECTURE.md
```
