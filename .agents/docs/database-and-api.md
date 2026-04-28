# Database Schema & API Endpoints

---

## 6. Database Schema (ERD)

### Entities chính

```sql
USERS
├── id (PK, UUID)
├── email (unique)
├── password_hash
├── name
├── phone
├── role: ENUM('seller', 'admin')
├── created_at
└── updated_at

STORES
├── id (PK)
├── user_id (FK → USERS)
├── platform: ENUM('shopify', 'amazon', 'tiktok', 'woocommerce', 'manual')
├── shop_url
├── api_key (encrypted)
├── is_active
├── created_at
└── updated_at

PRODUCTS
├── id (PK)
├── slug (unique)
├── name
├── description
├── base_price_usd
├── material
├── production_days
├── design_type: ENUM('dtg', 'emb', '2d', '3d')
├── is_active
├── created_at
└── updated_at

PRODUCT_VARIANTS
├── id (PK)
├── product_id (FK → PRODUCTS)
├── sku (unique)
├── size
├── color
├── price_usd
└── stock_status

PRODUCT_IMAGES
├── id (PK)
├── product_id (FK → PRODUCTS)
├── url
└── sort_order

COLLECTIONS
├── id (PK)
├── name
├── slug (unique)
└── description

PRODUCT_COLLECTIONS (N-N)
├── product_id (FK)
└── collection_id (FK)

PRODUCT_TAGS (N-N)
├── product_id (FK)
└── tag: VARCHAR

ORDERS
├── id (PK)
├── store_id (FK → STORES)
├── user_id (FK → USERS)
├── external_order_id (from Shopify/Amazon)
├── status: ENUM('pending','processing','printed','shipping','delivered','cancelled','disputed','refunded','resent')
├── payment_status: ENUM('unpaid','paid','refunded')
├── shipping_method: ENUM('standard','ground','express','3days','special','platform','seller','us_island')
├── shipping_address_json
├── billing_address_json
├── total_usd
├── base_cost_usd
├── shipping_fee_usd
├── tax_usd
├── tracking_number
├── tracking_carrier
├── notes
├── created_at
└── updated_at

ORDER_LINE_ITEMS
├── id (PK)
├── order_id (FK → ORDERS)
├── product_variant_id (FK → PRODUCT_VARIANTS)
├── design_id (FK → DESIGNS)
├── quantity
└── unit_price_usd

DESIGNS
├── id (PK)
├── user_id (FK → USERS)
├── design_sku (unique)
├── product_id (FK → PRODUCTS)
├── file_url (S3 URL)
├── mockup_url (S3 URL)
├── file_type: ENUM('mockup','design','emb','blueprint')
├── status: ENUM('pending_review','approved','rejected')
├── reviewer_note
├── created_at
└── updated_at

WALLET_ACCOUNTS
├── id (PK)
├── user_id (FK → USERS, unique)
├── balance_usd
├── balance_available_usd
├── balance_hold_usd
├── limit_debit_usd
└── updated_at

WALLET_TRANSACTIONS
├── id (PK)
├── wallet_id (FK → WALLET_ACCOUNTS)
├── amount_usd (positive=credit, negative=debit)
├── type: ENUM('topup','payment','refund')
├── reference_id (order_id hoặc payment_transaction_id)
├── payment_method: ENUM('stripe','paypal','bank_transfer','acb_qr')
├── status: ENUM('pending','completed','failed')
└── created_at

BLOG_POSTS
├── id (PK)
├── slug (unique)
├── title
├── content (HTML/Markdown)
├── tags: JSON array
├── published_at
└── updated_at

NEWSLETTER_SUBSCRIBERS
├── id (PK)
├── email (unique)
└── subscribed_at

CONTACT_MESSAGES
├── id (PK)
├── name
├── email
├── message
├── is_read
└── created_at

STAFF_PERMISSIONS
├── id (PK)
├── user_id (FK → USERS) -- staff user
├── owner_id (FK → USERS) -- seller who invited
├── permissions: JSON array ['read_orders', 'read_fulfillments', ...]
└── created_at
```

### Relationships

| Relationship | Type |
|-------------|------|
| USERS → STORES | 1-N |
| USERS → ORDERS | 1-N |
| STORES → ORDERS | 1-N |
| ORDERS → ORDER_LINE_ITEMS | 1-N |
| PRODUCTS → PRODUCT_VARIANTS | 1-N |
| PRODUCTS → PRODUCT_IMAGES | 1-N |
| PRODUCTS ↔ COLLECTIONS | N-N |
| PRODUCTS ↔ TAGS | N-N |
| ORDER_LINE_ITEMS → DESIGNS | N-1 |
| USERS → WALLET_ACCOUNTS | 1-1 |
| WALLET_ACCOUNTS → WALLET_TRANSACTIONS | 1-N |
| USERS → STAFF_PERMISSIONS | 1-N (seller → nhiều staff) |

