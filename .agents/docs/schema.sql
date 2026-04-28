-- ============================================================
-- LENFUL PRINT-ON-DEMAND — PostgreSQL Schema
-- ============================================================
-- Quyết định thiết kế:
--   - UUID cho bảng core (users, orders, designs, transactions)
--   - BIGSERIAL cho bảng lookup/reference (products, variants, ...)
--   - Tất cả timestamps dùng TIMESTAMPTZ
--   - Soft delete qua deleted_at (chỉ DESIGNS)
--   - Giá tính từ products.base_price_usd, variant không override
--   - Design files tách bảng riêng (DESIGN_FILES)
--   - Version history qua DESIGN_VERSIONS
--   - Staff revoke dùng is_active flag, không xóa bản ghi
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role        AS ENUM ('seller', 'admin');
CREATE TYPE platform_type    AS ENUM ('shopify', 'amazon', 'tiktok', 'woocommerce', 'etsy', 'manual');
CREATE TYPE design_type      AS ENUM ('dtg', 'emb', '2d', '3d');
CREATE TYPE stock_status     AS ENUM ('in_stock', 'out_of_stock', 'discontinued');
CREATE TYPE design_status    AS ENUM ('pending_review', 'approved', 'rejected');
CREATE TYPE file_type        AS ENUM ('mockup', 'design', 'emb', 'blueprint');
CREATE TYPE order_status     AS ENUM ('pending', 'processing', 'printed', 'shipping', 'delivered', 'cancelled', 'disputed', 'refunded', 'resent');
CREATE TYPE payment_status   AS ENUM ('unpaid', 'paid', 'refunded');
CREATE TYPE shipping_method  AS ENUM ('standard', 'ground', 'express', '3days', 'special', 'platform', 'seller', 'us_island');
CREATE TYPE txn_type         AS ENUM ('topup', 'payment', 'refund');
CREATE TYPE payment_method   AS ENUM ('stripe', 'paypal', 'bank_transfer', 'acb_qr');
CREATE TYPE txn_status       AS ENUM ('pending', 'completed', 'failed');
CREATE TYPE wallet_txn_type  AS ENUM ('credit', 'debit');

-- ============================================================
-- 1. USERS
-- ============================================================

