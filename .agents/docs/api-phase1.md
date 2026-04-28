# API Design — Phase 1: MVP

> Mục tiêu: Hệ thống có thể nhận đơn và fulfill end-to-end
> Timeline: 8–12 tuần | Sprint 1–12

---

## Tổng quan Phase 1

Phase 1 bao gồm **9 domains** cốt lõi. Mỗi domain liệt kê đầy đủ:
- GraphQL types
- Queries (Q), Mutations (M), Subscriptions (S)
- Business rules & validation
- Liên kết DB table

---

## DOMAIN 1 — Authentication & RBAC

### DB Tables: `users`, `staff_permissions`, `user_subscriptions`

### Types

```graphql
type User {
  id: UUID!
  email: String!
  name: String!
  phone: String
  role: UserRole!                        # SELLER | ADMIN
  subscription: UserSubscription         # plan hiện tại
  createdAt: DateTime!
  updatedAt: DateTime!
}

type UserSubscription {
  id: ID!
  planType: String!                      # 'free', 'lenful_black', ...
  startedAt: DateTime!
  expiresAt: DateTime                    # NULL = lifetime
  isActive: Boolean!
  metadata: JSON
}

type StaffMember {
  id: ID!
  user: User!
  permissions: [StaffPermission!]!
  isActive: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type AuthPayload {
  accessToken: String!
  refreshToken: String!
  tokenType: String!                     # "root" | "staff"
  expiresAt: DateTime!
  user: User!
}
```

### Queries

```graphql
me: User! @auth
myStaff(filter: StaffFilter, pagination: PaginationInput): StaffConnection! @auth
users(filter: UserFilter, pagination: PaginationInput): UserConnection! @auth @hasRole(role: ADMIN)
user(id: UUID!): User @auth @hasRole(role: ADMIN)
```

### Mutations

```graphql
# Auth
login(input: LoginInput!): AuthPayload!
register(input: RegisterInput!): AuthPayload!
logout: Boolean! @auth
forgotPassword(email: String!): Boolean!
resetPassword(input: ResetPasswordInput!): Boolean!
refreshToken(token: String!): AuthPayload!

# Profile
updateProfile(input: UpdateProfileInput!): User! @auth
changePassword(input: ChangePasswordInput!): Boolean! @auth

# Staff
inviteStaff(input: InviteStaffInput!): StaffMember! @auth @hasRole(role: SELLER)
updateStaffPermissions(staffId: ID!, permissions: [StaffPermission!]!): StaffMember! @auth @hasRole(role: SELLER)
revokeStaff(staffId: ID!): StaffMember! @auth @hasRole(role: SELLER)
reactivateStaff(staffId: ID!): StaffMember! @auth @hasRole(role: SELLER)
```

### Business Rules
- `refreshToken` mutation nhận refresh token (lưu httpOnly cookie), trả về access token mới
- Invite staff: nếu email chưa tồn tại → tạo user mới với role SELLER, gửi email set password
- Staff bị revoke: `is_active = false`, không xóa bản ghi
- JWT access token TTL: 1 giờ | Refresh token TTL: 30 ngày

---

## DOMAIN 2 — Product Catalog

### DB Tables: `products`, `product_variants`, `product_images`, `collections`, `product_collections`, `product_tags`, `product_related`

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
  designType: DesignType!                # DTG | EMB | TWO_D | THREE_D
  fulfillmentLocation: String
  isActive: Boolean!
  images: [ProductImage!]!
  variants: [ProductVariant!]!
  collections: [Collection!]!
  tags: [String!]!
  relatedProducts(limit: Int = 4): [Product!]!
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

### Queries (Public — không cần auth)

```graphql
products(filter: ProductFilter, pagination: PaginationInput): ProductConnection!
product(slug: String!): Product
productBySku(sku: String!): ProductVariant          # Search SKU feature
collections(onlyActive: Boolean = true): [Collection!]!
collection(slug: String!): Collection
productTags: [String!]!
```

### Mutations (Admin only)

