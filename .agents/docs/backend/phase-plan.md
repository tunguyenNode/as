# Backend Phase Plan

> NestJS + TypeORM | 2026-04-27

---

## Phase 1 — MVP (8-12 tuần)

### Infrastructure
- [ ] Project setup: NestJS, TypeScript, @nestjs/graphql (Apollo, code-first), TypeORM
- [ ] Docker Compose: PostgreSQL + Redis
- [ ] CI/CD: GitHub Actions (lint, test, build, deploy)
- [ ] Environment config (ConfigModule), logging, health check endpoint
- [ ] TypeORM migrations pipeline

### Auth Module
- [ ] Register (email + password, OTP verification)
- [ ] Login / Logout (JWT httpOnly cookie, passport-jwt)
- [ ] Forgot password / Reset password
- [ ] `me` query, `updateProfile` mutation
- [ ] ThrottlerGuard on auth endpoints

### Catalog Module
- [ ] Products CRUD (admin)
- [ ] Product variants, images, collections
- [ ] Public catalog queries (paginated, filtered)
- [ ] Product slug generation

### Design Module
- [ ] S3 pre-signed URL generation
- [ ] Design upload confirmation
- [ ] Design version history
- [ ] Design approval workflow (staff review)
- [ ] CMYK conversion + thumbnail generation (BullMQ processor)

### Order Module
- [ ] Create order from design
- [ ] Order state machine (8 states)
- [ ] Order line items with snapshot
- [ ] Cancel order
- [ ] Order status subscription (WebSocket via graphql-ws)

### Wallet Module
- [ ] Wallet account creation on register
- [ ] VietQR top-up (Casso webhook + idempotency)
- [ ] Wallet deduction on order
- [ ] Transaction history

### Store Module
- [ ] Shopify OAuth connect
- [ ] Shopify webhook registration
- [ ] Store list / disconnect

### Notifications Module
- [ ] Create notification (internal)
- [ ] List notifications (paginated)
- [ ] Mark read / mark all read
- [ ] Notification subscription (WebSocket)
- [ ] Email notifications (BullMQ email processor)

### Disputes Module
- [ ] Open dispute on order
- [ ] Staff resolve dispute
- [ ] Dispute status tracking

### Content Module
- [ ] Blog post CRUD (admin)
- [ ] Public blog queries
- [ ] Contact form submission
- [ ] Newsletter subscribe

---

## Phase 2 — Advanced (6-8 tuần)

- [ ] Customer management (import from Shopify)
- [ ] Address book (saved addresses)
- [ ] Export jobs (CSV/Excel, async with BullMQ)
- [ ] Analytics queries (revenue, orders, top products)
- [ ] Amazon SP-API integration
- [ ] TikTok Shop integration
- [ ] Mockup preview generation (2D)
- [ ] Carrier tracking integration
- [ ] API key management (generate, revoke, authenticate)
- [ ] Google OAuth login (passport-google-oauth20)

---

## Phase 3 — Premium (4-6 tuần)

- [ ] Subscription plan management (Lenful Black)
- [ ] Product pricing tiers (per-seller custom pricing)
- [ ] Coupon system (create, validate, apply to orders)
- [ ] Contest system (create, enter, vote)
- [ ] Audit log (AuditInterceptor, all admin actions)
- [ ] Multi-currency support (exchange rates, display)
- [ ] 3D mockup generation
- [ ] Broadcast notifications (admin → all sellers)

---

## Effort Estimate

| Phase | Backend Effort |
|-------|---------------|
| Phase 1 | 10-14 weeks (1 senior dev) |
| Phase 2 | 6-8 weeks |
| Phase 3 | 4-6 weeks |
| **Total** | **~130 man-days** |
