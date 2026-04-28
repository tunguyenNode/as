# GraphQL API — Review & Phương án Mở rộng Tương lai

> BA Review Document | 2026-04-27

---

## PHẦN 1: REVIEW — Những gì còn thiếu trong API hiện tại

### 1.1 Thiếu: Notification System

**Vấn đề:** Hệ thống có nhiều sự kiện cần thông báo (order status, design review, wallet top-up, holiday schedule) nhưng chưa có API quản lý notification.

**Cần thêm:**
```graphql
type Notification {
  id: UUID!
  user: User!
  type: NotificationType!     # ORDER_STATUS, DESIGN_REVIEWED, WALLET_TOPUP, SYSTEM
  title: String!
  body: String!
  isRead: Boolean!
  metadata: JSON              # link đến order/design liên quan
  createdAt: DateTime!
}

enum NotificationType {
  ORDER_STATUS_CHANGED
  DESIGN_REVIEWED
  WALLET_TOPUP_SUCCESS
  SYSTEM_ANNOUNCEMENT
  HOLIDAY_NOTICE
  PRICE_PROMOTION
}

type Query {
  myNotifications(onlyUnread: Boolean, pagination: PaginationInput): NotificationConnection! @auth
  unreadNotificationCount: Int! @auth
}

type Mutation {
  markNotificationRead(id: UUID!): Notification! @auth
  markAllNotificationsRead: Int! @auth   # trả về số lượng đã mark
}

type Subscription {
  newNotification: Notification! @auth
}
```

---

### 1.2 Thiếu: Customer Management

**Vấn đề:** Tài liệu có route `/customers` trong seller dashboard nhưng chưa có API.

**Cần thêm:**
```graphql
type Customer {
  id: UUID!
  store: Store!
  externalCustomerId: String
  email: String
  name: String
  totalOrders: Int!
  totalSpentUsd: Decimal!
  createdAt: DateTime!
}

type Query {
  myCustomers(filter: CustomerFilter, pagination: PaginationInput): CustomerConnection! @auth
  customer(id: UUID!): Customer @auth
}
```

---

### 1.3 Thiếu: Export Center

**Vấn đề:** Tài liệu có `/export` route nhưng chưa có API xuất file.

**Cần thêm:**
```graphql
enum ExportType {
  ORDERS_CSV
  DESIGNS_CSV
  TRANSACTIONS_CSV
  REVENUE_REPORT
}

enum ExportStatus {
  QUEUED
  PROCESSING
  READY
  FAILED
}

type ExportJob {
  id: UUID!
  type: ExportType!
  status: ExportStatus!
  downloadUrl: String         # available khi status = READY
  expiresAt: DateTime         # download URL hết hạn
  createdAt: DateTime!
}

type Mutation {
  requestExport(type: ExportType!, filter: JSON): ExportJob! @auth
}

type Query {
  myExports(pagination: PaginationInput): ExportJobConnection! @auth
}

type Subscription {
  exportReady(jobId: UUID!): ExportJob! @auth
}
```

---

### 1.4 Thiếu: Revenue Analytics

**Vấn đề:** Route `/finance/revenue` trong dashboard nhưng chưa có API analytics.

**Cần thêm:**
```graphql
type RevenueStats {
  period: String!
  totalOrders: Int!
  totalRevenuUsd: Decimal!
  totalShippingUsd: Decimal!
  averageOrderValueUsd: Decimal!
  topProducts: [ProductRevenue!]!
}

type ProductRevenue {
  product: Product!
  orderCount: Int!
  revenueUsd: Decimal!
}

type Query {
  myRevenueStats(
    from: DateTime!
    to: DateTime!
    groupBy: RevenueGroupBy!
  ): [RevenueStats!]! @auth
}

enum RevenueGroupBy {
  DAY
  WEEK
  MONTH
}
```

---

### 1.5 Thiếu: Dispute Management

**Vấn đề:** State machine có trạng thái `DISPUTED` nhưng chưa có API tạo/quản lý dispute.