```graphql
createProduct(input: CreateProductInput!): Product! @auth @hasRole(role: ADMIN)
updateProduct(id: ID!, input: UpdateProductInput!): Product! @auth @hasRole(role: ADMIN)
deleteProduct(id: ID!): Boolean! @auth @hasRole(role: ADMIN)

addProductVariant(productId: ID!, input: ProductVariantInput!): ProductVariant! @auth @hasRole(role: ADMIN)
updateProductVariant(id: ID!, input: ProductVariantInput!): ProductVariant! @auth @hasRole(role: ADMIN)
deleteProductVariant(id: ID!): Boolean! @auth @hasRole(role: ADMIN)

uploadProductImage(productId: ID!, file: Upload!): ProductImage! @auth @hasRole(role: ADMIN)
deleteProductImage(id: ID!): Boolean! @auth @hasRole(role: ADMIN)
reorderProductImages(productId: ID!, imageIds: [ID!]!): [ProductImage!]! @auth @hasRole(role: ADMIN)

createCollection(input: CollectionInput!): Collection! @auth @hasRole(role: ADMIN)
updateCollection(id: ID!, input: CollectionInput!): Collection! @auth @hasRole(role: ADMIN)
deleteCollection(id: ID!): Boolean! @auth @hasRole(role: ADMIN)

addProductToCollection(productId: ID!, collectionId: ID!): Boolean! @auth @hasRole(role: ADMIN)
removeProductFromCollection(productId: ID!, collectionId: ID!): Boolean! @auth @hasRole(role: ADMIN)

setProductTags(productId: ID!, tags: [String!]!): Product! @auth @hasRole(role: ADMIN)

# People Also View
setRelatedProducts(productId: ID!, relatedProductIds: [ID!]!): Product! @auth @hasRole(role: ADMIN)
```

### Input Types

```graphql
input ProductFilter {
  collectionSlug: String
  tags: [String!]
  designType: DesignType
  fulfillmentLocation: String
  isActive: Boolean
  search: String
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

## DOMAIN 3 — Design Library

### DB Tables: `designs`, `design_versions`, `design_files`

### Types

```graphql
type Design {
  id: UUID!
  user: User!
  designSku: String!
  product: Product!
  status: DesignStatus!                  # PENDING_REVIEW | APPROVED | REJECTED
  currentVersion: Int!
  reviewerNote: String
  reviewedAt: DateTime
  reviewedBy: User
  deletedAt: DateTime
  createdAt: DateTime!
  updatedAt: DateTime!
  versions: [DesignVersion!]!
  currentFiles: [DesignFile!]!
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
  fileType: DesignFileType!              # MOCKUP | DESIGN | EMB | BLUEPRINT
  fileUrl: String!
  fileSizeBytes: Int
  mimeType: String
  createdAt: DateTime!
}

type UploadPresignedUrl {
  uploadUrl: String!                     # S3 pre-signed PUT URL (TTL 15 phút)
  s3Key: String!
  expiresAt: DateTime!
}
```

### Queries

```graphql
myDesigns(filter: DesignFilter, pagination: PaginationInput): DesignConnection! @auth
design(id: UUID!): Design @auth
pendingDesigns(pagination: PaginationInput): DesignConnection! @auth @hasRole(role: ADMIN)
allDesigns(filter: DesignFilter, pagination: PaginationInput): DesignConnection! @auth @hasRole(role: ADMIN)
```

### Mutations

```graphql
# Bước 1: Lấy pre-signed URL để upload lên S3
requestUploadUrl(input: UploadUrlInput!): UploadPresignedUrl! @auth

# Bước 2: Sau khi upload xong, tạo design với S3 keys
createDesign(input: CreateDesignInput!): Design! @auth

# Resubmit sau rejected → tạo version mới
resubmitDesign(id: UUID!, input: ResubmitDesignInput!): Design! @auth

# Soft delete
deleteDesign(id: UUID!): Boolean! @auth

# Admin: duyệt / từ chối
reviewDesign(id: UUID!, input: ReviewDesignInput!): Design! @auth @hasRole(role: ADMIN)

# Admin: bulk review
bulkReviewDesigns(ids: [UUID!]!, status: DesignStatus!, reviewerNote: String): BulkResult! @auth @hasRole(role: ADMIN)
```

### Subscriptions

```graphql
designReviewed(designId: UUID!): Design! @auth
```

### Input Types

```graphql
input UploadUrlInput {
  filename: String!
  mimeType: String!
  fileType: DesignFileType!
}

input DesignFileInput {
  s3Key: String!
  fileType: DesignFileType!
  fileSizeBytes: Int
  mimeType: String
}

input CreateDesignInput {
  designSku: String!
  productId: ID!
  files: [DesignFileInput!]!             # bắt buộc ít nhất 1 DESIGN + 1 MOCKUP
}

input ResubmitDesignInput {
  files: [DesignFileInput!]!
  note: String
}

input ReviewDesignInput {
  status: DesignStatus!                  # chỉ APPROVED hoặc REJECTED
  reviewerNote: String
}

