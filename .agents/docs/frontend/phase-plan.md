# Frontend Phase Plan

> Angular 19 | 2026-04-27

---

## Phase 1 — MVP (8-12 tuần)

### Marketing Site (Angular SSR)
- [ ] Project setup: Angular 19, TypeScript, Tailwind, Apollo Angular, SSR
- [ ] Design system: tokens, base components (Button, Input, Badge, Modal)
- [ ] Layout: Header, Footer, responsive nav
- [ ] HomePage: Hero, How It Works, Product Showcase, Pricing Teaser
- [ ] CatalogPage: product grid, filter sidebar, pagination
- [ ] ProductDetailPage: gallery, variants, specs
- [ ] LoginPage + RegisterPage: Reactive Forms, validation, auth flow
- [ ] ForgotPassword + ResetPassword flow
- [ ] SEO: Angular Meta service, sitemap, robots.txt, JSON-LD

### Seller Dashboard (Angular SPA)
- [ ] Project setup: Angular 19, TypeScript, Tailwind, Apollo Angular, NgRx Signal Store
- [ ] Auth: login page, functional route guards, session management
- [ ] Layout: MatSidenav, header, notification bell
- [ ] DashboardHome: stats widgets, recent orders
- [ ] OrderList + OrderDetail: CdkTable, filters, status timeline
- [ ] DesignUpload wizard: MatStepper, file upload, S3 pre-signed URL
- [ ] DesignList + DesignDetail: status tracking
- [ ] WalletPage: balance, transaction history, VietQR top-up MatDialog
- [ ] StoreConnect: Shopify OAuth flow
- [ ] NotificationList: read/unread, mark all read
- [ ] Settings: profile, password change

---

## Phase 2 — Advanced (6-8 tuần)

### Marketing Site
- [ ] BlogList + BlogPost pages (CMS-driven)
- [ ] Google OAuth login button
- [ ] PricingPage: detailed plan comparison table

### Seller Dashboard
- [ ] AnalyticsPage: revenue charts (ng2-charts), order trends, top products
- [ ] CustomerList + CustomerDetail
- [ ] AddressBook management
- [ ] Amazon / TikTok store connect flows
- [ ] ExportJobs: CSV/Excel download with progress
- [ ] ApiKeySettings: generate, revoke, copy keys
- [ ] MockupPreview: 2D design preview tool
- [ ] OrderTracking: carrier tracking embed

---

## Phase 3 — Premium (4-6 tuần)

### Seller Dashboard
- [ ] BillingSettings: plan upgrade, subscription management
- [ ] PricingTiers: custom pricing per product
- [ ] CouponManagement: create, edit, deactivate coupons
- [ ] ContestPage: browse contests, submit entries, vote
- [ ] 3D Design Preview: Three.js mockup viewer (loaded via `@defer`)
- [ ] AuditLog (admin): filterable activity log
- [ ] MultiCurrency: currency selector, exchange rate display
- [ ] BroadcastNotifications (admin): send to all sellers

---

## Effort Estimate

| Phase | Marketing Site | Seller Dashboard | Total |
|-------|---------------|-----------------|-------|
| Phase 1 | 3 weeks | 6 weeks | 9 weeks |
| Phase 2 | 1 week | 4 weeks | 5 weeks |
| Phase 3 | — | 4 weeks | 4 weeks |
| **Total** | **4 weeks** | **14 weeks** | **18 weeks** |

1 Frontend dev (senior) can complete Phase 1 in ~9 weeks solo.
With 2 devs (1 per app), Phase 1 completes in ~6 weeks.
