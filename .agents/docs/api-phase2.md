# API Design — Phase 2: Advanced Features

> Mục tiêu: Mở rộng tích hợp, analytics, công cụ seller nâng cao
> Timeline: 6–8 tuần | Sprint 13–18

---

## Tổng quan Phase 2

Phase 2 bổ sung **7 domains/features** mới và mở rộng các domain Phase 1.

---

## DOMAIN 10 — Customer Management

### DB Tables: `customers` *(bảng mới)*

### Types

```graphql
type Customer {
  id: UUID!
  store: Store!
  externalCustomerId: String             # ID từ Shopify/Amazon
  email: String
  firstName: String
  lastName: String
  phone: String
  totalOrders: Int!
  totalSpentUsd: Decimal!
  lastOrderAt: DateTime
  createdAt: DateTime!
  updatedAt: DateTime!
  orders(pagination: PaginationInput): OrderConnection!
}
```

### Queries

```graphql
myCustomers(filter: CustomerFilter, pagination: PaginationInput): CustomerConnection! @auth
customer(id: UUID!): Customer @auth
```

### Input Types

```graphql
input CustomerFilter {
  storeId: ID
  search: String                         # search theo email, tên
  dateFrom: DateTime
  dateTo: DateTime
}
```

### Business Rules
- Customer được tạo tự động khi sync đơn từ Shopify/Amazon
- Không có mutation tạo customer thủ công từ client
- `totalOrders` và `totalSpentUsd` là computed từ orders table

---

## DOMAIN 11 — Saved Address Book

### DB Tables: `saved_addresses` *(bảng mới)*

### Types

```graphql
type SavedAddress {
  id: UUID!
  user: User!
  label: String!                         # "US Warehouse", "Main Customer"
  address: Address!
  isDefault: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}
```

### Queries

```graphql
mySavedAddresses: [SavedAddress!]! @auth
```

### Mutations

```graphql
saveAddress(input: SaveAddressInput!): SavedAddress! @auth
updateSavedAddress(id: UUID!, input: SaveAddressInput!): SavedAddress! @auth
deleteSavedAddress(id: UUID!): Boolean! @auth
setDefaultAddress(id: UUID!): SavedAddress! @auth
```

### Input Types

```graphql
input SaveAddressInput {
  label: String!
  address: AddressInput!
  isDefault: Boolean
}
```

### Business Rules
- Mỗi user chỉ có 1 default address (`isDefault = true`)
- `setDefaultAddress`: unset default cũ, set default mới trong 1 transaction

---

## DOMAIN 12 — Export Center

### DB Tables: `export_jobs` *(bảng mới)*

### Types

```graphql
type ExportJob {
  id: UUID!
  user: User!
  type: ExportType!
  status: ExportStatus!                  # QUEUED | PROCESSING | READY | FAILED
  downloadUrl: String                    # available khi READY
  expiresAt: DateTime                    # download URL hết hạn sau 24h
  filter: JSON                           # filter đã dùng khi tạo export
  rowCount: Int                          # số dòng đã export
  errorMessage: String                   # nếu FAILED
  createdAt: DateTime!
  completedAt: DateTime
}
```

### Queries

```graphql
myExports(pagination: PaginationInput): ExportJobConnection! @auth
exportJob(id: UUID!): ExportJob @auth
```

### Mutations

```graphql
requestExport(type: ExportType!, filter: JSON): ExportJob! @auth
```

### Subscriptions

```graphql
exportReady(jobId: UUID!): ExportJob! @auth
```

### Business Rules
- Export chạy async qua background job queue
- Download URL là S3 pre-signed GET URL, TTL 24 giờ
- Tối đa 3 export jobs đang QUEUED/PROCESSING cùng lúc per user
- File CSV được xóa khỏi S3 sau khi `expiresAt`

---

## DOMAIN 13 — Revenue Analytics

### DB Tables: không cần bảng mới (query từ `orders`, `order_line_items`)

### Types

```graphql
type RevenueStats {
  period: String!                        # "2026-04-01" (day), "2026-W14" (week), "2026-04" (month)
  totalOrders: Int!
  totalRevenueUsd: Decimal!
  totalShippingUsd: Decimal!
  averageOrderValueUsd: Decimal!
  topProducts: [ProductRevenue!]!
}

type ProductRevenue {
  product: Product!
  orderCount: Int!
  revenueUsd: Decimal!
}

type OrderStatusBreakdown {
  status: OrderStatus!
  count: Int!
  percentage: Float!
}

type DashboardSummary {
  totalOrdersThisMonth: Int!
  revenueThisMonthUsd: Decimal!
  pendingOrders: Int!
  processingOrders: Int!
  walletBalance: Decimal!
  pendingDesigns: Int!
}
```

### Queries

```graphql
myRevenueStats(from: DateTime!, to: DateTime!, groupBy: RevenueGroupBy!): [RevenueStats!]! @auth
myOrderStatusBreakdown(from: DateTime!, to: DateTime!): [OrderStatusBreakdown!]! @auth
myDashboardSummary: DashboardSummary! @auth

# Admin
adminRevenueStats(
  userId: UUID
  from: DateTime!
  to: DateTime!
  groupBy: RevenueGroupBy!
): [RevenueStats!]! @auth @hasRole(role: ADMIN)

adminDashboardSummary: AdminDashboardSummary! @auth @hasRole(role: ADMIN)
```

### Types bổ sung (Admin)

```graphql
type AdminDashboardSummary {
  totalSellers: Int!
  totalOrdersToday: Int!
  totalRevenueThisMonthUsd: Decimal!
  pendingDesignReviews: Int!
  openDisputes: Int!
  totalWalletBalanceUsd: Decimal!
}
```