input DesignFilter {
  status: DesignStatus
  productId: ID
  search: String
  includeDeleted: Boolean                # admin only
}
```

### Business Rules
- `createDesign`: validate `designSku` unique, bắt buộc có ít nhất 1 file type DESIGN và 1 MOCKUP
- `resubmitDesign`: chỉ được khi status = REJECTED, tăng `current_version` + 1
- `reviewDesign`: chỉ admin, không thể review design đã APPROVED
- S3 pre-signed URL TTL: 15 phút, chỉ cho phép PUT method

---

## DOMAIN 4 — Orders

### DB Tables: `orders`, `order_line_items`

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
  canCancel: Boolean!                    # computed: status == PENDING
  disputeDeadline: DateTime              # computed: deliveredAt + 15 business days
}

type OrderLineItem {
  id: ID!
  order: Order!
  productVariant: ProductVariant!
  design: Design                         # nullable (soft delete safe)
  designSkuSnapshot: String
  designFileUrlSnapshot: String
  quantity: Int!
  unitPriceUsd: Decimal!
  subtotalUsd: Decimal!                  # computed: quantity * unitPriceUsd
}

type OrderPreview {
  lineItems: [PreviewLineItem!]!
  baseCostUsd: Decimal!
  shippingFeeUsd: Decimal!
  taxUsd: Decimal!
  totalUsd: Decimal!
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

type ImportOrdersResult {
  imported: Int!
  failed: Int!
  errors: [ImportError!]!
}

type ImportError {
  row: Int!
  field: String
  message: String!
}

union CreateOrderResult = Order | InsufficientBalanceError | ValidationError
```

### Queries

```graphql
myOrders(filter: OrderFilter, pagination: PaginationInput): OrderConnection! @auth
order(id: UUID!): Order @auth

# Public — không cần auth
previewOrder(input: PreviewOrderInput!): OrderPreview!
trackOrder(trackingNumber: String!): [TrackingEvent!]!

# Admin
orders(filter: AdminOrderFilter, pagination: PaginationInput): OrderConnection! @auth @hasRole(role: ADMIN)
```

### Mutations

```graphql
createOrder(input: CreateOrderInput!): CreateOrderResult! @auth
payOrder(orderId: UUID!): Order! @auth
cancelOrder(orderId: UUID!, reason: String): Order! @auth
updateOrderAddress(orderId: UUID!, shippingAddress: AddressInput!): Order! @auth
importOrders(file: Upload!): ImportOrdersResult! @auth

# Admin
updateOrderStatus(orderId: UUID!, status: OrderStatus!, note: String): Order! @auth @hasRole(role: ADMIN)
updateOrderTracking(orderId: UUID!, trackingNumber: String!, carrier: String!): Order! @auth @hasRole(role: ADMIN)
bulkUpdateOrderStatus(ids: [UUID!]!, status: OrderStatus!): BulkResult! @auth @hasRole(role: ADMIN)
bulkCancelOrders(ids: [UUID!]!, reason: String): BulkResult! @auth @hasRole(role: ADMIN)
```

### Subscriptions

```graphql
orderStatusUpdated(orderId: UUID!): Order! @auth
newOrderCreated: Order! @auth @hasRole(role: ADMIN)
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

input OrderFilter {
  status: OrderStatus
  paymentStatus: PaymentStatus
  storeId: ID
  dateFrom: DateTime
  dateTo: DateTime
  search: String                         # order ID, tracking number, external ID
}

input AdminOrderFilter {
  userId: UUID
  status: OrderStatus
  paymentStatus: PaymentStatus
  storeId: ID
  dateFrom: DateTime
  dateTo: DateTime
  search: String
}
```

### Business Rules
- `createOrder`: design phải có status = APPROVED, variant phải IN_STOCK
- `payOrder`: kiểm tra `balance_available >= total_usd`, nếu không → `InsufficientBalanceError`
- `cancelOrder`: chỉ được khi status = PENDING, sau PROCESSING không thể hủy
- `updateOrderAddress`: chỉ được khi status = PENDING
- Import CSV: validate từng row, lỗi không dừng toàn bộ batch

---

## DOMAIN 5 — Wallet & Payments

### DB Tables: `wallet_accounts`, `wallet_transactions`, `payment_transactions`

### Types

```graphql
type WalletAccount {
  id: UUID!
  user: User!
  balanceUsd: Decimal!
  balanceHoldUsd: Decimal!
  balanceAvailableUsd: Decimal!          # computed: balance - hold
  limitDebitUsd: Decimal!
  updatedAt: DateTime!
  transactions(pagination: PaginationInput): WalletTransactionConnection!
}

type WalletTransaction {
  id: UUID!
  wallet: WalletAccount!
  paymentTransaction: PaymentTransaction
  order: Order
  amountUsd: Decimal!                    # dương = credit, âm = debit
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
  qrCodeUrl: String!
  bankAccount: String!
  bankName: String!
  memo: String!                          # mã định danh seller — dùng để match webhook
  amountUsd: Decimal!
  expiresAt: DateTime!                   # QR hết hạn sau 30 phút
}

type StripePaymentIntent {
  clientSecret: String!
  paymentIntentId: String!
  amountUsd: Decimal!
}
```

