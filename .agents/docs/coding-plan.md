# Kế hoạch Code — Phase Rollout & Effort Estimation

---

## 8. Phân quyền RBAC

| Resource | Guest (Public) | Seller (Root) | Staff | Admin |
|----------|---------------|--------------|-------|-------|
| Xem catalog sản phẩm | ✅ | ✅ | ✅ | ✅ |
| Xem giá sản phẩm | ✅ | ✅ | ✅ | ✅ |
| Search SKU | ✅ | ✅ | ✅ | ✅ |
| Xem blog/help | ✅ | ✅ | ✅ | ✅ |
| Đăng ký tài khoản | ✅ | — | — | — |
| Dashboard seller | ❌ | ✅ | ✅ (limited) | ✅ |
| Tạo/xem đơn hàng | ❌ | ✅ Own | ✅ (nếu có quyền) | ✅ All |
| Upload design | ❌ | ✅ | ✅ (nếu có quyền) | ✅ |
| Kết nối store | ❌ | ✅ | ❌ | ✅ |
| Wallet | ❌ | ✅ Own | ✅ (read only) | ✅ All |
| Cancel đơn hàng | ❌ | ✅ (PENDING only) | ❌ | ✅ Anytime |
| Xem tracking | ❌ | ✅ Own | ✅ (nếu có quyền) | ✅ All |
| Duyệt thiết kế | ❌ | ❌ | ❌ | ✅ |
| Quản lý blog/CMS | ❌ | ❌ | ❌ | ✅ |
| Lenful Black | ❌ | ⚠️ Premium | ❌ | ✅ |

**Staff Permissions list:**
- `read_orders` — xem đơn hàng
- `read_fulfillments` — xem trạng thái fulfillment
- `read_customer` — xem thông tin khách hàng
- `read_designs` — xem thiết kế
- `read_wallet` — xem số dư ví

---

## 9. Third-party Services

| Service | Mục đích | Tích hợp |
|---------|---------|---------|
| Cloudflare | CDN, DDoS, Bot protection, Analytics | DNS + Proxy |
| Stripe | Payment gateway | Stripe SDK |
| PayPal | Payment gateway | PayPal SDK |
| ACB Bank | VietQR top-up | REST API + Webhook |
| AWS S3 | File storage | SDK (Pre-signed URL) |
| AWS Cognito | Identity (bản gốc dùng, bản clone không nên) | — |
| Shopify | Store integration | Shopify API + Webhook |
| Amazon | Store integration | Amazon SP-API |
| TikTok Shop | Store integration | TikTok Shop API |
| Yun Express / 4PX / Yanwen / Shunfeng | Standard shipping | Carrier API |
| DHL / FedEx / TNT / Aramex | Express shipping | Carrier API |
| USPS | APO/PO Box delivery | USPS API |
| SendGrid / AWS SES | Email notifications | SMTP/API |
| Google Chrome | Extension platform | Chrome Extension API |

---

## 10. Performance & Caching Strategy

| Yếu tố | Chiến lược |
|--------|-----------|
| Product Catalog (1413 sản phẩm) | Redis cache TTL 30 phút |
| Product Detail | Redis cache TTL 1 giờ |
| Blog/Pages | Cloudflare Page Cache hoặc Nginx full-page cache |
| Static assets | CDN + long-term cache headers (1 năm) |
| Images | WebP format + lazy loading + responsive sizes |
| Search SKU | B-tree index trên cột `sku` |
| Order listing | Index `status`, `user_id`, `created_at` |
| SPA Code Splitting | Dynamic imports, route-level code splitting |

---

## 11. Kế hoạch Code (Phase Rollout)

### Phase 1 — MVP / Core Features (8-12 tuần)

**Mục tiêu:** Có thể nhận đơn và fulfill

#### Sprint 1-2: Project Setup & Auth (2 tuần)
- [ ] Khởi tạo monorepo: Angular workspace (marketing + dashboard) + NestJS API
- [ ] Setup CI/CD pipeline (GitHub Actions)
- [ ] Setup PostgreSQL 16 + Redis 7 + TypeORM migrations
- [ ] Setup AWS S3 + Pre-signed URL service
- [ ] **Auth module:**
  - Register (email + password + store info)
  - Login → JWT (httpOnly cookie hoặc localStorage)
  - Forgot password / Reset password
  - RBAC middleware (root/staff/admin)
  - Route guards (frontend)

#### Sprint 3-4: Product Catalog (2 tuần)
- [ ] **Backend:**
  - CRUD Products, Variants, Images
  - CRUD Collections, Tags
  - GET /api/products (paginated, filtered)
  - GET /api/products/{slug}
  - GET /api/products/search-sku
- [ ] **Marketing Frontend:**
  - Product listing page (grid, filter sidebar, pagination)
  - Product detail page (gallery, tabs, People Also View)
  - Search SKU page
  - Homepage (landing page)

#### Sprint 5-6: Order Management (2 tuần)
- [ ] **Backend:**
  - POST /api/orders/preview (tính phí)
  - POST /api/orders (tạo đơn)
  - GET /api/orders (list + filter)
  - GET /api/orders/{id}
  - POST /api/orders/{id}/cancel
  - PUT /api/orders/{id} (update address)