**Cần thêm:**
```graphql
type Dispute {
  id: UUID!
  order: Order!
  reason: DisputeReason!
  description: String!
  evidenceUrls: [String!]!
  status: DisputeStatus!
  resolution: DisputeResolution
  resolvedAt: DateTime
  createdAt: DateTime!
}

enum DisputeReason {
  NOT_RECEIVED
  WRONG_ITEM
  DAMAGED
  QUALITY_ISSUE
}

enum DisputeStatus {
  OPEN
  UNDER_REVIEW
  RESOLVED
  REJECTED
}

enum DisputeResolution {
  REFUNDED
  RESENT
  NO_ACTION
}

type Mutation {
  createDispute(orderId: UUID!, input: CreateDisputeInput!): Dispute! @auth
  resolveDispute(id: UUID!, resolution: DisputeResolution!, note: String): Dispute! @auth @hasRole(role: ADMIN)
}
```

---

### 1.6 Thiếu: Shipping Address Book

**Vấn đề:** Seller thường ship đến nhiều địa chỉ cố định. Cần address book để không phải nhập lại.

**Cần thêm:**
```graphql
type SavedAddress {
  id: UUID!
  user: User!
  label: String!          # "US Warehouse", "Customer Default"
  address: Address!
  isDefault: Boolean!
  createdAt: DateTime!
}

type Query {
  mySavedAddresses: [SavedAddress!]! @auth
}

type Mutation {
  saveAddress(input: SaveAddressInput!): SavedAddress! @auth
  updateSavedAddress(id: UUID!, input: SaveAddressInput!): SavedAddress! @auth
  deleteSavedAddress(id: UUID!): Boolean! @auth
  setDefaultAddress(id: UUID!): SavedAddress! @auth
}
```

---

### 1.7 Thiếu: Product "People Also View"

**Vấn đề:** Tài liệu đề cập "People Also View" nhưng chưa có cơ chế quản lý related products.

**Cần thêm vào schema:**
```graphql
type Mutation {
  # Admin: set related products thủ công
  setRelatedProducts(productId: ID!, relatedProductIds: [ID!]!): Product! @auth @hasRole(role: ADMIN)
}
```

---

## PHẦN 2: PHƯƠNG ÁN MỞ RỘNG TƯƠNG LAI

### 2.1 GraphQL Federation (Scale theo microservices)

**Hiện tại:** Monolithic schema — 1 server xử lý tất cả.

**Khi cần scale:** Tách thành subgraphs độc lập, mỗi team sở hữu 1 subgraph.

```
Phase 1 (MVP):
  └── 1 GraphQL server (monolith)

Phase 2 (Scale):
  ├── Apollo Router (gateway)
  ├── auth-service     → subgraph: users, auth, staff
  ├── catalog-service  → subgraph: products, collections
  ├── design-service   → subgraph: designs, files
  ├── order-service    → subgraph: orders, line_items
  ├── wallet-service   → subgraph: wallet, transactions
  ├── store-service    → subgraph: stores, integrations
  └── content-service  → subgraph: blog, newsletter
```

**Chuẩn bị ngay từ đầu:**
- Dùng `@key` directive trên các type chính (User, Product, Order)
- Không để circular dependency giữa domains
- Mỗi resolver chỉ query DB của domain mình

---

### 2.2 Multi-currency Support

**Hiện tại:** Tất cả giá đều là USD (`_usd` suffix).

**Mở rộng:** Thêm currency conversion layer.

```graphql
# Thêm vào schema
type Money {
  amount: Decimal!
  currency: String!   # ISO 4217: "USD", "VND", "EUR"
}

# Thay thế Decimal bằng Money ở các field giá
type Product {
  basePrice: Money!
  # basePriceUsd deprecated
  basePriceUsd: Decimal! @deprecated(reason: "Use basePrice instead")
}

type Query {
  exchangeRates(baseCurrency: String = "USD"): [ExchangeRate!]!
}
```

**DB:** Thêm bảng `exchange_rates` với cron job cập nhật hàng ngày.

---

### 2.3 Bulk Operations

**Hiện tại:** Mỗi mutation xử lý 1 item.

**Mở rộng:** Thêm bulk mutations cho admin và import workflows.

```graphql
type Mutation {
  # Bulk approve designs
  bulkReviewDesigns(
    ids: [UUID!]!
    status: DesignStatus!
    reviewerNote: String
  ): BulkResult! @auth @hasRole(role: ADMIN)

  # Bulk update order status
  bulkUpdateOrderStatus(
    ids: [UUID!]!
    status: OrderStatus!
  ): BulkResult! @auth @hasRole(role: ADMIN)

  # Bulk cancel orders
  bulkCancelOrders(ids: [UUID!]!, reason: String): BulkResult! @auth
}

type BulkResult {
  succeeded: Int!
  failed: Int!
  errors: [BulkError!]!
}

type BulkError {
  id: String!
  message: String!
}
```

