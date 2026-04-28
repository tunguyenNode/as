# API Design — Phase 3: Scale & Premium

> Mục tiêu: Premium features, optimization, extensibility
> Timeline: 4–6 tuần | Sprint 19–22

---

## Tổng quan Phase 3

Phase 3 bổ sung **8 domains/features** nâng cao, tập trung vào monetization, audit, và scale.

---

## DOMAIN 18 — Subscription Plans & Lenful Black

### DB Tables: `user_subscriptions` (đã có), `plan_configs` *(bảng mới)*

### Types

```graphql
type PlanConfig {
  planType: String!                      # 'free', 'lenful_black', 'pro', 'enterprise'
  displayName: String!
  description: String
  priceUsd: Decimal!                     # 0 = free
  billingCycle: BillingCycle!
  features: [String!]!                   # danh sách feature keys
  isActive: Boolean!
}

enum BillingCycle {
  MONTHLY
  YEARLY
  LIFETIME
}

type SubscribeResult {
  subscription: UserSubscription!
  paymentTransaction: PaymentTransaction
}
```

### Queries

```graphql
availablePlans: [PlanConfig!]!           # Public
mySubscription: UserSubscription @auth
subscriptionHistory(pagination: PaginationInput): UserSubscriptionConnection! @auth
```

### Mutations

```graphql
# Đăng ký plan (trừ ví hoặc Stripe)
subscribePlan(planType: String!, paymentMethod: PaymentMethod!): SubscribeResult! @auth

# Hủy subscription (hết hạn tự nhiên, không refund)
cancelSubscription: UserSubscription! @auth

# Admin: cấp subscription thủ công
grantSubscription(userId: UUID!, planType: String!, expiresAt: DateTime): UserSubscription! @auth @hasRole(role: ADMIN)

# Admin: CRUD plan configs
createPlanConfig(input: PlanConfigInput!): PlanConfig! @auth @hasRole(role: ADMIN)
updatePlanConfig(planType: String!, input: PlanConfigInput!): PlanConfig! @auth @hasRole(role: ADMIN)
```

### Input Types

```graphql
input PlanConfigInput {
  displayName: String!
  description: String
  priceUsd: Decimal!
  billingCycle: BillingCycle!
  features: [String!]!
  isActive: Boolean
}
```

### Business Rules
- `subscribePlan`: kiểm tra user chưa có active subscription cùng plan
- Lenful Black: giá ưu đãi trên sản phẩm (xem Domain 19)
- Khi subscription hết hạn: downgrade về free tự động (background job)

---

## DOMAIN 19 — Product Pricing Tiers

### DB Tables: `product_pricing_tiers` *(bảng mới)*

### Types

```graphql
type ProductPricingTier {
  id: ID!
  product: Product!
  planType: String!
  priceUsd: Decimal!
}

# Mở rộng Product type
extend type Product {
  effectivePriceUsd: Decimal!            # computed dựa trên subscription của viewer
  pricingTiers: [ProductPricingTier!]! @auth @hasRole(role: ADMIN)
}
```

### Queries

```graphql
# Đã có trong product queries — effectivePriceUsd tự động resolve
```

### Mutations

```graphql
setProductPricingTier(productId: ID!, planType: String!, priceUsd: Decimal!): ProductPricingTier! @auth @hasRole(role: ADMIN)
removeProductPricingTier(productId: ID!, planType: String!): Boolean! @auth @hasRole(role: ADMIN)
```

### Business Rules
- `effectivePriceUsd`: resolver kiểm tra `viewer.subscription.planType`, lookup `product_pricing_tiers`, fallback về `base_price_usd`
- Pricing tier không thể cao hơn `base_price_usd`

---

## DOMAIN 20 — Coupon & Discount System

### DB Tables: `coupons` *(bảng mới)*, thêm cột vào `orders`

### Types

```graphql
type Coupon {
  id: UUID!
  code: String!
  discountType: DiscountType!
  discountValue: Decimal!
  minOrderUsd: Decimal
  maxUsage: Int
  usedCount: Int!
  expiresAt: DateTime
  isActive: Boolean!
  createdAt: DateTime!
}

enum DiscountType {
  PERCENTAGE
  FIXED_AMOUNT
}

type CouponValidation {
  isValid: Boolean!
  coupon: Coupon
  discountUsd: Decimal
  errorMessage: String
}

# Mở rộng Order type
extend type Order {
  coupon: Coupon
  discountUsd: Decimal!
}

# Mở rộng CreateOrderInput
extend input CreateOrderInput {
  couponCode: String
}

# Mở rộng OrderPreview
extend type OrderPreview {
  coupon: Coupon
  discountUsd: Decimal!
}
```