CREATE TABLE users (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT        NOT NULL,
    name          VARCHAR(255) NOT NULL,
    phone         VARCHAR(50),
    role          user_role   NOT NULL DEFAULT 'seller',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_role  ON users (role);

-- ============================================================
-- 2. USER_SUBSCRIPTIONS
-- ============================================================
-- Extensible cho premium tiers: Lenful Black, Pro, Enterprise, v.v.
-- Một user có thể có nhiều subscription (lịch sử), is_active = TRUE là hiện tại.

CREATE TABLE user_subscriptions (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    plan_type  VARCHAR(100) NOT NULL,       -- 'lenful_black', 'pro', 'enterprise', ...
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,                 -- NULL = lifetime / until cancelled
    is_active  BOOLEAN     NOT NULL DEFAULT TRUE,
    metadata   JSONB,                       -- plan-specific config, extensible
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_subs_user_id ON user_subscriptions (user_id);
CREATE INDEX idx_user_subs_active  ON user_subscriptions (user_id, is_active) WHERE is_active = TRUE;
CREATE INDEX idx_user_subs_expires ON user_subscriptions (expires_at) WHERE expires_at IS NOT NULL;

-- ============================================================
-- 3. STAFF_PERMISSIONS
-- ============================================================
-- user_id = staff được mời, owner_id = seller mời
-- is_active = FALSE khi bị thu hồi quyền (không xóa bản ghi)

CREATE TABLE staff_permissions (
    id          BIGSERIAL   PRIMARY KEY,
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    owner_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    permissions JSONB       NOT NULL DEFAULT '[]', -- ['read_orders', 'read_wallet', ...]
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_staff_owner UNIQUE (user_id, owner_id)
);

CREATE INDEX idx_staff_perm_user_id  ON staff_permissions (user_id);
CREATE INDEX idx_staff_perm_owner_id ON staff_permissions (owner_id);
CREATE INDEX idx_staff_perm_active   ON staff_permissions (owner_id, is_active) WHERE is_active = TRUE;

-- ============================================================
-- 4. STORES
-- ============================================================

CREATE TABLE stores (
    id                BIGSERIAL    PRIMARY KEY,
    user_id           UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    platform          platform_type NOT NULL,
    shop_url          VARCHAR(500) NOT NULL,
    api_key_encrypted TEXT,                  -- encrypted tại application layer
    webhook_secret    TEXT,
    is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
    last_synced_at    TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_stores_user_id  ON stores (user_id);
CREATE INDEX idx_stores_platform ON stores (platform);
CREATE INDEX idx_stores_active   ON stores (user_id, is_active) WHERE is_active = TRUE;

-- ============================================================
-- 5. COLLECTIONS
-- ============================================================

CREATE TABLE collections (
    id          BIGSERIAL    PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    slug        VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    sort_order  INT          NOT NULL DEFAULT 0,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_collections_slug   ON collections (slug);
CREATE INDEX idx_collections_active ON collections (is_active, sort_order) WHERE is_active = TRUE;

-- ============================================================
-- 6. PRODUCTS
-- ============================================================
-- base_price_usd là giá duy nhất — variant không override

CREATE TABLE products (
    id                   BIGSERIAL    PRIMARY KEY,
    slug                 VARCHAR(255) NOT NULL UNIQUE,
    name                 VARCHAR(255) NOT NULL,
    description          TEXT,
    base_price_usd       NUMERIC(10,2) NOT NULL CHECK (base_price_usd >= 0),
    material             VARCHAR(255),
    production_days      SMALLINT     CHECK (production_days > 0),
    design_type          design_type  NOT NULL,
    fulfillment_location VARCHAR(255),
    is_active            BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_slug        ON products (slug);
CREATE INDEX idx_products_design_type ON products (design_type);
CREATE INDEX idx_products_active      ON products (is_active) WHERE is_active = TRUE;

-- ============================================================
-- 7. PRODUCT_VARIANTS
-- ============================================================
-- Không có cột price — giá lấy từ products.base_price_usd

CREATE TABLE product_variants (
    id           BIGSERIAL   PRIMARY KEY,
    product_id   BIGINT      NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    sku          VARCHAR(100) NOT NULL UNIQUE,
    size         VARCHAR(50),
    color        VARCHAR(100),
    stock_status stock_status NOT NULL DEFAULT 'in_stock',
    sort_order   INT         NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_variants_product_id   ON product_variants (product_id);
CREATE INDEX idx_variants_sku          ON product_variants (sku);
CREATE INDEX idx_variants_stock_status ON product_variants (stock_status);

-- ============================================================
-- 8. PRODUCT_IMAGES
-- ============================================================

CREATE TABLE product_images (
    id         BIGSERIAL   PRIMARY KEY,
    product_id BIGINT      NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    url        TEXT        NOT NULL,
    alt_text   VARCHAR(500),
    sort_order INT         NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_product_images_product_id ON product_images (product_id, sort_order);

-- ============================================================
-- 9. PRODUCT_COLLECTIONS (N-N)
-- ============================================================

CREATE TABLE product_collections (
    product_id    BIGINT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    collection_id BIGINT NOT NULL REFERENCES collections (id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, collection_id)
);

CREATE INDEX idx_product_collections_collection ON product_collections (collection_id);

-- ============================================================
-- 10. PRODUCT_TAGS (N-N)
-- ============================================================

CREATE TABLE product_tags (
    product_id BIGINT       NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    tag        VARCHAR(100) NOT NULL,
    PRIMARY KEY (product_id, tag)
);

CREATE INDEX idx_product_tags_tag ON product_tags (tag);

-- ============================================================
-- 11. DESIGNS
-- ============================================================
-- Soft delete qua deleted_at — không xóa thật để bảo toàn order history
-- current_version sync với design_versions.version_number mới nhất

CREATE TABLE designs (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID         NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    design_sku      VARCHAR(100) NOT NULL UNIQUE,
    product_id      BIGINT       NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    status          design_status NOT NULL DEFAULT 'pending_review',
    current_version INT          NOT NULL DEFAULT 1 CHECK (current_version >= 1),
    reviewer_note   TEXT,
    reviewed_at     TIMESTAMPTZ,
    reviewed_by     UUID         REFERENCES users (id) ON DELETE SET NULL,
    deleted_at      TIMESTAMPTZ,                -- soft delete
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_designs_user_id    ON designs (user_id);
CREATE INDEX idx_designs_product_id ON designs (product_id);
CREATE INDEX idx_designs_status     ON designs (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_designs_sku        ON designs (design_sku) WHERE deleted_at IS NULL;
CREATE INDEX idx_designs_active     ON designs (user_id, deleted_at) WHERE deleted_at IS NULL;

-- ============================================================
-- 12. DESIGN_VERSIONS
-- ============================================================
-- Mỗi lần seller submit/resubmit tạo 1 bản ghi mới
-- version_number tăng dần, unique per design

CREATE TABLE design_versions (
    id             BIGSERIAL     PRIMARY KEY,
    design_id      UUID          NOT NULL REFERENCES designs (id) ON DELETE CASCADE,
    version_number INT           NOT NULL CHECK (version_number >= 1),
    status         design_status NOT NULL DEFAULT 'pending_review',
    reviewer_note  TEXT,
    submitted_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    reviewed_at    TIMESTAMPTZ,
    CONSTRAINT uq_design_version UNIQUE (design_id, version_number)
);

CREATE INDEX idx_design_versions_design_id ON design_versions (design_id, version_number);

-- ============================================================
-- 13. DESIGN_FILES
-- ============================================================
-- Mỗi file (mockup/design/emb/blueprint) là 1 bản ghi riêng
-- version_number join với design_versions qua (design_id, version_number)

CREATE TABLE design_files (
    id              BIGSERIAL   PRIMARY KEY,
    design_id       UUID        NOT NULL REFERENCES designs (id) ON DELETE CASCADE,
    version_number  INT         NOT NULL CHECK (version_number >= 1),
    file_type       file_type   NOT NULL,
    file_url        TEXT        NOT NULL,
    file_size_bytes BIGINT      CHECK (file_size_bytes > 0),
    mime_type       VARCHAR(100),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_design_files_design_id ON design_files (design_id, version_number);
CREATE INDEX idx_design_files_type      ON design_files (design_id, file_type);

-- ============================================================
-- 14. ORDERS
-- ============================================================
-- store_id nullable: đơn tạo thủ công không có store
-- Partial unique index: (store_id, external_order_id) khi store_id IS NOT NULL
-- delivered_at lưu để tính deadline 15 ngày khiếu nại

CREATE TABLE orders (
    id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id          BIGINT        REFERENCES stores (id) ON DELETE SET NULL,
    user_id           UUID          NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    external_order_id VARCHAR(255),
    status            order_status  NOT NULL DEFAULT 'pending',
    payment_status    payment_status NOT NULL DEFAULT 'unpaid',
    shipping_method   shipping_method NOT NULL DEFAULT 'standard',
    shipping_address  JSONB         NOT NULL,
    billing_address   JSONB,
    base_cost_usd     NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (base_cost_usd >= 0),
    shipping_fee_usd  NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (shipping_fee_usd >= 0),
    tax_usd           NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (tax_usd >= 0),
    total_usd         NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_usd >= 0),
    tracking_number   VARCHAR(255),
    tracking_carrier  VARCHAR(100),
    notes             TEXT,
    paid_at           TIMESTAMPTZ,
    shipped_at        TIMESTAMPTZ,
    delivered_at      TIMESTAMPTZ,
    cancelled_at      TIMESTAMPTZ,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Unique external order per store (chỉ khi store_id IS NOT NULL)
CREATE UNIQUE INDEX uq_orders_store_external
    ON orders (store_id, external_order_id)
    WHERE store_id IS NOT NULL AND external_order_id IS NOT NULL;

CREATE INDEX idx_orders_user_id        ON orders (user_id);
CREATE INDEX idx_orders_store_id       ON orders (store_id) WHERE store_id IS NOT NULL;
CREATE INDEX idx_orders_status         ON orders (status);
CREATE INDEX idx_orders_payment_status ON orders (payment_status);
CREATE INDEX idx_orders_created_at     ON orders (created_at DESC);
CREATE INDEX idx_orders_delivered_at   ON orders (delivered_at) WHERE delivered_at IS NOT NULL;
CREATE INDEX idx_orders_tracking       ON orders (tracking_number) WHERE tracking_number IS NOT NULL;

-- ============================================================
-- 15. ORDER_LINE_ITEMS
-- ============================================================
-- design_id nullable (SET NULL khi design bị soft delete)
-- snapshot columns bảo toàn thông tin tại thời điểm đặt hàng

CREATE TABLE order_line_items (
    id                       BIGSERIAL    PRIMARY KEY,
    order_id                 UUID         NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_variant_id       BIGINT       NOT NULL REFERENCES product_variants (id) ON DELETE RESTRICT,
    design_id                UUID         REFERENCES designs (id) ON DELETE SET NULL,
    design_sku_snapshot      VARCHAR(100),  -- snapshot design_sku tại thời điểm đặt
    design_file_url_snapshot TEXT,          -- snapshot URL file design chính
    quantity                 SMALLINT     NOT NULL CHECK (quantity > 0),
    unit_price_usd           NUMERIC(10,2) NOT NULL CHECK (unit_price_usd >= 0),
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_line_items_order_id   ON order_line_items (order_id);
CREATE INDEX idx_line_items_variant_id ON order_line_items (product_variant_id);
CREATE INDEX idx_line_items_design_id  ON order_line_items (design_id) WHERE design_id IS NOT NULL;

-- ============================================================
-- 16. WALLET_ACCOUNTS
-- ============================================================
-- balance_available = balance_usd - balance_hold_usd (computed tại query time)
-- CHECK constraint ngăn debit vượt quá limit_debit

CREATE TABLE wallet_accounts (
    id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID          NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    balance_usd      NUMERIC(12,2) NOT NULL DEFAULT 0,
    balance_hold_usd NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (balance_hold_usd >= 0),
    limit_debit_usd  NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (limit_debit_usd >= 0),
    updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_wallet_balance CHECK (balance_usd >= -limit_debit_usd)
);

CREATE INDEX idx_wallet_user_id ON wallet_accounts (user_id);

-- ============================================================
-- 17. PAYMENT_TRANSACTIONS
-- ============================================================
-- Ghi nhận giao dịch với cổng thanh toán bên ngoài (Stripe, ACB, v.v.)
-- external_ref = Stripe charge ID, ACB transaction ref, v.v.

CREATE TABLE payment_transactions (
    id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID          NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    type           txn_type      NOT NULL,
    amount_usd     NUMERIC(12,2) NOT NULL CHECK (amount_usd > 0),
    payment_method payment_method NOT NULL,
    status         txn_status    NOT NULL DEFAULT 'pending',
    external_ref   VARCHAR(500),
    metadata       JSONB,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_txn_user_id      ON payment_transactions (user_id);
CREATE INDEX idx_payment_txn_status       ON payment_transactions (status);
CREATE INDEX idx_payment_txn_external_ref ON payment_transactions (external_ref) WHERE external_ref IS NOT NULL;
CREATE INDEX idx_payment_txn_created_at   ON payment_transactions (created_at DESC);

-- ============================================================
-- 18. WALLET_TRANSACTIONS
-- ============================================================
-- Ledger nội bộ của ví — mỗi thay đổi số dư là 1 bản ghi
-- amount_usd: dương = credit, âm = debit
-- CHECK constraint đảm bảo type khớp với dấu của amount

CREATE TABLE wallet_transactions (
    id                     UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id              UUID          NOT NULL REFERENCES wallet_accounts (id) ON DELETE RESTRICT,
    payment_transaction_id UUID          REFERENCES payment_transactions (id) ON DELETE SET NULL,
    order_id               UUID          REFERENCES orders (id) ON DELETE SET NULL,
    amount_usd             NUMERIC(12,2) NOT NULL,
    type                   wallet_txn_type NOT NULL,
    description            TEXT,
    created_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_wallet_txn_sign CHECK (
        (type = 'credit' AND amount_usd > 0) OR
        (type = 'debit'  AND amount_usd < 0)
    )
);

CREATE INDEX idx_wallet_txn_wallet_id  ON wallet_transactions (wallet_id, created_at DESC);
CREATE INDEX idx_wallet_txn_order_id   ON wallet_transactions (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX idx_wallet_txn_payment_id ON wallet_transactions (payment_transaction_id) WHERE payment_transaction_id IS NOT NULL;

-- ============================================================
-- 19. BLOG_POSTS
-- ============================================================
-- published_at = NULL nghĩa là draft
-- tags dùng TEXT[] + GIN index để query nhanh theo tag

CREATE TABLE blog_posts (
    id            BIGSERIAL    PRIMARY KEY,
    slug          VARCHAR(255) NOT NULL UNIQUE,
    title         VARCHAR(500) NOT NULL,
    content       TEXT         NOT NULL,
    excerpt       TEXT,
    author_id     UUID         NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    tags          TEXT[]       NOT NULL DEFAULT '{}',
    thumbnail_url TEXT,
    published_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_blog_slug      ON blog_posts (slug);
CREATE INDEX idx_blog_author    ON blog_posts (author_id);
CREATE INDEX idx_blog_published ON blog_posts (published_at DESC) WHERE published_at IS NOT NULL;
CREATE INDEX idx_blog_tags      ON blog_posts USING GIN (tags);

-- ============================================================
-- 20. NEWSLETTER_SUBSCRIBERS
-- ============================================================

CREATE TABLE newsletter_subscribers (
    id              BIGSERIAL    PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    subscribed_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    unsubscribed_at TIMESTAMPTZ             -- NULL = vẫn đang subscribe
);

CREATE INDEX idx_newsletter_email  ON newsletter_subscribers (email);
CREATE INDEX idx_newsletter_active ON newsletter_subscribers (subscribed_at) WHERE unsubscribed_at IS NULL;

-- ============================================================
-- 21. CONTACT_MESSAGES
-- ============================================================

CREATE TABLE contact_messages (
    id         BIGSERIAL    PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    email      VARCHAR(255) NOT NULL,
    subject    VARCHAR(500),
    message    TEXT         NOT NULL,
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contact_unread ON contact_messages (created_at DESC) WHERE is_read = FALSE;
CREATE INDEX idx_contact_email  ON contact_messages (email);

-- ============================================================
-- PHASE 1 ADDITIONS
-- ============================================================

-- ============================================================
-- 22. NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type          VARCHAR(100) NOT NULL,       -- NotificationType enum value
    title         VARCHAR(500) NOT NULL,
    body          TEXT         NOT NULL,
    is_read       BOOLEAN      NOT NULL DEFAULT FALSE,
    metadata      JSONB,                       -- {orderId, designId, ...} cho deep link
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id   ON notifications (user_id, created_at DESC);
CREATE INDEX idx_notifications_unread    ON notifications (user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_type      ON notifications (type);

-- ============================================================
-- 23. DISPUTES
-- ============================================================

CREATE TABLE disputes (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID         NOT NULL REFERENCES orders (id) ON DELETE RESTRICT,
    reason          VARCHAR(100) NOT NULL,     -- DisputeReason enum
    description     TEXT         NOT NULL,
    evidence_urls   TEXT[]       NOT NULL DEFAULT '{}',
    status          VARCHAR(50)  NOT NULL DEFAULT 'open',  -- open|under_review|resolved|rejected
    resolution      VARCHAR(50),               -- refunded|resent|no_action
    admin_note      TEXT,
    resolved_by     UUID         REFERENCES users (id) ON DELETE SET NULL,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_dispute_order UNIQUE (order_id)  -- 1 dispute active per order
);

CREATE INDEX idx_disputes_order_id  ON disputes (order_id);
CREATE INDEX idx_disputes_status    ON disputes (status);
CREATE INDEX idx_disputes_created   ON disputes (created_at DESC);

-- ============================================================
-- 24. PRODUCT_RELATED (People Also View — N-N)
-- ============================================================

CREATE TABLE product_related (
    product_id         BIGINT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    related_product_id BIGINT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    sort_order         INT    NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, related_product_id),
    CONSTRAINT chk_no_self_related CHECK (product_id <> related_product_id)
);

CREATE INDEX idx_product_related_product ON product_related (product_id, sort_order);

-- ============================================================
-- PHASE 2 ADDITIONS
-- ============================================================

-- ============================================================
-- 25. CUSTOMERS
-- ============================================================

CREATE TABLE customers (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id             BIGINT       NOT NULL REFERENCES stores (id) ON DELETE CASCADE,
    external_customer_id VARCHAR(255),
    email                VARCHAR(255),
    first_name           VARCHAR(255),
    last_name            VARCHAR(255),
    phone                VARCHAR(50),
    last_order_at        TIMESTAMPTZ,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_customer_store_external UNIQUE (store_id, external_customer_id)
);

CREATE INDEX idx_customers_store_id ON customers (store_id);
CREATE INDEX idx_customers_email    ON customers (email) WHERE email IS NOT NULL;

-- Thêm customer_id vào orders (nullable — đơn thủ công không có customer)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers (id) ON DELETE SET NULL;
CREATE INDEX idx_orders_customer_id ON orders (customer_id) WHERE customer_id IS NOT NULL;

-- ============================================================
-- 26. SAVED_ADDRESSES
-- ============================================================

CREATE TABLE saved_addresses (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    label      VARCHAR(255) NOT NULL,
    address    JSONB        NOT NULL,
    is_default BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_saved_addresses_user_id ON saved_addresses (user_id);
-- Chỉ 1 default per user
CREATE UNIQUE INDEX uq_saved_address_default
    ON saved_addresses (user_id)
    WHERE is_default = TRUE;

-- ============================================================
-- 27. EXPORT_JOBS
-- ============================================================

CREATE TABLE export_jobs (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type          VARCHAR(100) NOT NULL,       -- ExportType enum
    status        VARCHAR(50)  NOT NULL DEFAULT 'queued',  -- queued|processing|ready|failed
    download_url  TEXT,
    expires_at    TIMESTAMPTZ,
    filter_json   JSONB,                       -- filter params đã dùng
    row_count     INT,
    error_message TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at  TIMESTAMPTZ
);

CREATE INDEX idx_export_jobs_user_id ON export_jobs (user_id, created_at DESC);
CREATE INDEX idx_export_jobs_status  ON export_jobs (status) WHERE status IN ('queued', 'processing');

-- ============================================================
-- 28. API_KEYS
-- ============================================================

CREATE TABLE api_keys (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name         VARCHAR(255) NOT NULL,
    key_hash     TEXT         NOT NULL UNIQUE,  -- bcrypt hash của full key
    key_prefix   VARCHAR(20)  NOT NULL,         -- 8 ký tự đầu để hiển thị
    scopes       TEXT[]       NOT NULL DEFAULT '{}',
    last_used_at TIMESTAMPTZ,
    expires_at   TIMESTAMPTZ,
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_api_keys_user_id ON api_keys (user_id);
CREATE INDEX idx_api_keys_active  ON api_keys (user_id, is_active) WHERE is_active = TRUE;

-- Thêm cột OAuth tokens vào stores (cho Amazon, TikTok)
ALTER TABLE stores ADD COLUMN IF NOT EXISTS oauth_token_encrypted          TEXT;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS oauth_refresh_token_encrypted  TEXT;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS oauth_token_expires_at         TIMESTAMPTZ;

-- ============================================================
-- PHASE 3 ADDITIONS
-- ============================================================

-- ============================================================
-- 29. PLAN_CONFIGS
-- ============================================================

CREATE TABLE plan_configs (
    plan_type    VARCHAR(100) PRIMARY KEY,      -- 'free', 'lenful_black', 'pro', 'enterprise'
    display_name VARCHAR(255) NOT NULL,
    description  TEXT,
    price_usd    NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (price_usd >= 0),
    billing_cycle VARCHAR(50) NOT NULL DEFAULT 'monthly',  -- monthly|yearly|lifetime
    features     TEXT[]       NOT NULL DEFAULT '{}',
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 30. PRODUCT_PRICING_TIERS
-- ============================================================

CREATE TABLE product_pricing_tiers (
    id         BIGSERIAL     PRIMARY KEY,
    product_id BIGINT        NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    plan_type  VARCHAR(100)  NOT NULL REFERENCES plan_configs (plan_type) ON DELETE CASCADE,
    price_usd  NUMERIC(10,2) NOT NULL CHECK (price_usd >= 0),
    CONSTRAINT uq_product_plan_tier UNIQUE (product_id, plan_type)
);

CREATE INDEX idx_pricing_tiers_product ON product_pricing_tiers (product_id);

-- ============================================================
-- 31. COUPONS
-- ============================================================

CREATE TABLE coupons (
    id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    code           VARCHAR(100)  NOT NULL UNIQUE,
    discount_type  VARCHAR(50)   NOT NULL,      -- percentage|fixed_amount
    discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value > 0),
    min_order_usd  NUMERIC(10,2) CHECK (min_order_usd >= 0),
    max_usage      INT           CHECK (max_usage > 0),
    used_count     INT           NOT NULL DEFAULT 0,
    expires_at     TIMESTAMPTZ,
    is_active      BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_used_count CHECK (used_count >= 0)
);

CREATE INDEX idx_coupons_code      ON coupons (UPPER(code));  -- case-insensitive lookup
CREATE INDEX idx_coupons_active    ON coupons (is_active, expires_at) WHERE is_active = TRUE;

-- Thêm coupon vào orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_id    UUID REFERENCES coupons (id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_usd NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (discount_usd >= 0);

-- ============================================================
-- 32. CONTESTS
-- ============================================================

CREATE TABLE contests (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    title         VARCHAR(500) NOT NULL,
    description   TEXT         NOT NULL,
    rules         TEXT         NOT NULL,
    prize         TEXT         NOT NULL,
    start_at      TIMESTAMPTZ  NOT NULL,
    end_at        TIMESTAMPTZ  NOT NULL,
    status        VARCHAR(50)  NOT NULL DEFAULT 'draft',  -- draft|active|voting|ended
    thumbnail_url TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_contest_dates CHECK (end_at > start_at)
);

CREATE INDEX idx_contests_status   ON contests (status);
CREATE INDEX idx_contests_dates    ON contests (start_at, end_at);

-- ============================================================
-- 33. CONTEST_ENTRIES
-- ============================================================

CREATE TABLE contest_entries (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    contest_id  UUID         NOT NULL REFERENCES contests (id) ON DELETE CASCADE,
    user_id     UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    design_id   UUID         NOT NULL REFERENCES designs (id) ON DELETE RESTRICT,
    description TEXT,
    votes       INT          NOT NULL DEFAULT 0 CHECK (votes >= 0),
    is_winner   BOOLEAN      NOT NULL DEFAULT FALSE,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_contest_user UNIQUE (contest_id, user_id)  -- 1 entry per user per contest
);

CREATE INDEX idx_contest_entries_contest ON contest_entries (contest_id, votes DESC);
CREATE INDEX idx_contest_entries_user    ON contest_entries (user_id);

-- Bảng votes để track ai đã vote (tránh vote nhiều lần)
CREATE TABLE contest_votes (
    entry_id   UUID NOT NULL REFERENCES contest_entries (id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    voted_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (entry_id, user_id)
);

-- ============================================================
-- 34. AUDIT_LOGS
-- ============================================================

CREATE TABLE audit_logs (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id      UUID         NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    action        VARCHAR(100) NOT NULL,        -- "ORDER_CANCELLED", "DESIGN_APPROVED", ...
    resource_type VARCHAR(100) NOT NULL,        -- "Order", "Design", "WalletAccount"
    resource_id   VARCHAR(255) NOT NULL,
    before_state  JSONB,
    after_state   JSONB,
    ip_address    INET,
    user_agent    TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor        ON audit_logs (actor_id, created_at DESC);
CREATE INDEX idx_audit_logs_resource     ON audit_logs (resource_type, resource_id);
CREATE INDEX idx_audit_logs_action       ON audit_logs (action);
CREATE INDEX idx_audit_logs_created_at   ON audit_logs (created_at DESC);

-- ============================================================
-- 35. EXCHANGE_RATES
-- ============================================================

CREATE TABLE exchange_rates (
    from_currency CHAR(3)      NOT NULL,        -- ISO 4217
    to_currency   CHAR(3)      NOT NULL,
    rate          NUMERIC(18,8) NOT NULL CHECK (rate > 0),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (from_currency, to_currency)
);

-- ============================================================
-- SUMMARY: Tổng số bảng = 35 (21 gốc + 14 bổ sung)
-- Phase 1: +3 (notifications, disputes, product_related)
-- Phase 2: +4 (customers, saved_addresses, export_jobs, api_keys)
-- Phase 3: +7 (plan_configs, product_pricing_tiers, coupons, contests,
--              contest_entries, contest_votes, audit_logs, exchange_rates)
-- ============================================================