---

### 2.4 Audit Log

**Hiện tại:** Không có audit trail cho các thao tác quan trọng.

**Mở rộng:** Thêm bảng `audit_logs` và API query.

```graphql
type AuditLog {
  id: UUID!
  actor: User!
  action: String!           # "ORDER_CANCELLED", "DESIGN_APPROVED", "WALLET_ADJUSTED"
  resourceType: String!     # "Order", "Design", "WalletAccount"
  resourceId: String!
  before: JSON              # state trước
  after: JSON               # state sau
  ipAddress: String
  createdAt: DateTime!
}

type Query {
  auditLogs(
    resourceType: String
    resourceId: String
    actorId: UUID
    pagination: PaginationInput
  ): AuditLogConnection! @auth @hasRole(role: ADMIN)
}
```

---

### 2.5 Coupon / Discount System

**Hiện tại:** Không có discount.

**Mở rộng khi cần:**

```graphql
type Coupon {
  id: UUID!
  code: String!
  discountType: DiscountType!   # PERCENTAGE | FIXED_AMOUNT
  discountValue: Decimal!
  minOrderUsd: Decimal
  maxUsage: Int
  usedCount: Int!
  expiresAt: DateTime
  isActive: Boolean!
}

enum DiscountType {
  PERCENTAGE
  FIXED_AMOUNT
}

# Thêm vào CreateOrderInput
input CreateOrderInput {
  # ... existing fields
  couponCode: String          # optional
}

# Thêm vào Order type
type Order {
  # ... existing fields
  coupon: Coupon
  discountUsd: Decimal!
}
```

---

### 2.6 Product Pricing Tiers (Seller Volume Discount)

**Hiện tại:** 1 giá cố định cho tất cả seller.

**Mở rộng:** Giá theo tier subscription hoặc volume.

```graphql
type ProductPricingTier {
  id: ID!
  product: Product!
  planType: String!           # 'lenful_black', 'pro'
  priceUsd: Decimal!          # giá ưu đãi cho tier này
}

# Thêm vào Product type
type Product {
  # ... existing fields
  effectivePriceUsd: Decimal! # computed dựa trên subscription của user đang query
  pricingTiers: [ProductPricingTier!]! @auth @hasRole(role: ADMIN)
}
```

---

### 2.7 API Key Authentication (cho Chrome Extension & 3rd party)

**Hiện tại:** Chỉ có JWT Bearer token.

**Mở rộng:** Thêm API Key cho programmatic access.

```graphql
type ApiKey {
  id: UUID!
  user: User!
  name: String!
  keyPrefix: String!          # Hiển thị 8 ký tự đầu: "lf_live_ab12..."
  scopes: [String!]!          # ["read:orders", "write:designs"]
  lastUsedAt: DateTime
  expiresAt: DateTime
  createdAt: DateTime!
}

type Mutation {
  createApiKey(name: String!, scopes: [String!]!): CreateApiKeyResult! @auth
  revokeApiKey(id: UUID!): Boolean! @auth
}

type CreateApiKeyResult {
  apiKey: ApiKey!
  secret: String!   # Chỉ hiển thị 1 lần duy nhất
}
```

---

## PHẦN 3: CHECKLIST TRƯỚC KHI CODE

### Must-have (Phase 1)
- [x] Auth (login, register, forgot/reset password)
- [x] Product catalog (list, detail, search SKU)
- [x] Design management (create, upload, review)
- [x] Order lifecycle (create, pay, cancel, track)
- [x] Wallet (balance, top-up QR, transactions)
- [x] Store integration (Shopify OAuth + webhook)
- [x] Pagination (Relay cursor-based)
- [x] Error handling (Union Result pattern)
- [ ] **Notification system** ← cần thêm vào Phase 1
- [ ] **Dispute management** ← cần thêm vào Phase 1

### Should-have (Phase 2)
- [ ] Customer management
- [ ] Export center
- [ ] Revenue analytics
- [ ] Saved address book
- [ ] Bulk operations
- [ ] Amazon / TikTok integration

### Nice-to-have (Phase 3)
- [ ] Audit log
- [ ] Multi-currency
- [ ] Coupon system
- [ ] Pricing tiers
- [ ] API Key auth
- [ ] GraphQL Federation migration