### Queries

```graphql
validateCoupon(code: String!, orderTotalUsd: Decimal!): CouponValidation! @auth
coupons(pagination: PaginationInput): CouponConnection! @auth @hasRole(role: ADMIN)
coupon(id: UUID!): Coupon @auth @hasRole(role: ADMIN)
```

### Mutations

```graphql
createCoupon(input: CreateCouponInput!): Coupon! @auth @hasRole(role: ADMIN)
updateCoupon(id: UUID!, input: UpdateCouponInput!): Coupon! @auth @hasRole(role: ADMIN)
deactivateCoupon(id: UUID!): Coupon! @auth @hasRole(role: ADMIN)
```

### Input Types

```graphql
input CreateCouponInput {
  code: String!
  discountType: DiscountType!
  discountValue: Decimal!
  minOrderUsd: Decimal
  maxUsage: Int
  expiresAt: DateTime
}

input UpdateCouponInput {
  discountValue: Decimal
  minOrderUsd: Decimal
  maxUsage: Int
  expiresAt: DateTime
  isActive: Boolean
}
```

### Business Rules
- `validateCoupon`: kiểm tra `is_active`, `expires_at`, `used_count < max_usage`, `order_total >= min_order`
- `createOrder` với `couponCode`: validate trước khi tạo, atomic increment `used_count`
- Coupon code: case-insensitive, unique

---

## DOMAIN 21 — Contest Module

### DB Tables: `contests`, `contest_entries` *(bảng mới)*

### Types

```graphql
type Contest {
  id: UUID!
  title: String!
  description: String!
  rules: String!
  prize: String!
  startAt: DateTime!
  endAt: DateTime!
  status: ContestStatus!
  thumbnailUrl: String
  entries(pagination: PaginationInput): ContestEntryConnection!
  myEntry: ContestEntry                  # entry của user đang đăng nhập
  totalEntries: Int!
  createdAt: DateTime!
}

type ContestEntry {
  id: UUID!
  contest: Contest!
  user: User!
  design: Design!
  description: String
  votes: Int!
  isWinner: Boolean!
  submittedAt: DateTime!
}

enum ContestStatus {
  DRAFT
  ACTIVE
  VOTING
  ENDED
}
```

### Queries

```graphql
contests(status: ContestStatus, pagination: PaginationInput): ContestConnection!
contest(id: UUID!): Contest
myContestEntries(pagination: PaginationInput): ContestEntryConnection! @auth
```

### Mutations

```graphql
submitContestEntry(contestId: UUID!, input: ContestEntryInput!): ContestEntry! @auth
voteContestEntry(entryId: UUID!): ContestEntry! @auth

# Admin
createContest(input: CreateContestInput!): Contest! @auth @hasRole(role: ADMIN)
updateContest(id: UUID!, input: UpdateContestInput!): Contest! @auth @hasRole(role: ADMIN)
setContestWinner(entryId: UUID!): ContestEntry! @auth @hasRole(role: ADMIN)
```

### Input Types

```graphql
input ContestEntryInput {
  designId: UUID!
  description: String
}

input CreateContestInput {
  title: String!
  description: String!
  rules: String!
  prize: String!
  startAt: DateTime!
  endAt: DateTime!
  thumbnailUrl: String
}

input UpdateContestInput {
  title: String
  description: String
  rules: String
  prize: String
  startAt: DateTime
  endAt: DateTime
  status: ContestStatus
  thumbnailUrl: String
}
```

### Business Rules
- Mỗi user chỉ submit 1 entry per contest
- Voting chỉ mở khi status = VOTING
- Mỗi user chỉ vote 1 lần per entry
- Design phải có status = APPROVED để submit

---

## DOMAIN 22 — Audit Log

### DB Tables: `audit_logs` *(bảng mới)*

### Types

```graphql
type AuditLog {
  id: UUID!
  actor: User!
  action: String!                        # "ORDER_CANCELLED", "DESIGN_APPROVED", "WALLET_ADJUSTED"
  resourceType: String!                  # "Order", "Design", "WalletAccount"
  resourceId: String!
  before: JSON
  after: JSON
  ipAddress: String
  userAgent: String
  createdAt: DateTime!
}
```

### Queries

```graphql
auditLogs(filter: AuditLogFilter, pagination: PaginationInput): AuditLogConnection! @auth @hasRole(role: ADMIN)
```