- [ ] **Seller Dashboard:**
  - Cart service (localStorage + preview API)
  - Order list page (filter, search, paginate)
  - Order detail page
  - Create order form

#### Sprint 7-8: Design Upload & Wallet (2 tuần)
- [ ] **Design module:**
  - Pre-signed URL endpoint
  - Upload flow (browser → S3 → save URL)
  - Design SKU management
  - Design review status
- [ ] **Wallet module:**
  - GET balance
  - GET transactions
  - POST topup/qrcode (VietQR ACB)
  - ACB Webhook handler
  - POST order payment (trừ ví)

#### Sprint 9-10: Shipping & Email (2 tuần)
- [ ] Shipping rates API
- [ ] Tracking API
- [ ] Email notifications (order status changes)
- [ ] Background job queue (BullMQ)
- [ ] Admin basic panel (view orders, update status)

#### Sprint 11-12: Shopify Integration & QA (2 tuần)
- [ ] Shopify OAuth flow
- [ ] Shopify Webhook handler (new order)
- [ ] Sync tracking back to Shopify
- [ ] End-to-end testing
- [ ] Performance testing + Redis cache

---

### Phase 2 — Advanced Features (6-8 tuần)

#### Sprint 13-14: More Integrations (2 tuần)
- [ ] Amazon SP-API integration
- [ ] TikTok Shop integration
- [ ] WooCommerce integration
- [ ] CSV import orders

#### Sprint 15-16: Design Tools & Express Shipping (2 tuần)
- [ ] 2D Design mockup preview
- [ ] Express shipping (DHL/FedEx)
- [ ] PayPal payment gateway
- [ ] Stripe payment gateway

#### Sprint 17-18: Content & Tracking (2 tuần)
- [ ] Blog/Help Center CMS (Admin)
- [ ] Blog public pages
- [ ] Newsletter system
- [ ] Carrier tracking integration (DHL/FedEx API)
- [ ] Chrome Extension (basic)

---

### Phase 3 — Optimization & Scale (4-6 tuần)

#### Sprint 19-20: Premium & Analytics (2 tuần)
- [ ] 3D Design Preview
- [ ] Lenful Black (Premium tier)
- [ ] Advanced Analytics Dashboard
- [ ] Revenue reports

#### Sprint 21-22: Scale & Polish (2 tuần)
- [ ] Redis cache optimization
- [ ] Multi-language support (VI/EN)
- [ ] Contest Module
- [ ] Monitoring (Sentry + Grafana)
- [ ] Security audit

---

## 12. Ước tính Effort

| Module | Senior Dev | Junior Dev | Total |
|--------|-----------|-----------|-------|
| Setup Project / DevOps | 5 | 2 | 7 |
| Authentication & RBAC | 5 | 3 | 8 |
| Product Catalog + SKU Search | 8 | 5 | 13 |
| Order Management | 12 | 8 | 20 |
| Design Upload + Mockup | 10 | 6 | 16 |
| Shipping Integration | 8 | 4 | 12 |
| Payment (Stripe + Paypal) | 8 | 4 | 12 |
| Wallet System | 6 | 4 | 10 |
| Shopify Integration | 10 | 5 | 15 |
| Amazon Integration | 10 | 5 | 15 |
| Email Notifications + Queue | 6 | 3 | 9 |
| Blog / Help Center CMS | 6 | 5 | 11 |
| Chrome Extension | 8 | 5 | 13 |
| Admin Panel | 10 | 6 | 16 |
| Marketing Site | 8 | 8 | 16 |
| Testing + QA | 8 | 8 | 16 |
| **TOTAL Phase 1 MVP** | **~75** | **~55** | **~130** |
| **TOTAL Phase 2** | **~50** | **~35** | **~85** |
| **TOTAL Phase 3** | **~30** | **~20** | **~50** |
| **GRAND TOTAL** | **~155** | **~110** | **~265 man-days** |

> ~265 man-days ≈ **2 Senior + 2 Junior trong ~6-7 tháng**

---

## 13. Lưu ý Quan trọng khi Implement

### Bảo mật
- **KHÔNG** dùng Cognito Identity Pool public để upload S3 — dùng **Pre-signed URL** thay thế
- JWT lưu trong **httpOnly cookie** thay vì localStorage để tránh XSS
- Encrypt API keys của store integrations trong database
- Rate limiting tại API gateway (không chỉ dựa vào Cloudflare)

### Xử lý màu sắc
- Artwork phải là **CMYK** — cần xử lý convert RGB→CMYK tại backend trước khi gửi đi in
- Validate file format khi upload (PNG/JPG, kiểm tra color profile)

### State Management (Seller Dashboard)
- Nâng cấp từ localStorage lên **Pinia** (Vue 3) + persist state
- Hoặc lưu Cart vào Database để đồng bộ đa thiết bị

### Thanh toán VietQR
- Tích hợp `vietqr.io` hoặc `Casso.vn` để bắt biến động số dư ngân hàng thật
- Xử lý duplicate webhook (idempotency key)

### Shopify Webhook
- Verify webhook signature (HMAC-SHA256) trước khi xử lý
- Xử lý retry logic khi webhook thất bại

### Performance
- Index database đúng cách (xem phần Database Schema)
- Cache product catalog với Redis
- Dùng CDN cho static assets và images
- Implement lazy loading cho product images