### Database Indexes cần thiết

```sql
-- Orders
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_tracking ON orders(tracking_number);

-- Products
CREATE UNIQUE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_product_variants_sku ON product_variants(sku);

-- Designs
CREATE UNIQUE INDEX idx_designs_sku ON designs(design_sku);
CREATE INDEX idx_designs_user_id ON designs(user_id);

-- Wallet
CREATE INDEX idx_wallet_transactions_wallet_id ON wallet_transactions(wallet_id);
CREATE INDEX idx_wallet_transactions_created_at ON wallet_transactions(created_at);
```

---

## 7. API Endpoints

### Auth APIs

| Method | Endpoint | Payload | Response |
|--------|---------|---------|---------|
| POST | `/api/auth/login` | `{email, password}` | `{token, user, expires}` |
| POST | `/api/auth/register` | `{email, password, name, store_name}` | `{token, user}` |
| POST | `/api/auth/logout` | `{}` | `{success}` |
| POST | `/api/auth/forgot-password` | `{email}` | `{success}` |
| POST | `/api/auth/reset-password` | `{token, password}` | `{success}` |

### Product APIs

| Method | Endpoint | Params | Response |
|--------|---------|--------|---------|
| GET | `/api/products` | `?tag=&collection=&p=&per_page=30` | `{products[], total, pages}` |
| GET | `/api/products/{slug}` | — | `{product: {name, price, sku, variants[], images[]}}` |
| GET | `/api/products/search-sku` | `?q={sku_code}` | `{product}` |
| GET | `/api/collections` | — | `{collections[]}` |

### Order APIs

| Method | Endpoint | Payload | Response |
|--------|---------|---------|---------|
| GET | `/api/orders` | `?status=&page=&limit=` | `{orders[], total}` |
| GET | `/api/orders/{id}` | — | `{order}` |
| POST | `/api/orders/preview` | `{line_items[], shipping_address, shipping_method}` | `{base_cost, shipping_fee, tax, total}` |
| POST | `/api/orders` | `{store_id, line_items[], shipping_address, shipping_method}` | `{order}` |
| PUT | `/api/orders/{id}` | `{shipping_address}` | `{order}` |
| POST | `/api/orders/{id}/payment` | `{}` | `{success, transaction_id}` |
| POST | `/api/orders/{id}/cancel` | `{}` | `{success}` (chỉ khi PENDING) |
| POST | `/api/orders/import` | `FormData: {file: CSV}` | `{imported: N, errors[]}` |

### Design APIs

| Method | Endpoint | Payload | Response |
|--------|---------|---------|---------|
| GET | `/api/designs` | `?page=&limit=` | `{designs[]}` |
| GET | `/api/designs/{id}` | — | `{design}` |
| POST | `/api/designs` | `{design_sku, product_id, file_url, mockup_url}` | `{design}` |
| PUT | `/api/designs/{id}` | `{file_url, mockup_url}` | `{design}` |
| DELETE | `/api/designs/{id}` | — | `{success}` |
| GET | `/api/designs/upload-url` | `?filename=&type=` | `{upload_url, s3_key}` (Pre-signed URL) |

### Store Integration APIs

| Method | Endpoint | Payload | Response |
|--------|---------|---------|---------|
| GET | `/api/stores` | — | `{stores[]}` |
| POST | `/api/stores/connect` | `{platform, api_key, shop_url}` | `{store_id, status}` |
| DELETE | `/api/stores/{id}` | — | `{success}` |
| POST | `/api/stores/{id}/sync` | `{}` | `{synced_orders: N}` |
| POST | `/api/webhooks/shopify` | Shopify webhook payload | `{success}` |

### Wallet APIs

| Method | Endpoint | Payload | Response |
|--------|---------|---------|---------|
| GET | `/api/wallet/balance` | — | `{balance, balance_available, balance_hold, limit_debit}` |
| GET | `/api/wallet/transactions` | `?page=&limit=` | `{transactions[]}` |
| POST | `/api/wallet/topup/qrcode` | `{amount}` | `{qr_code_url, memo, bank_account}` |
| POST | `/api/webhooks/acb` | ACB bank webhook | `{success}` |

### Shipping APIs

| Method | Endpoint | Params | Response |
|--------|---------|--------|---------|
| GET | `/api/shipping/rates` | `?country=&weight=` | `{rates: [{method, price, estimated_days}]}` |
| GET | `/api/shipping/tracking/{tracking_no}` | — | `{events[], status, carrier}` |

### Blog/CMS APIs

| Method | Endpoint | Params | Response |
|--------|---------|--------|---------|
| GET | `/api/blog/posts` | `?tags=&page=` | `{posts[], total}` |
| GET | `/api/blog/posts/{slug}` | — | `{post}` |
| POST | `/api/newsletter/subscribe` | `{email}` | `{success}` |
| POST | `/api/contact` | `{name, email, message}` | `{success}` |