### Queries

```graphql
myWallet: WalletAccount! @auth
myWalletTransactions(filter: WalletTxnFilter, pagination: PaginationInput): WalletTransactionConnection! @auth
myPaymentTransactions(pagination: PaginationInput): PaymentTransactionConnection! @auth

# Admin
walletAccounts(pagination: PaginationInput): WalletAccountConnection! @auth @hasRole(role: ADMIN)
walletAccount(userId: UUID!): WalletAccount @auth @hasRole(role: ADMIN)
```

### Mutations

```graphql
# Top-up
createTopUpQRCode(amountUsd: Decimal!): TopUpQRCode! @auth
createStripeTopUp(amountUsd: Decimal!): StripePaymentIntent! @auth

# Admin: điều chỉnh số dư thủ công (có audit)
adjustWalletBalance(userId: UUID!, amountUsd: Decimal!, reason: String!): WalletTransaction! @auth @hasRole(role: ADMIN)
```

### Subscriptions

```graphql
walletBalanceUpdated: WalletAccount! @auth
```

### Input Types

```graphql
input WalletTxnFilter {
  type: WalletMovementType
  dateFrom: DateTime
  dateTo: DateTime
}
```

### Business Rules
- `createTopUpQRCode`: sinh `memo` = `LF-{userId-prefix}-{timestamp}` để match webhook
- ACB Webhook: verify IP whitelist + secret token, idempotency check qua `external_ref`
- Stripe Webhook: verify `Stripe-Signature` header
- `adjustWalletBalance`: ghi audit log, không được dùng để bypass `limit_debit`

---

## DOMAIN 6 — Stores & Integrations (Phase 1: Shopify)

### DB Tables: `stores`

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
}

