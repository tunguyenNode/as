# Tài liệu Hệ thống Lenful — Tổng hợp Toàn diện

> Tổng hợp từ 5 tài liệu phân tích kỹ thuật | Cập nhật: 2026-04-27

---

## MỤC LỤC

1. [Tổng quan Hệ thống](#1-tổng-quan-hệ-thống)
2. [Kiến trúc Kỹ thuật](#2-kiến-trúc-kỹ-thuật)
3. [Sitemap & Navigation](#3-sitemap--navigation)
4. [Modules & Business Logic](#4-modules--business-logic)
5. [Luồng Hoạt động Chi tiết](#5-luồng-hoạt-động-chi-tiết)
6. [Database Schema](#6-database-schema)
7. [API Endpoints](#7-api-endpoints)
8. [Phân quyền RBAC](#8-phân-quyền-rbac)
9. [State Machine Đơn hàng](#9-state-machine-đơn-hàng)
10. [Third-party Services](#10-third-party-services)
11. [Kế hoạch Code (Phase Rollout)](#11-kế-hoạch-code-phase-rollout)
12. [Ước tính Effort](#12-ước-tính-effort)

---

## 1. Tổng quan Hệ thống

Lenful là nền tảng **Print-on-Demand (POD)** B2B, cho phép Seller (người bán hàng online) tạo sản phẩm in ấn theo yêu cầu và tự động fulfill đơn hàng từ các store thương mại điện tử (Shopify, Amazon, TikTok Shop).

### Hai domain chính

| Domain | Mục đích | Công nghệ |
|--------|---------|-----------|
| `lenful.com` | Marketing site — catalog sản phẩm công khai, blog, chính sách | Custom CMS (Lencam) trên IIS/Windows |
| `seller.lenful.com` | Seller Dashboard SPA — quản lý đơn hàng, thiết kế, ví tiền | Nuxt.js (Vue 3) — "V6 Nitro Engine" |

### Mô hình kinh doanh

```
Seller (người bán) → Tạo Design → Kết nối Store (Shopify/Amazon)
    → Đơn hàng tự động sync về Lenful
    → Lenful in ấn + đóng gói + vận chuyển
    → Seller trả phí qua Ví điện tử (Prepaid Wallet)
    → Khách hàng cuối nhận hàng
```

---

## 2. Kiến trúc Kỹ thuật

### 2.1 Tech Stack hiện tại (Lenful)

| Layer | Technology | Ghi chú |
|-------|-----------|---------|
| Marketing Frontend | Custom CMS "Lencam" | Chạy trên IIS Windows Server |
| Seller Dashboard | Nuxt.js (Vue 3) + Vite | Bootstrap 5.2.2 + FontAwesome Pro 6.1.1 |
| Backend API | Microservices (Lencam) | Phân tách theo domain |
| CDN / Security | Cloudflare | DDoS, Bot protection, Web Analytics |
| File Storage | AWS S3 (`lenful-seller`, `ap-southeast-1`) | Upload trực tiếp qua Cognito Identity Pool |
| Payment | Stripe + PayPal + ACB VietQR | |
| Auth | JWT lưu trong localStorage | `lenful_seller._access_token` |

### 2.2 API Gateway — Microservices

| Service | Base URL | Chức năng |
|---------|---------|-----------|
| Core v1 | `https://s-lencam.lenful.com/api/` | Products, Categories, Summary |
| Core v3 | `https://s-lencam-v3.lenful.com/api/` | Order Creation, Import |
| Core v4 | `https://s-lencam-v4.lenful.com/api/` | Order Preview, Update, Payment, Cancel |
| Design | `https://s-design.lenful.com/api/` | Design SKU, Mockup, Image Processing |
| Wallet | `https://s-wallet.lenful.com/api/` | Ví điện tử, Top-up, Lịch sử giao dịch |
| Paygate | `https://s-paygate.lenful.com/api/paygate` | Cổng thanh toán nội bộ |

### 2.3 Tech Stack đề xuất cho bản Clone

| Layer | Đề xuất | Lý do |
|-------|---------|-------|
| Marketing Frontend | Angular 19 + @angular/ssr | SSR tốt cho SEO, Angular Universal |
| Seller Dashboard | Angular 19 SPA | Unified Angular workspace, signals, standalone |
| Backend API | NestJS 10 + Apollo Server (GraphQL, code-first) | Modular, DI, decorator-based, production-ready |
| ORM | TypeORM 0.3 | Decorator entities, migrations, NestJS native |
| Database | PostgreSQL 16 + Redis 7 | PostgreSQL cho data, Redis cho cache/queue |
| File Storage | AWS S3 + Pre-signed URL | Bảo mật hơn Cognito Pool public |
| Payment | Stripe SDK + PayPal SDK | |
| Email | AWS SES | |
| Queue | BullMQ + @nestjs/bullmq | Background jobs |
| CDN | Cloudflare | Giữ nguyên |
| Monitoring | Sentry + Grafana | |

### 2.4 Local Storage Keys (Seller Dashboard)

| Key | Nội dung |
|-----|---------|
| `lenful_seller._access_token` | JWT Token xác thực API |
| `lenful_seller._user` | Profile user đang đăng nhập (JSON) |
| `lenful_seller._expires` | Thời gian hết hạn token |
| `lenful_seller._token_type` | Phân loại quyền (`root` = Seller, khác = Staff) |
| `_order` | Trạng thái giỏ hàng hiện tại (line_items, shipping_address) |

---

## 3. Sitemap & Navigation

### 3.1 lenful.com (Marketing Site)

| URL | Tiêu đề | Loại |
|-----|---------|------|
| `/` | Homepage | Public |
| `/page/how-it-work` | How It Work | Public |
| `/collections/all` | All Products (1413 sản phẩm, 48 trang) | Public |
| `/collections/all?tag=HOT` | Hot Products | Public |
| `/collections/embroidery` | Embroidery Collection | Public |
| `/page/search-sku` | Search SKU | Public |
| `/pages` | Blog / Articles & News (10 trang) | Public |
| `/contact-us` | Contact Us | Public |
| `/page/help-center` | Help Center | Public |
| `/page/faqs` | FAQs | Public |
| `/page/getting-started` | Getting Started | Public |
| `/page/shipping-policy` | Shipping Policy | Public |
| `/page/payment-policy` | Payment Policy | Public |
| `/page/return-refund-policy` | Return & Refund Policy | Public |
| `/page/terms-conditions` | Terms & Conditions | Public |
| `/page/privacy-policy` | Privacy Policy | Public |
| `/page/connect-store` | Connect Store | Public |
| `/page/fullfillment` | Fulfillment | Public |
| `/page/2d-3d-design` | 2D & 3D Design | Public |
| `/products/{slug}` | Product Detail | Public |
| `/cart` | Cart | Public |
| `/checkouts` | Checkout | Public |

> **Lưu ý:** `/login` và `/register` trên `lenful.com` trả về 404. Authentication chuyển sang `seller.lenful.com`.

### 3.2 seller.lenful.com (SPA Dashboard)

| URL | Chức năng | Auth |
|-----|----------|------|
| `/login` | Đăng nhập | No |
| `/register` | Đăng ký | No |
| `/` | Dashboard chính | Yes |
| `/orders/list` | Quản lý đơn hàng | Yes |
| `/orders/import` | Import đơn từ CSV/Amazon | Yes |
| `/tracking` | Theo dõi vận đơn | Yes |
| `/customers` | Quản lý khách hàng | Yes |
| `/designs/design-sku` | Quản lý thiết kế | Yes |
| `/designs/gallery` | Thư viện tham khảo | Yes |
| `/finance/wallet` | Ví tiền | Yes |
| `/finance/revenue` | Phân tích doanh thu | Yes |
| `/products` | Quản lý Catalog | Yes |
| `/export` | Trung tâm xuất file | Yes |
| `/stores/*` | Store Integrations | Yes |
| `/contest` | Contest page | Yes |
| `/lenful-black` | Lenful Black (premium) | Yes |

### 3.3 Header Navigation (lenful.com)

```
Logo
├── How It Work
├── All Products → /collections/all?tag=HOT
├── SKU → /page/search-sku
├── Blogs → /pages
├── Contact Us
├── Help Center
└── [Sign In] → seller.lenful.com/login
    └── Cart icon → /cart
```

---

## 4. Modules & Business Logic

### MODULE 1: CATALOG MANAGEMENT

**Epic 1.1: Product Catalog**
- US-101: Xem danh sách 1413+ sản phẩm (paginated 30/page)
- US-102: Filter theo Collection, Fulfillment Location, Tags
- US-103: Xem chi tiết sản phẩm (ảnh, mô tả, giá, vật liệu, thời gian sản xuất)
- US-104: "People Also View" — gợi ý sản phẩm liên quan
- US-105: Tìm kiếm sản phẩm theo SKU code

**Epic 1.2: Collection Management**
- US-111: Quản lý collection (HOT, Embroidery, ...)
- US-112: Tag sản phẩm (Tiktok, HOT, VN, US, ...)

---

### MODULE 2: AUTHENTICATION & ACCOUNT

**Epic 2.1: Đăng ký / Đăng nhập**
- US-201: Đăng ký tài khoản seller (email + password + store info)
- US-202: Đăng nhập vào seller dashboard
- US-203: Quên mật khẩu / Reset password
- US-204: OAuth login (Google/Facebook — dự đoán)

**Epic 2.2: Quản lý Profile**
- US-211: Cập nhật thông tin cá nhân
- US-212: Đổi mật khẩu
- US-213: Quản lý API keys / Store connections

**RBAC — 2 cấp độ:**
- `Root (Seller)`: Chủ tài khoản, toàn quyền
- `Staff`: Nhân viên được mời, có danh sách permissions: `read_orders`, `read_fulfillments`, `read_customer`, `read_designs`, `read_wallet`

---

### MODULE 3: STORE INTEGRATION

- US-301: Kết nối Shopify (OAuth 2.0 hoặc API Key)
- US-302: Kết nối Amazon
- US-303: Kết nối TikTok Shop
- US-304: Đồng bộ đơn hàng tự động qua Webhook
- US-311: Chrome Extension — push sản phẩm lên store

**Luồng Webhook:**
```
Đơn hàng mới trên Shopify
    → Webhook báo về Lenful
    → Lenful tạo đơn ở trạng thái Pending
    → Khi ship: Lenful cập nhật Tracking ngược lại Shopify
```

---

### MODULE 4: ORDER MANAGEMENT

- US-401: Xem danh sách đơn hàng (filter, search, paginate)
- US-402: Xem chi tiết đơn hàng (line items, status, tracking)
- US-403: Tạo đơn hàng thủ công
- US-404: Cancel đơn (chỉ trước khi vào "Processing")
- US-405: Cập nhật địa chỉ giao hàng (trước khi xử lý)
- US-406: Upload design file cho đơn hàng
- US-411: Xem tracking number
- US-412: Nhận email tracking notification
- US-413: Xem lịch sử trạng thái vận chuyển

**Import đơn hàng:** Upload CSV hoặc import từ Amazon/Shopify để tạo hàng loạt.

---

### MODULE 5: DESIGN TOOL

**Phân loại File:**
| Type | Mã | Mô tả |
|------|----|-------|
| Mockup | 0 | Ảnh mẫu hiển thị |
| Design | 1 | File thiết kế gốc |
| EMB | 2 | Embroidery/Thêu |
| Blueprint | 3 | Bản vẽ kỹ thuật |

**Kiểu thiết kế:** DTG (In phun), EMB (Thêu), 2D, 3D

**Upload Flow:**
1. Browser upload trực tiếp lên S3 qua Cognito Identity Pool
2. Lấy S3 URL → lưu vào DB qua Design API
3. Admin/Hệ thống duyệt thiết kế (1-3 ngày)

> **Lưu ý quan trọng:** Artwork phải dùng hệ màu **CMYK**. Nếu dùng RGB, Lenful in theo file cung cấp và không chịu trách nhiệm về màu sắc.

---

### MODULE 6: SHIPPING & FULFILLMENT

**Phương thức vận chuyển:**
1. Standard Shipping
2. Ground Shipping
3. Express Shipping
4. 3 Days Shipping
5. Special Shipping
6. Shipping By Platform / Priority
7. Shipping By Seller
8. US Island

**Carriers:**
- Standard: Yun Express, 4PX, Yanwen, Shunfeng
- Express: DHL (1-7 ngày), FedEx (3-9 ngày), TNT, Aramex
- APO/PO Box: USPS

---

### MODULE 7: PAYMENT & WALLET

**Wallet (Ví trả trước):**
- `balance`: Tổng tiền
- `balance_available`: Tiền khả dụng
- `balance_hold`: Tiền đang tạm giữ
- `limit_debit`: Hạn mức tín dụng/nợ

**Nạp tiền (Top-up):**
1. Gọi API sinh mã VietQR (tích hợp ngân hàng ACB)
2. Seller quét mã, chuyển khoản với memo là mã định danh
3. Bank Webhook → Backend tự động cộng tiền vào ví

**Payment Gateways:** Stripe, PayPal, Banking transfer

---

### MODULE 8: CONTENT & BLOG

- Blog/News với tags: Notification, Instruction, News, Policy, Integration, Tips
- Help Center: Getting Started, Chrome Extension, Seller Guide
- FAQs
- Newsletter Signup

---

### MODULE 9: SUPPORT & COMMUNICATION

- Form liên hệ → email support@lenful.com
- Notification: lịch nghỉ lễ, delay đơn hàng, giá ưu đãi

---

### MODULE 10: ADMIN / LENFUL BLACK

- Lenful Black: Premium tier (chi tiết không public)
- Contest Module
- Admin: xem tất cả đơn hàng, cập nhật trạng thái, duyệt thiết kế
