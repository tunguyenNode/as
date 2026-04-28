# GraphQL API Document — Lenful POD Platform

> Version: 1.0.0 | Author: BA Team | Updated: 2026-04-27
> Stack: GraphQL (Code-first hoặc SDL-first) | Auth: JWT Bearer Token

---

## MỤC LỤC

1. [Tổng quan kiến trúc GraphQL](#1-tổng-quan-kiến-trúc-graphql)
2. [Authentication & Authorization](#2-authentication--authorization)
3. [Scalar & Enum Types](#3-scalar--enum-types)
4. [Domain: Auth & Users](#4-domain-auth--users)
5. [Domain: Catalog (Products)](#5-domain-catalog-products)
6. [Domain: Designs](#6-domain-designs)
7. [Domain: Orders](#7-domain-orders)
8. [Domain: Wallet & Payments](#8-domain-wallet--payments)
9. [Domain: Stores & Integrations](#9-domain-stores--integrations)
10. [Domain: Content (Blog, CMS)](#10-domain-content-blog-cms)
11. [Subscriptions (Realtime)](#11-subscriptions-realtime)
12. [Webhooks (External → Server)](#12-webhooks-external--server)
13. [Error Handling Convention](#13-error-handling-convention)
14. [Pagination Convention](#14-pagination-convention)
15. [Rate Limiting & Security](#15-rate-limiting--security)

---

## 1. Tổng quan kiến trúc GraphQL

### Tại sao GraphQL thay vì REST?

| Vấn đề REST | GraphQL giải quyết |
|------------|-------------------|
| Over-fetching (lấy thừa field) | Client chỉ request đúng field cần |
| Under-fetching (nhiều round-trip) | 1 query lấy nested data (order + line_items + design) |
| Versioning (`/v1`, `/v2`, `/v3`, `/v4`) | Schema evolution qua `@deprecated`, không cần versioning URL |
| Lenful hiện có 4 base URL khác nhau | 1 endpoint duy nhất `/graphql` |

### Endpoint

| Môi trường | URL |
|-----------|-----|
| Production | `https://api.lenful.com/graphql` |
| Staging | `https://api-staging.lenful.com/graphql` |
| Development | `http://localhost:4000/graphql` |

### Phân tách schema theo domain (Federation-ready)

```
/graphql                    ← Gateway (Apollo Router / Hive Gateway)
  ├── auth subgraph          ← users, auth, subscriptions, staff
  ├── catalog subgraph       ← products, variants, collections, tags
  ├── design subgraph        ← designs, design_versions, design_files
  ├── order subgraph         ← orders, line_items, tracking
  ├── wallet subgraph        ← wallet, transactions, payments
  ├── store subgraph         ← stores, integrations, webhooks
  └── content subgraph       ← blog, newsletter, contact
```

> Giai đoạn đầu có thể dùng **monolithic schema** (1 server), sau scale lên Federation khi cần.

---

## 2. Authentication & Authorization

### Header

```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

### Token payload (JWT claims)

```json
{
  "sub": "uuid-user-id",
  "role": "seller",
  "token_type": "root",
  "iat": 1714000000,
  "exp": 1714086400
}
```

### Directive phân quyền

```graphql
directive @auth on FIELD_DEFINITION | OBJECT
directive @hasRole(role: UserRole!) on FIELD_DEFINITION
directive @hasPermission(permission: StaffPermission!) on FIELD_DEFINITION
```

### Quy tắc phân quyền

| Directive | Ý nghĩa |
|-----------|---------|
| `@auth` | Phải đăng nhập (bất kỳ role) |
| `@hasRole(role: ADMIN)` | Chỉ admin |
| `@hasRole(role: SELLER)` | Seller hoặc admin |
| `@hasPermission(permission: READ_ORDERS)` | Staff có quyền cụ thể |

---

## 3. Scalar & Enum Types

```graphql
# Custom Scalars
scalar UUID
scalar DateTime   # ISO 8601 với timezone
scalar JSON       # Arbitrary JSON (dùng cho metadata, address)
scalar Upload     # File upload (multipart)
scalar Decimal    # Số thập phân chính xác (tài chính)

# ─── Enums ───────────────────────────────────────────────────

enum UserRole {
  SELLER
  ADMIN
}

enum PlatformType {
  SHOPIFY
  AMAZON
  TIKTOK
  WOOCOMMERCE
  ETSY
  MANUAL
}

enum DesignType {
  DTG
  EMB
  TWO_D
  THREE_D
}

enum StockStatus {
  IN_STOCK
  OUT_OF_STOCK
  DISCONTINUED
}

enum DesignStatus {
  PENDING_REVIEW
  APPROVED
  REJECTED
}

enum DesignFileType {
  MOCKUP
  DESIGN
  EMB
  BLUEPRINT
}

enum OrderStatus {
  PENDING
  PROCESSING
  PRINTED
  SHIPPING
  DELIVERED
  CANCELLED
  DISPUTED
  REFUNDED
  RESENT
}

enum PaymentStatus {
  UNPAID
  PAID
  REFUNDED
}

enum ShippingMethod {
  STANDARD
  GROUND
  EXPRESS
  THREE_DAYS
  SPECIAL
  PLATFORM
  SELLER
  US_ISLAND
}

enum PaymentMethod {
  STRIPE
  PAYPAL
  BANK_TRANSFER
  ACB_QR
}

enum TransactionType {
  TOPUP
  PAYMENT
  REFUND
}

enum TransactionStatus {
  PENDING
  COMPLETED
  FAILED
}

enum WalletMovementType {
  CREDIT
  DEBIT
}

enum StaffPermission {
  READ_ORDERS
  READ_FULFILLMENTS
  READ_CUSTOMERS
  READ_DESIGNS
  READ_WALLET
}
```

---

## 4. Domain: Auth & Users

### Types

```graphql
type User {
  id: UUID!
  email: String!
  name: String!
  phone: String
  role: UserRole!
  subscription: UserSubscription          # subscription hiện tại (is_active = true)
  staffPermissions: [StaffPermission!]    # nếu là staff của seller nào đó
  createdAt: DateTime!
  updatedAt: DateTime!
}

type UserSubscription {
  id: ID!
  planType: String!
  startedAt: DateTime!
  expiresAt: DateTime
  isActive: Boolean!
  metadata: JSON
}

type StaffMember {
  id: ID!
  user: User!
  permissions: [StaffPermission!]!
  isActive: Boolean!
  createdAt: DateTime!
}

type AuthPayload {
  accessToken: String!
  tokenType: String!       # "root" | "staff"
  expiresAt: DateTime!
  user: User!
}
```

### Queries

```graphql
type Query {
  # Lấy thông tin user đang đăng nhập
  me: User! @auth

  # Danh sách staff của seller (chỉ seller/admin)
  myStaff(filter: StaffFilter, pagination: PaginationInput): StaffConnection! @auth @hasRole(role: SELLER)

  # Admin: xem tất cả users
  users(filter: UserFilter, pagination: PaginationInput): UserConnection! @auth @hasRole(role: ADMIN)
  user(id: UUID!): User @auth @hasRole(role: ADMIN)
}
```

### Mutations

```graphql
type Mutation {
  # ── Auth ──────────────────────────────────────────────────
  login(input: LoginInput!): AuthPayload!
  register(input: RegisterInput!): AuthPayload!
  logout: Boolean! @auth
  forgotPassword(email: String!): Boolean!
  resetPassword(input: ResetPasswordInput!): Boolean!
  refreshToken: AuthPayload! @auth

  # ── Profile ───────────────────────────────────────────────
  updateProfile(input: UpdateProfileInput!): User! @auth
  changePassword(input: ChangePasswordInput!): Boolean! @auth

  # ── Staff Management ──────────────────────────────────────
  # Mời staff (tạo user mới nếu email chưa tồn tại)
  inviteStaff(input: InviteStaffInput!): StaffMember! @auth @hasRole(role: SELLER)
  # Cập nhật quyền staff
  updateStaffPermissions(staffId: ID!, permissions: [StaffPermission!]!): StaffMember! @auth @hasRole(role: SELLER)
  # Thu hồi quyền (set is_active = false)
  revokeStaff(staffId: ID!): StaffMember! @auth @hasRole(role: SELLER)
  # Kích hoạt lại
  reactivateStaff(staffId: ID!): StaffMember! @auth @hasRole(role: SELLER)
}
```

### Input Types

```graphql
input LoginInput {
  email: String!
  password: String!
}

input RegisterInput {
  email: String!
  password: String!
  name: String!
  phone: String
}

input ResetPasswordInput {
  token: String!
  newPassword: String!
}

input UpdateProfileInput {
  name: String
  phone: String
}

input ChangePasswordInput {
  currentPassword: String!
  newPassword: String!
}

input InviteStaffInput {
  email: String!
  name: String!
  permissions: [StaffPermission!]!
}
```

---

## 5. Domain: Catalog (Products)

### Types

```graphql
type Product {
  id: ID!
  slug: String!
  name: String!
  description: String
  basePriceUsd: Decimal!
  material: String
  productionDays: Int
  designType: DesignType!
  fulfillmentLocation: String
  isActive: Boolean!
  images: [ProductImage!]!
  variants: [ProductVariant!]!
  collections: [Collection!]!
  tags: [String!]!
  relatedProducts(limit: Int = 4): [Product!]!   # "People also view"
  createdAt: DateTime!
  updatedAt: DateTime!
}

type ProductVariant {
  id: ID!
  product: Product!
  sku: String!
  size: String
  color: String
  stockStatus: StockStatus!
  sortOrder: Int!
}

type ProductImage {
  id: ID!
  url: String!
  altText: String
  sortOrder: Int!
}

type Collection {
  id: ID!
  name: String!
  slug: String!
  description: String
  sortOrder: Int!
  isActive: Boolean!
  products(pagination: PaginationInput): ProductConnection!
}
```

### Queries

```graphql
type Query {
  # Public — không cần auth
  products(filter: ProductFilter, pagination: PaginationInput): ProductConnection!
  product(slug: String!): Product
  productBySku(sku: String!): ProductVariant    # Search SKU feature
  collections(onlyActive: Boolean = true): [Collection!]!
  collection(slug: String!): Collection
  productTags: [String!]!                        # Tất cả tags có trong hệ thống
}
```

### Mutations (Admin only)

```graphql
type Mutation {
  createProduct(input: CreateProductInput!): Product! @auth @hasRole(role: ADMIN)
  updateProduct(id: ID!, input: UpdateProductInput!): Product! @auth @hasRole(role: ADMIN)
  deleteProduct(id: ID!): Boolean! @auth @hasRole(role: ADMIN)

  addProductVariant(productId: ID!, input: ProductVariantInput!): ProductVariant! @auth @hasRole(role: ADMIN)
  updateProductVariant(id: ID!, input: ProductVariantInput!): ProductVariant! @auth @hasRole(role: ADMIN)

  createCollection(input: CollectionInput!): Collection! @auth @hasRole(role: ADMIN)
  updateCollection(id: ID!, input: CollectionInput!): Collection! @auth @hasRole(role: ADMIN)

  addProductToCollection(productId: ID!, collectionId: ID!): Boolean! @auth @hasRole(role: ADMIN)
  removeProductFromCollection(productId: ID!, collectionId: ID!): Boolean! @auth @hasRole(role: ADMIN)

  setProductTags(productId: ID!, tags: [String!]!): Product! @auth @hasRole(role: ADMIN)
}
```

### Input & Filter Types

```graphql
input ProductFilter {
  collectionSlug: String
  tags: [String!]
  designType: DesignType
  fulfillmentLocation: String
  isActive: Boolean
  search: String          # full-text search trên name
}

input CreateProductInput {
  slug: String!
  name: String!
  description: String
  basePriceUsd: Decimal!
  material: String
  productionDays: Int
  designType: DesignType!
  fulfillmentLocation: String
}

input UpdateProductInput {
  name: String
  description: String
  basePriceUsd: Decimal
  material: String
  productionDays: Int
  fulfillmentLocation: String
  isActive: Boolean
}

input ProductVariantInput {
  sku: String!
  size: String
  color: String
  stockStatus: StockStatus
  sortOrder: Int
}

input CollectionInput {
  name: String!
  slug: String!
  description: String
  sortOrder: Int
  isActive: Boolean
}
```

---

## 6. Domain: Designs

### Types

```graphql
type Design {
  id: UUID!
  user: User!
  designSku: String!
  product: Product!
  status: DesignStatus!
  currentVersion: Int!
  reviewerNote: String
  reviewedAt: DateTime
  reviewedBy: User
  deletedAt: DateTime
  createdAt: DateTime!
  updatedAt: DateTime!

  # Relations
  versions: [DesignVersion!]!
  currentFiles: [DesignFile!]!          # files của currentVersion
  files(versionNumber: Int): [DesignFile!]!
}

type DesignVersion {
  id: ID!
  design: Design!
  versionNumber: Int!
  status: DesignStatus!
  reviewerNote: String
  submittedAt: DateTime!
  reviewedAt: DateTime
  files: [DesignFile!]!
}

type DesignFile {
  id: ID!
  design: Design!
  versionNumber: Int!
  fileType: DesignFileType!
  fileUrl: String!
  fileSizeBytes: Int
  mimeType: String
  createdAt: DateTime!
}

type UploadPresignedUrl {
  uploadUrl: String!      # S3 pre-signed PUT URL
  s3Key: String!          # key để lưu vào DB sau khi upload xong
  expiresAt: DateTime!    # URL hết hạn sau 15 phút
}
```

### Queries

```graphql
type Query {
  # Seller xem designs của mình
  myDesigns(filter: DesignFilter, pagination: PaginationInput): DesignConnection! @auth

  design(id: UUID!): Design @auth

  # Admin xem tất cả designs cần review
  pendingDesigns(pagination: PaginationInput): DesignConnection! @auth @hasRole(role: ADMIN)
}
```

### Mutations

```graphql
type Mutation {
  # Bước 1: Lấy pre-signed URL để upload file lên S3
  requestUploadUrl(input: UploadUrlInput!): UploadPresignedUrl! @auth

  # Bước 2: Sau khi upload xong, tạo design với S3 keys
  createDesign(input: CreateDesignInput!): Design! @auth

  # Resubmit sau khi bị rejected (tạo version mới)
  resubmitDesign(id: UUID!, input: ResubmitDesignInput!): Design! @auth

  # Soft delete
  deleteDesign(id: UUID!): Boolean! @auth

  # Admin: duyệt hoặc từ chối
  reviewDesign(id: UUID!, input: ReviewDesignInput!): Design! @auth @hasRole(role: ADMIN)
}
```

### Input Types

```graphql
input UploadUrlInput {
  filename: String!
  mimeType: String!
  fileType: DesignFileType!
}

input DesignFileInput {
  s3Key: String!            # key trả về từ requestUploadUrl
  fileType: DesignFileType!
  fileSizeBytes: Int
  mimeType: String
}

input CreateDesignInput {
  designSku: String!
  productId: ID!
  files: [DesignFileInput!]!   # ít nhất 1 file DESIGN + 1 file MOCKUP
}

input ResubmitDesignInput {
  files: [DesignFileInput!]!
  note: String                 # ghi chú cho reviewer
}

input ReviewDesignInput {
  status: DesignStatus!        # APPROVED hoặc REJECTED
  reviewerNote: String
}

input DesignFilter {
  status: DesignStatus
  productId: ID
  search: String               # search theo design_sku
  includeDeleted: Boolean      # admin only
}
```

---

## 7. Domain: Orders

### Types

```graphql
type Order {
  id: UUID!
  store: Store
  user: User!
  externalOrderId: String
  status: OrderStatus!
  paymentStatus: PaymentStatus!
  shippingMethod: ShippingMethod!
  shippingAddress: Address!
  billingAddress: Address
  baseCostUsd: Decimal!
  shippingFeeUsd: Decimal!
  taxUsd: Decimal!
  totalUsd: Decimal!
  trackingNumber: String
  trackingCarrier: String
  notes: String
  lineItems: [OrderLineItem!]!
  paidAt: DateTime
  shippedAt: DateTime
  deliveredAt: DateTime
  cancelledAt: DateTime
  createdAt: DateTime!
  updatedAt: DateTime!

  # Computed
  canCancel: Boolean!           # true nếu status = PENDING
  disputeDeadline: DateTime     # deliveredAt + 15 business days
}

type OrderLineItem {
  id: ID!
  order: Order!
  productVariant: ProductVariant!
  design: Design                # nullable (soft delete safe)
  designSkuSnapshot: String     # snapshot tại thời điểm đặt
  designFileUrlSnapshot: String
  quantity: Int!
  unitPriceUsd: Decimal!
  subtotalUsd: Decimal!         # computed: quantity * unitPriceUsd
}

type Address {
  firstName: String
  lastName: String
  company: String
  address1: String!
  address2: String
  city: String!
  province: String
  zip: String!
  country: String!
  phone: String
}

type OrderPreview {
  lineItems: [PreviewLineItem!]!
  baseCostUsd: Decimal!
  shippingFeeUsd: Decimal!
  taxUsd: Decimal!
  totalUsd: Decimal!
  shippingMethod: ShippingMethod!
  estimatedDeliveryDays: Int
}

type PreviewLineItem {
  productVariantId: ID!
  designId: UUID
  quantity: Int!
  unitPriceUsd: Decimal!
  subtotalUsd: Decimal!
}

type TrackingEvent {
  timestamp: DateTime!
  location: String
  description: String!
  status: String!
}
```

### Queries

```graphql
type Query {
  # Seller xem đơn của mình
  myOrders(filter: OrderFilter, pagination: PaginationInput): OrderConnection! @auth

  order(id: UUID!): Order @auth

  # Preview phí trước khi tạo đơn (không cần auth — public cart)
  previewOrder(input: PreviewOrderInput!): OrderPreview!

  # Tracking công khai (không cần auth)
  trackOrder(trackingNumber: String!): [TrackingEvent!]!

  # Admin
  orders(filter: AdminOrderFilter, pagination: PaginationInput): OrderConnection! @auth @hasRole(role: ADMIN)
}
```

### Mutations

```graphql
type Mutation {
  # Tạo đơn hàng (status = PENDING, paymentStatus = UNPAID)
  createOrder(input: CreateOrderInput!): Order! @auth

  # Thanh toán đơn từ ví (PENDING → PROCESSING)
  payOrder(orderId: UUID!): Order! @auth

  # Hủy đơn (chỉ khi PENDING)
  cancelOrder(orderId: UUID!, reason: String): Order! @auth

  # Cập nhật địa chỉ (chỉ khi PENDING)
  updateOrderAddress(orderId: UUID!, shippingAddress: AddressInput!): Order! @auth

  # Import hàng loạt từ CSV
  importOrders(file: Upload!): ImportOrdersResult! @auth

  # Admin: cập nhật trạng thái
  updateOrderStatus(orderId: UUID!, status: OrderStatus!, note: String): Order! @auth @hasRole(role: ADMIN)

  # Admin: cập nhật tracking
  updateOrderTracking(orderId: UUID!, trackingNumber: String!, carrier: String!): Order! @auth @hasRole(role: ADMIN)
}
```

### Input Types

```graphql
input PreviewOrderInput {
  lineItems: [LineItemInput!]!
  shippingAddress: AddressInput!
  shippingMethod: ShippingMethod!
}

input CreateOrderInput {
  storeId: ID
  externalOrderId: String
  lineItems: [LineItemInput!]!
  shippingAddress: AddressInput!
  billingAddress: AddressInput
  shippingMethod: ShippingMethod!
  notes: String
}

input LineItemInput {
  productVariantId: ID!
  designId: UUID!
  quantity: Int!
}

input AddressInput {
  firstName: String
  lastName: String
  company: String
  address1: String!
  address2: String
  city: String!
  province: String
  zip: String!
  country: String!
  phone: String
}

input OrderFilter {
  status: OrderStatus
  paymentStatus: PaymentStatus
  storeId: ID
  dateFrom: DateTime
  dateTo: DateTime
  search: String          # search theo order ID, tracking number
}

input AdminOrderFilter {
  userId: UUID
  status: OrderStatus
  paymentStatus: PaymentStatus
  dateFrom: DateTime
  dateTo: DateTime
  search: String
}

type ImportOrdersResult {
  imported: Int!
  failed: Int!
  errors: [ImportError!]!
}

type ImportError {
  row: Int!
  message: String!
}

---

## 8. Domain: Wallet & Payments

### Types

```graphql
type WalletAccount {
  id: UUID!
  user: User!
  balanceUsd: Decimal!
  balanceHoldUsd: Decimal!
  balanceAvailableUsd: Decimal!   # computed: balance - hold
  limitDebitUsd: Decimal!
  updatedAt: DateTime!
  transactions(pagination: PaginationInput): WalletTransactionConnection!
}

type WalletTransaction {
  id: UUID!
  wallet: WalletAccount!
  paymentTransaction: PaymentTransaction
  order: Order
  amountUsd: Decimal!             # dương = credit, âm = debit
  type: WalletMovementType!
  description: String
  createdAt: DateTime!
}

type PaymentTransaction {
  id: UUID!
  user: User!
  type: TransactionType!
  amountUsd: Decimal!
  paymentMethod: PaymentMethod!
  status: TransactionStatus!
  externalRef: String
  metadata: JSON
  createdAt: DateTime!
  updatedAt: DateTime!
}

type TopUpQRCode {
  qrCodeUrl: String!              # URL ảnh QR VietQR
  bankAccount: String!            # Số tài khoản ACB
  bankName: String!
  memo: String!                   # Nội dung chuyển khoản (mã định danh seller)
  amountUsd: Decimal!
  expiresAt: DateTime!            # QR hết hạn sau 30 phút
}
```

### Queries

```graphql
type Query {
  myWallet: WalletAccount! @auth

  myWalletTransactions(
    filter: WalletTransactionFilter
    pagination: PaginationInput
  ): WalletTransactionConnection! @auth

  myPaymentTransactions(
    pagination: PaginationInput
  ): PaymentTransactionConnection! @auth

  # Admin
  walletAccounts(pagination: PaginationInput): WalletAccountConnection! @auth @hasRole(role: ADMIN)
}
```

### Mutations

```graphql
type Mutation {
  # Tạo QR code nạp tiền qua ACB VietQR
  createTopUpQRCode(amountUsd: Decimal!): TopUpQRCode! @auth

  # Nạp tiền qua Stripe (tạo payment intent)
  createStripeTopUp(amountUsd: Decimal!): StripePaymentIntent! @auth

  # Nạp tiền qua PayPal
  createPayPalTopUp(amountUsd: Decimal!): PayPalOrder! @auth

  # Xác nhận PayPal sau khi user approve
  confirmPayPalTopUp(paypalOrderId: String!): PaymentTransaction! @auth

  # Admin: điều chỉnh số dư thủ công (audit log)
  adjustWalletBalance(
    userId: UUID!
    amountUsd: Decimal!
    reason: String!
  ): WalletTransaction! @auth @hasRole(role: ADMIN)
}

type StripePaymentIntent {
  clientSecret: String!
  paymentIntentId: String!
  amountUsd: Decimal!
}

type PayPalOrder {
  orderId: String!
  approvalUrl: String!
  amountUsd: Decimal!
}
```

### Input Types

```graphql
input WalletTransactionFilter {
  type: WalletMovementType
  dateFrom: DateTime
  dateTo: DateTime
}
```

---

## 9. Domain: Stores & Integrations

### Types

```graphql
type Store {
  id: ID!
  user: User!
  platform: PlatformType!
  shopUrl: String!
  isActive: Boolean!
  lastSyncedAt: DateTime
  createdAt: DateTime!
  updatedAt: DateTime!
  # api_key_encrypted KHÔNG expose qua API
}

type StoreOAuthUrl {
  authorizationUrl: String!   # URL redirect sang Shopify/TikTok OAuth
  state: String!              # CSRF token
}

type SyncResult {
  syncedOrders: Int!
  failedOrders: Int!
  errors: [String!]!
}

type ShippingRate {
  method: ShippingMethod!
  priceUsd: Decimal!
  estimatedDays: Int!
  carrier: String
}
```

### Queries

```graphql
type Query {
  myStores: [Store!]! @auth
  store(id: ID!): Store @auth

  # Tính phí ship theo địa chỉ
  shippingRates(
    country: String!
    weightGrams: Int
  ): [ShippingRate!]!
}
```

### Mutations

```graphql
type Mutation {
  # Bước 1: Lấy OAuth URL (Shopify, TikTok)
  getStoreOAuthUrl(platform: PlatformType!): StoreOAuthUrl! @auth

  # Bước 2: Callback sau OAuth — lưu store
  connectStoreOAuth(
    platform: PlatformType!
    code: String!
    state: String!
  ): Store! @auth

  # Kết nối bằng API Key (Amazon, WooCommerce)
  connectStoreApiKey(input: ConnectStoreApiKeyInput!): Store! @auth

  disconnectStore(storeId: ID!): Boolean! @auth

  # Sync thủ công
  syncStore(storeId: ID!): SyncResult! @auth

  # Cập nhật webhook secret
  rotateWebhookSecret(storeId: ID!): Store! @auth
}
```

### Input Types

```graphql
input ConnectStoreApiKeyInput {
  platform: PlatformType!
  shopUrl: String!
  apiKey: String!
  apiSecret: String
}
```

---

## 10. Domain: Content (Blog, CMS)

### Types

```graphql
type BlogPost {
  id: ID!
  slug: String!
  title: String!
  content: String!
  excerpt: String
  author: User!
  tags: [String!]!
  thumbnailUrl: String
  publishedAt: DateTime
  isDraft: Boolean!           # computed: publishedAt IS NULL
  createdAt: DateTime!
  updatedAt: DateTime!
}

type ContactMessage {
  id: ID!
  name: String!
  email: String!
  subject: String
  message: String!
  isRead: Boolean!
  createdAt: DateTime!
}
```

### Queries

```graphql
type Query {
  # Public
  blogPosts(
    filter: BlogPostFilter
    pagination: PaginationInput
  ): BlogPostConnection!

  blogPost(slug: String!): BlogPost

  blogTags: [String!]!

  # Admin
  allBlogPosts(
    filter: BlogPostFilter
    pagination: PaginationInput
  ): BlogPostConnection! @auth @hasRole(role: ADMIN)

  contactMessages(
    onlyUnread: Boolean
    pagination: PaginationInput
  ): ContactMessageConnection! @auth @hasRole(role: ADMIN)
}
```

### Mutations

```graphql
type Mutation {
  # Public
  subscribeNewsletter(email: String!): Boolean!
  unsubscribeNewsletter(email: String!): Boolean!
  submitContact(input: ContactInput!): Boolean!

  # Admin: Blog CMS
  createBlogPost(input: BlogPostInput!): BlogPost! @auth @hasRole(role: ADMIN)
  updateBlogPost(id: ID!, input: BlogPostInput!): BlogPost! @auth @hasRole(role: ADMIN)
  publishBlogPost(id: ID!): BlogPost! @auth @hasRole(role: ADMIN)
  unpublishBlogPost(id: ID!): BlogPost! @auth @hasRole(role: ADMIN)
  deleteBlogPost(id: ID!): Boolean! @auth @hasRole(role: ADMIN)

  # Admin: Contact
  markContactRead(id: ID!): ContactMessage! @auth @hasRole(role: ADMIN)
}
```

### Input Types

```graphql
input BlogPostFilter {
  tags: [String!]
  search: String
  publishedOnly: Boolean = true
}

input BlogPostInput {
  slug: String
  title: String!
  content: String!
  excerpt: String
  tags: [String!]
  thumbnailUrl: String
  publishedAt: DateTime       # null = draft
}

input ContactInput {
  name: String!
  email: String!
  subject: String
  message: String!
}
```

---

## 11. Subscriptions (Realtime)

Dùng cho Seller Dashboard — cập nhật realtime không cần polling.

```graphql
type Subscription {
  # Cập nhật trạng thái đơn hàng realtime
  orderStatusUpdated(orderId: UUID!): Order! @auth

  # Thông báo khi design được duyệt/từ chối
  designReviewed(designId: UUID!): Design! @auth

  # Cập nhật số dư ví realtime (sau khi nạp tiền thành công)
  walletBalanceUpdated: WalletAccount! @auth

  # Admin: đơn hàng mới từ bất kỳ seller
  newOrderCreated: Order! @auth @hasRole(role: ADMIN)
}
```

> Transport: **WebSocket** (graphql-ws protocol) hoặc **Server-Sent Events** (SSE) tùy stack.

---

## 12. Webhooks (External → Server)

Các webhook này là **HTTP POST endpoints** (không phải GraphQL), nhận dữ liệu từ bên ngoài.

| Endpoint | Source | Mô tả |
|---------|--------|-------|
| `POST /webhooks/shopify` | Shopify | Đơn hàng mới, cập nhật đơn |
| `POST /webhooks/amazon` | Amazon SP-API | Đơn hàng mới |
| `POST /webhooks/tiktok` | TikTok Shop | Đơn hàng mới |
| `POST /webhooks/stripe` | Stripe | Payment confirmed, refund |
| `POST /webhooks/paypal` | PayPal | Payment confirmed |
| `POST /webhooks/acb` | ACB Bank | Biến động số dư (top-up) |

### Bảo mật Webhook

| Source | Cơ chế xác thực |
|--------|----------------|
| Shopify | HMAC-SHA256 header `X-Shopify-Hmac-Sha256` |
| Stripe | Stripe-Signature header |
| PayPal | Verify qua PayPal SDK |
| ACB | IP whitelist + secret token |

---

## 13. Error Handling Convention

### Cấu trúc lỗi chuẩn

```graphql
type Error {
  code: String!       # Machine-readable: "INSUFFICIENT_BALANCE", "ORDER_NOT_CANCELLABLE"
  message: String!    # Human-readable (tiếng Anh)
  field: String       # Field gây lỗi (validation errors)
}
```

### Union Result Pattern (cho mutations quan trọng)

```graphql
union CreateOrderResult = Order | InsufficientBalanceError | ValidationError

type InsufficientBalanceError {
  code: String!
  message: String!
  currentBalance: Decimal!
  requiredAmount: Decimal!
}

type ValidationError {
  code: String!
  message: String!
  fieldErrors: [FieldError!]!
}

type FieldError {
  field: String!
  message: String!
}
```

### Error Codes chuẩn

| Code | HTTP equiv | Mô tả |
|------|-----------|-------|
| `UNAUTHENTICATED` | 401 | Chưa đăng nhập |
| `FORBIDDEN` | 403 | Không có quyền |
| `NOT_FOUND` | 404 | Resource không tồn tại |
| `VALIDATION_ERROR` | 422 | Input không hợp lệ |
| `INSUFFICIENT_BALANCE` | 402 | Ví không đủ tiền |
| `ORDER_NOT_CANCELLABLE` | 409 | Đơn không thể hủy |
| `DESIGN_NOT_APPROVED` | 409 | Design chưa được duyệt |
| `DUPLICATE_DESIGN_SKU` | 409 | Design SKU đã tồn tại |
| `STORE_ALREADY_CONNECTED` | 409 | Store đã kết nối |
| `INTERNAL_ERROR` | 500 | Lỗi server |

---

## 14. Pagination Convention

### Cursor-based Pagination (Relay spec)

```graphql
type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
  totalCount: Int!
}

# Generic Connection pattern
type ProductConnection {
  edges: [ProductEdge!]!
  pageInfo: PageInfo!
}

type ProductEdge {
  node: Product!
  cursor: String!
}

input PaginationInput {
  first: Int          # lấy N items đầu (forward pagination)
  after: String       # cursor
  last: Int           # lấy N items cuối (backward pagination)
  before: String      # cursor
}
```

> Tất cả list queries đều dùng Connection pattern này. Default `first: 20`, max `first: 100`.

---

## 15. Rate Limiting & Security

| Rule | Giá trị |
|------|---------|
| Unauthenticated requests | 30 req/min per IP |
| Authenticated requests | 300 req/min per user |
| File upload (requestUploadUrl) | 20 req/min per user |
| Webhook endpoints | Không rate limit (whitelist IP) |
| Query depth limit | Max 10 levels |
| Query complexity limit | Max 1000 points |
| Introspection | Disabled trên Production |

### Persisted Queries (Production)

Trên production nên dùng **Automatic Persisted Queries (APQ)** để:
- Giảm bandwidth (gửi hash thay vì full query string)
- Ngăn arbitrary query injection
- Cache tốt hơn ở CDN layer
```