### Business Rules
- Queries này là read-only, không có mutations
- Cache Redis TTL 5 phút cho dashboard summary
- `from`/`to` tối đa 1 năm cho groupBy DAY, 3 năm cho WEEK/MONTH

---

## DOMAIN 14 — Store Integrations Mở rộng (Amazon, TikTok)

### DB Tables: `stores` (thêm cột `oauth_token_encrypted`, `oauth_refresh_token_encrypted`)

### Mở rộng Mutations

```graphql
# Amazon SP-API (dùng API Key flow)
connectAmazon(input: ConnectAmazonInput!): Store! @auth

# TikTok Shop OAuth
getTikTokOAuthUrl: StoreOAuthUrl! @auth
connectTikTokOAuth(code: String!, state: String!): Store! @auth

# WooCommerce (API Key)
connectWooCommerce(input: ConnectWooCommerceInput!): Store! @auth
```

### Input Types

```graphql
input ConnectAmazonInput {
  sellerId: String!
  mwsAuthToken: String!
  marketplace: AmazonMarketplace!
}

enum AmazonMarketplace {
  US
  CA
  UK
  DE
  FR
  JP
  AU
}

input ConnectWooCommerceInput {
  shopUrl: String!
  consumerKey: String!
  consumerSecret: String!
}
```

### Business Rules
- Amazon: dùng SP-API (Selling Partner API), không phải MWS cũ
- TikTok: OAuth 2.0 flow tương tự Shopify
- Mỗi platform chỉ được kết nối 1 store per user (có thể nới lỏng sau)

---

## DOMAIN 15 — 2D Design Mockup Preview

### DB Tables: không cần bảng mới

### Types

```graphql
type MockupPreview {
  previewUrl: String!                    # URL ảnh mockup đã render
  expiresAt: DateTime!                   # cache TTL
  productVariantId: ID!
  designId: UUID!
}
```

### Queries

```graphql
# Generate mockup preview realtime (dùng cho cart/order creation)
previewMockup(input: MockupPreviewInput!): MockupPreview! @auth
```

### Input Types

```graphql
input MockupPreviewInput {
  productVariantId: ID!
  designId: UUID!
}
```

### Business Rules
- Mockup preview được generate bởi image processing service (Cloudinary / custom)
- Cache kết quả theo `(productVariantId, designId, versionNumber)` — TTL 1 giờ
- Design phải có status APPROVED hoặc PENDING_REVIEW để preview

---

## DOMAIN 16 — Tracking Integration (Carrier APIs)

### DB Tables: không cần bảng mới

### Types

```graphql
type TrackingInfo {
  trackingNumber: String!
  carrier: String!
  status: String!
  estimatedDelivery: DateTime
  events: [TrackingEvent!]!
  lastUpdatedAt: DateTime!
}
```

### Queries

```graphql
# Đã có từ Phase 1, mở rộng response
trackOrder(trackingNumber: String!): TrackingInfo!
```

### Mutations

```graphql
# Trigger fetch tracking từ carrier API ngay lập tức
refreshTracking(orderId: UUID!): Order! @auth
```

### Business Rules
- Background job tự động poll carrier APIs mỗi 4–6 giờ
- `refreshTracking`: manual trigger, rate limit 1 lần/5 phút per order
- Hỗ trợ carriers: DHL, FedEx, Yun Express, 4PX, Yanwen, USPS

---

## DOMAIN 17 — API Keys (Chrome Extension & 3rd party)

### DB Tables: `api_keys` *(bảng mới)*

### Types

```graphql
type ApiKey {
  id: UUID!
  user: User!
  name: String!
  keyPrefix: String!                     # 8 ký tự đầu: "lf_live_ab12..."
  scopes: [String!]!                     # ["read:orders", "write:designs"]
  lastUsedAt: DateTime
  expiresAt: DateTime                    # NULL = không hết hạn
  isActive: Boolean!
  createdAt: DateTime!
}

type CreateApiKeyResult {
  apiKey: ApiKey!
  secret: String!                        # Full key — chỉ hiển thị 1 lần duy nhất
}
```

### Queries

```graphql
myApiKeys: [ApiKey!]! @auth
```

### Mutations

```graphql
createApiKey(name: String!, scopes: [String!]!, expiresAt: DateTime): CreateApiKeyResult! @auth
revokeApiKey(id: UUID!): Boolean! @auth
```

### Business Rules
- Secret được hash (bcrypt) trước khi lưu DB, không thể recover
- Key format: `lf_live_{random_32_chars}` (production) / `lf_test_{random_32_chars}` (staging)
- Tối đa 10 API keys per user
- API Key auth: `Authorization: ApiKey lf_live_xxxxx`
- Scopes: `read:orders`, `write:orders`, `read:designs`, `write:designs`, `read:wallet`

---

## Tổng kết Phase 2

| Domain | Queries | Mutations | Subscriptions | DB Tables mới |
|--------|---------|-----------|---------------|---------------|
| Customer Management | 2 | 0 | 0 | `customers` |
| Saved Address Book | 1 | 4 | 0 | `saved_addresses` |
| Export Center | 2 | 1 | 1 | `export_jobs` |
| Revenue Analytics | 5 | 0 | 0 | — |
| Store Integrations+ | 0 | 5 | 0 | cột mới trong `stores` |
| 2D Mockup Preview | 1 | 0 | 0 | — |
| Tracking Integration | 1 | 1 | 0 | — |
| API Keys | 1 | 2 | 0 | `api_keys` |
| **Tổng mới** | **13** | **13** | **1** | **3 bảng** |