type StoreOAuthUrl {
  authorizationUrl: String!
  state: String!                         # CSRF token, lưu session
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
myStores: [Store!]! @auth
store(id: ID!): Store @auth
shippingRates(country: String!, weightGrams: Int): [ShippingRate!]!
```

### Mutations

```graphql
# Shopify OAuth flow
getStoreOAuthUrl(platform: PlatformType!): StoreOAuthUrl! @auth
connectStoreOAuth(platform: PlatformType!, code: String!, state: String!): Store! @auth

# Manual / API Key (Amazon, WooCommerce)
connectStoreApiKey(input: ConnectStoreApiKeyInput!): Store! @auth

disconnectStore(storeId: ID!): Boolean! @auth
syncStore(storeId: ID!): SyncResult! @auth
rotateWebhookSecret(storeId: ID!): Store! @auth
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

### Business Rules
- OAuth `state` phải match session để chống CSRF
- Shopify Webhook verify: `HMAC-SHA256(webhook_secret, raw_body)` == `X-Shopify-Hmac-Sha256`
- `disconnectStore`: set `is_active = false`, không xóa — đơn hàng cũ vẫn giữ `store_id`
- `syncStore`: pull orders từ Shopify API, tạo đơn PENDING cho đơn chưa có trong hệ thống

---

## DOMAIN 7 — Notifications

### DB Tables: `notifications`

### Types

```graphql
type Notification {
  id: UUID!
  user: User!
  type: NotificationType!
  title: String!
  body: String!
  isRead: Boolean!
  metadata: JSON                         # {orderId, designId, ...} để deep link
  createdAt: DateTime!
}
```

### Queries

```graphql
myNotifications(onlyUnread: Boolean, pagination: PaginationInput): NotificationConnection! @auth
unreadNotificationCount: Int! @auth
```

### Mutations

```graphql
markNotificationRead(id: UUID!): Notification! @auth
markAllNotificationsRead: Int! @auth     # trả về số lượng đã mark
```

### Subscriptions

```graphql
newNotification: Notification! @auth
```

### Business Rules
- Notification được tạo tự động bởi background jobs (không có mutation tạo thủ công từ client)
- Admin có thể broadcast `SYSTEM_ANNOUNCEMENT` và `HOLIDAY_NOTICE` tới tất cả users
- Notification không bao giờ bị xóa, chỉ mark read

---

## DOMAIN 8 — Disputes

### DB Tables: `disputes`

### Types

```graphql
type Dispute {
  id: UUID!
  order: Order!
  reason: DisputeReason!
  description: String!
  evidenceUrls: [String!]!
  status: DisputeStatus!                 # OPEN | UNDER_REVIEW | RESOLVED | REJECTED
  resolution: DisputeResolution          # REFUNDED | RESENT | NO_ACTION
  resolvedAt: DateTime
  resolvedBy: User
  adminNote: String
  createdAt: DateTime!
  updatedAt: DateTime!
}
```

### Queries

```graphql
myDisputes(pagination: PaginationInput): DisputeConnection! @auth
dispute(id: UUID!): Dispute @auth
disputes(filter: DisputeFilter, pagination: PaginationInput): DisputeConnection! @auth @hasRole(role: ADMIN)
```

### Mutations

```graphql
# Seller tạo khiếu nại
createDispute(orderId: UUID!, input: CreateDisputeInput!): Dispute! @auth

# Admin xử lý
updateDisputeStatus(id: UUID!, status: DisputeStatus!, note: String): Dispute! @auth @hasRole(role: ADMIN)
resolveDispute(id: UUID!, resolution: DisputeResolution!, note: String): Dispute! @auth @hasRole(role: ADMIN)
```

### Subscriptions

```graphql
disputeStatusUpdated(disputeId: UUID!): Dispute! @auth
```

### Input Types

```graphql
input CreateDisputeInput {
  reason: DisputeReason!
  description: String!
  evidenceUrls: [String!]!               # S3 URLs của ảnh bằng chứng
}

input DisputeFilter {
  status: DisputeStatus
  resolution: DisputeResolution
  dateFrom: DateTime
  dateTo: DateTime
}
```

### Business Rules
- Chỉ tạo dispute khi order status = DELIVERED
- Deadline: `deliveredAt + 15 business days` — sau đó không tạo được
- Mỗi order chỉ có 1 dispute active tại 1 thời điểm
- Khi resolve = REFUNDED: tự động tạo wallet credit transaction
- Khi resolve = RESENT: tạo order mới với status PROCESSING

---

## DOMAIN 9 — Content (Blog, Newsletter, Contact)

### DB Tables: `blog_posts`, `newsletter_subscribers`, `contact_messages`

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
  isDraft: Boolean!                      # computed: publishedAt IS NULL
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
# Public
blogPosts(filter: BlogPostFilter, pagination: PaginationInput): BlogPostConnection!
blogPost(slug: String!): BlogPost
blogTags: [String!]!

# Admin
allBlogPosts(filter: BlogPostFilter, pagination: PaginationInput): BlogPostConnection! @auth @hasRole(role: ADMIN)
contactMessages(onlyUnread: Boolean, pagination: PaginationInput): ContactMessageConnection! @auth @hasRole(role: ADMIN)
```

### Mutations

```graphql
# Public
subscribeNewsletter(email: String!): Boolean!
unsubscribeNewsletter(email: String!): Boolean!
submitContact(input: ContactInput!): Boolean!

# Admin CMS
createBlogPost(input: BlogPostInput!): BlogPost! @auth @hasRole(role: ADMIN)
updateBlogPost(id: ID!, input: BlogPostInput!): BlogPost! @auth @hasRole(role: ADMIN)
publishBlogPost(id: ID!): BlogPost! @auth @hasRole(role: ADMIN)
unpublishBlogPost(id: ID!): BlogPost! @auth @hasRole(role: ADMIN)
deleteBlogPost(id: ID!): Boolean! @auth @hasRole(role: ADMIN)
markContactRead(id: ID!): ContactMessage! @auth @hasRole(role: ADMIN)
```

### Input Types

```graphql
input BlogPostFilter {
  tags: [String!]
  search: String
  publishedOnly: Boolean
}

input BlogPostInput {
  slug: String
  title: String!
  content: String!
  excerpt: String
  tags: [String!]
  thumbnailUrl: String
  publishedAt: DateTime
}

input ContactInput {
  name: String!
  email: String!
  subject: String
  message: String!
}
```

---

## Tổng kết Phase 1

| Domain | Queries | Mutations | Subscriptions |
|--------|---------|-----------|---------------|
| Auth & Users | 4 | 11 | 0 |
| Product Catalog | 6 | 14 | 0 |
| Design Library | 4 | 6 | 1 |
| Orders | 5 | 8 | 2 |
| Wallet & Payments | 5 | 3 | 1 |
| Stores | 3 | 6 | 0 |
| Notifications | 2 | 2 | 1 |
| Disputes | 3 | 3 | 1 |
| Content | 5 | 8 | 0 |
| **Tổng** | **37** | **61** | **6** |
