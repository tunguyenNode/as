# Seller Dashboard Requirements — seller.lenful.com

> Angular 19 SPA | Auth-gated | 2026-04-27

---

## Route Structure

```
/                       → redirect to /dashboard
/login                  → LoginPage (public)
/dashboard              → DashboardHome (overview stats)
/orders                 → OrderList
/orders/:id             → OrderDetail
/designs                → DesignList
/designs/new            → DesignUpload
/designs/:id            → DesignDetail
/designs/:id/edit       → DesignEditor
/products               → ProductCatalog (browse Lenful catalog)
/products/:id           → ProductDetail
/stores                 → StoreList
/stores/connect         → StoreConnect (Shopify OAuth)
/stores/:id             → StoreDetail
/wallet                 → WalletPage
/wallet/topup           → TopUpPage
/notifications          → NotificationList
/settings               → SettingsLayout
/settings/profile       → ProfileSettings
/settings/security      → SecuritySettings
/settings/billing       → BillingSettings (Phase 3)
/settings/api-keys      → ApiKeySettings (Phase 2)
/analytics              → AnalyticsPage (Phase 2)
/customers              → CustomerList (Phase 2)
/customers/:id          → CustomerDetail (Phase 2)
/disputes               → DisputeList
/disputes/:id           → DisputeDetail
```

### Admin-only routes (role: admin / root)
```
/admin                  → AdminDashboard
/admin/sellers          → SellerList
/admin/sellers/:id      → SellerDetail
/admin/orders           → AllOrders
/admin/products         → ProductManagement
/admin/blog             → BlogCMS
/admin/blog/new         → BlogEditor
/admin/blog/:id/edit    → BlogEditor
/admin/disputes         → AllDisputes
/admin/audit-log        → AuditLog (Phase 3)
/admin/contests         → ContestManagement (Phase 3)
```

---

## Auth & Route Guards

```ts
// core/auth/auth.guard.ts
export const authGuard: CanActivateFn = (route, state) => {
  const authStore = inject(AuthStore)
  const router = inject(Router)

  if (!authStore.isLoggedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
  }
  return true
}

export const adminGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore)
  const router = inject(Router)

  if (!authStore.isAdmin()) {
    return router.createUrlTree(['/dashboard'])
  }
  return true
}
```

```ts
// app.routes.ts
export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login.component') },
  {
    path: '',
    component: DashboardLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.component') },
      { path: 'orders', loadChildren: () => import('./features/orders/orders.routes') },
      { path: 'designs', loadChildren: () => import('./features/designs/designs.routes') },
      { path: 'wallet', loadChildren: () => import('./features/wallet/wallet.routes') },
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadChildren: () => import('./features/admin/admin.routes'),
      },
    ],
  },
]
```

---

## Page Specs

### DashboardHome `/dashboard`

**Widgets (grid layout):**
- Revenue this month (vs last month %)
- Orders today / this week / this month
- Pending designs awaiting approval
- Wallet balance + low balance warning
- Recent orders table (last 10)
- Store connection status badges
- Quick actions: Upload Design, View Orders, Top Up Wallet

**GraphQL:**
```graphql
query DashboardStats {
  me { walletAccount { balance } }
  orders(filter: { status: PENDING }, first: 5) { ... }
  designs(filter: { status: PENDING_REVIEW }, first: 5) { ... }
}
```

### OrderList `/orders`

**Features:**
- Filter: status, store, date range, search by order number
- Sort: newest, oldest, amount
- Pagination (20 per page)
- Bulk actions: export CSV
- Status badges with color coding
- Click row → OrderDetail

**Columns:** Order #, Store, Items, Status, Total, Created At, Actions

### OrderDetail `/orders/:id`

**Sections:**
1. Order header: number, status badge, created date
2. Line items: product image, name, variant, quantity, price, design thumbnail
3. Shipping info: recipient name, address, tracking number (when available)
4. Payment info: subtotal, shipping fee, total, wallet deduction
5. Timeline: status history with timestamps
6. Actions: Cancel (if pending), Open Dispute

**Realtime:** Subscribe to `orderStatusChanged` — update status badge live.

### DesignUpload `/designs/new`

**Steps (wizard):**
1. Select product from catalog
2. Select variant (size/color)
3. Upload artwork file (PNG/PDF, CMYK, min 300 DPI)
4. Position artwork on mockup (drag + scale)
5. Add design name + notes
6. Submit for review

**Upload flow:**
```ts
// 1. Request pre-signed URL
const { url, key } = await this.designService.requestUploadUrl({ filename, contentType })
// 2. PUT directly to S3 via HttpClient
await this.http.put(url, file, { headers: { 'Content-Type': contentType } }).toPromise()
// 3. Confirm upload
await this.designService.confirmUpload({ key, productId, variantId })
```

**Validation:**
- File types: PNG, PDF, TIFF
- Max size: 50MB
- Min resolution: 300 DPI
- Color mode: CMYK preferred (warn if RGB)

### WalletPage `/wallet`

**Sections:**
1. Balance card (large, prominent)
2. Top Up button → dialog with VietQR QR code
3. Transaction history table: date, type, amount, balance after, reference
4. Filter: date range, type (topup/deduction/refund)

**Top Up Dialog:**
- Show ACB bank QR code with transfer content (unique code)
- Polling every 5s via `interval(5000)` + `switchMap` for payment confirmation
- On confirm: update balance signal, show snackbar

### StoreConnect `/stores/connect`

**Supported platforms:**
- Shopify: OAuth flow → redirect to Shopify install URL
- WooCommerce: manual API key entry
- Amazon (Phase 2): SP-API OAuth
- TikTok Shop (Phase 2): TikTok OAuth

---

## State Management (NgRx Signal Store)

```ts
// core/store/auth.store.ts — see state-management.md
// core/store/notifications.store.ts — see state-management.md
// features/designs/store/upload.store.ts — wizard state
```

---

## Realtime (GraphQL Subscriptions)

```ts
// features/orders/components/order-detail/order-detail.component.ts
this.apollo.subscribe({
  query: ORDER_STATUS_CHANGED_SUBSCRIPTION,
  variables: { orderId: this.orderId() },
}).subscribe(({ data }) => {
  if (data?.orderStatusChanged) {
    this.order.update(o => o ? { ...o, status: data.orderStatusChanged.status } : o)
    this.snackBar.open(`Order status: ${data.orderStatusChanged.status}`, 'OK', { duration: 3000 })
  }
})
```

Subscriptions used:
- `orderStatusChanged(orderId)` — OrderDetail page
- `notificationReceived` — global, bell icon badge
- `walletBalanceUpdated` — WalletPage top-up polling fallback