### Input Types

```graphql
input AuditLogFilter {
  actorId: UUID
  resourceType: String
  resourceId: String
  action: String
  dateFrom: DateTime
  dateTo: DateTime
}
```

### Business Rules
- Audit log được ghi tự động bởi middleware, không có mutation tạo thủ công
- Không bao giờ xóa audit log
- Các actions được audit: tất cả mutations quan trọng (order status, wallet adjust, design review, staff permission)

---

## DOMAIN 23 — Multi-currency Support

### DB Tables: `exchange_rates` *(bảng mới)*

### Types

```graphql
type Money {
  amount: Decimal!
  currency: String!                      # ISO 4217: "USD", "VND", "EUR"
}

type ExchangeRate {
  fromCurrency: String!
  toCurrency: String!
  rate: Decimal!
  updatedAt: DateTime!
}

# Deprecated fields — migration path
extend type Product {
  basePrice: Money!
  basePriceUsd: Decimal! @deprecated(reason: "Use basePrice instead")
}
```

### Queries

```graphql
exchangeRates(baseCurrency: String): [ExchangeRate!]!
```

### Business Rules
- Exchange rates cập nhật hàng ngày qua cron job (Open Exchange Rates API)
- Tất cả lưu trữ DB vẫn là USD — conversion chỉ ở display layer
- `basePriceUsd` deprecated nhưng vẫn hoạt động để backward compatible

---

## DOMAIN 24 — 3D Design Preview

### DB Tables: không cần bảng mới

### Types

```graphql
type ThreeDPreview {
  previewUrl: String!                    # URL file 3D model (GLB/GLTF)
  thumbnailUrl: String!                  # Static thumbnail
  productVariantId: ID!
  designId: UUID!
  expiresAt: DateTime!
}
```

### Queries

```graphql
preview3DDesign(input: ThreeDPreviewInput!): ThreeDPreview! @auth
```

### Input Types

```graphql
input ThreeDPreviewInput {
  productVariantId: ID!
  designId: UUID!
}
```

### Business Rules
- Chỉ áp dụng cho products có `design_type = THREE_D`
- 3D model được generate bởi external service (Zakeke / custom renderer)
- Cache theo `(productVariantId, designId, versionNumber)` — TTL 24 giờ

---

## DOMAIN 25 — Admin Broadcast Notifications

### DB Tables: `notifications` (đã có)

### Types

```graphql
type BroadcastResult {
  sent: Int!
  failed: Int!
}
```

### Mutations

```graphql
# Admin: gửi thông báo tới tất cả sellers hoặc nhóm cụ thể
broadcastNotification(input: BroadcastInput!): BroadcastResult! @auth @hasRole(role: ADMIN)
```

### Input Types

```graphql
input BroadcastInput {
  type: NotificationType!
  title: String!
  body: String!
  targetPlanType: String               # NULL = tất cả, "lenful_black" = chỉ premium
  metadata: JSON
}
```

---

## Tổng kết Phase 3

| Domain | Queries | Mutations | Subscriptions | DB Tables mới |
|--------|---------|-----------|---------------|---------------|
| Subscription Plans | 3 | 5 | 0 | `plan_configs` |
| Product Pricing Tiers | 0 | 2 | 0 | `product_pricing_tiers` |
| Coupon & Discount | 3 | 3 | 0 | `coupons` |
| Contest Module | 3 | 5 | 0 | `contests`, `contest_entries` |
| Audit Log | 1 | 0 | 0 | `audit_logs` |
| Multi-currency | 1 | 0 | 0 | `exchange_rates` |
| 3D Design Preview | 1 | 0 | 0 | — |
| Admin Broadcast | 0 | 1 | 0 | — |
| **Tổng mới** | **12** | **16** | **0** | **6 bảng** |

---

## Tổng kết toàn bộ 3 Phase

| Phase | Queries | Mutations | Subscriptions | DB Tables mới |
|-------|---------|-----------|---------------|---------------|
| Phase 1 — MVP | 37 | 61 | 6 | 3 (disputes, notifications, export_jobs) |
| Phase 2 — Advanced | 13 | 13 | 1 | 3 (customers, saved_addresses, api_keys) |
| Phase 3 — Premium | 12 | 16 | 0 | 6 (plan_configs, product_pricing_tiers, coupons, contests, contest_entries, audit_logs, exchange_rates) |
| **Grand Total** | **62** | **90** | **7** | **12 bảng mới** |
