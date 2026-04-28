# Lenful System Documentation

> Tài liệu kỹ thuật tổng hợp hệ thống Print-on-Demand Lenful
> Tổng hợp từ 5 tài liệu phân tích | 2026-04-27

---

## Cấu trúc tài liệu

### Tài liệu hệ thống

| File | Nội dung |
|------|---------|
| [system-overview.md](./system-overview.md) | Tổng quan hệ thống, kiến trúc kỹ thuật, sitemap, modules & business logic |
| [workflows-and-statemachine.md](./workflows-and-statemachine.md) | Luồng hoạt động chi tiết, state machine đơn hàng, edge cases |
| [coding-plan.md](./coding-plan.md) | RBAC, third-party services, kế hoạch code theo phase, effort estimation |

### Requirements

| Folder | Nội dung |
|--------|---------|
| [frontend/](./frontend/README.md) | Tech stack, pages, components, state management, phase plan |
| [backend/](./backend/README.md) | Tech stack, architecture, auth, GraphQL server, DB, jobs, integrations, security |
| [design/](./design/README.md) | Design system, marketing UX, dashboard UX, component specs, responsive |

### Database

| File | Nội dung |
|------|---------|
| [schema.sql](./schema.sql) | PostgreSQL schema đầy đủ — **35 bảng** (21 gốc + 14 bổ sung theo phase) |

### GraphQL API

| File | Nội dung |
|------|---------|
| [graphql-schema.graphql](./graphql-schema.graphql) | SDL schema đầy đủ — dev dùng trực tiếp |
| [api-document.md](./api-document.md) | BA document — kiến trúc, conventions, error handling, pagination |
| [api-phase1.md](./api-phase1.md) | **Phase 1 MVP** — 9 domains, 37Q / 61M / 6S |
| [api-phase2.md](./api-phase2.md) | **Phase 2 Advanced** — 8 domains mới, 13Q / 13M / 1S |
| [api-phase3.md](./api-phase3.md) | **Phase 3 Premium** — 8 domains mới, 12Q / 16M / 0S |
| [api-extensibility.md](./api-extensibility.md) | Review gaps + 7 phương án mở rộng tương lai |

---

## Tóm tắt nhanh

### Hệ thống là gì?
Lenful = nền tảng **Print-on-Demand B2B** — Seller kết nối store (Shopify/Amazon/TikTok), upload thiết kế, Lenful in + ship tự động.

### Hai domain
- `lenful.com` — Marketing site, catalog công khai (Custom CMS / IIS Windows)
- `seller.lenful.com` — Seller Dashboard SPA (Nuxt.js Vue 3, "V6 Nitro Engine")

### Tech stack đề xuất cho bản clone
```
Frontend Marketing : Angular 19 (SSR via @angular/ssr)
Seller Dashboard   : Angular 19 (SPA)
Backend API        : NestJS 10 + Apollo Server (GraphQL, code-first)
ORM                : TypeORM 0.3
Database           : PostgreSQL 16 + Redis 7
File Storage       : AWS S3 + Pre-signed URL
Payment            : Stripe + PayPal + VietQR (Casso.vn)
Email              : AWS SES
Queue              : BullMQ + @nestjs/bullmq
CDN                : Cloudflare
```

### Kế hoạch 3 phase
| Phase | Thời gian | Mục tiêu |
|-------|----------|---------|
| Phase 1 — MVP | 8-12 tuần | Auth, Catalog, Orders, Design Upload, Wallet, Shopify |
| Phase 2 — Advanced | 6-8 tuần | Amazon/TikTok, 2D Design, Express Shipping, Blog CMS |
| Phase 3 — Scale | 4-6 tuần | 3D Design, Analytics, Premium tier, Optimization |

**Tổng effort:** ~265 man-days ≈ 2 Senior + 2 Junior trong 6-7 tháng

### Modules chính (10 modules)
1. Catalog Management
2. Authentication & Account (RBAC: root/staff/admin)
3. Store Integration (Shopify, Amazon, TikTok, WooCommerce)
4. Order Management (state machine 8 trạng thái)
5. Design Tool (DTG, EMB, 2D, 3D)
6. Shipping & Fulfillment (8 phương thức)
7. Payment & Wallet (Prepaid Wallet + VietQR ACB)
8. Content & Blog (CMS)
9. Support & Communication
10. Admin / Lenful Black (Premium)

### Điểm quan trọng nhất
- Artwork phải **CMYK** — cần convert RGB→CMYK tại backend
- Upload S3 dùng **Pre-signed URL** (không dùng Cognito Pool public)
- JWT lưu **httpOnly cookie** (không localStorage)
- Shopify Webhook verify **HMAC-SHA256**
- VietQR top-up cần xử lý **idempotency** để tránh cộng tiền 2 lần
