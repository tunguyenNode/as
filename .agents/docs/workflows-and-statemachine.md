# Luồng Hoạt động & State Machine

---

## 5. Luồng Hoạt động Chi tiết

### 5.1 Luồng Xác thực (Authentication)

```
1. User nhập email + password
2. POST /api/auth/login → trả về {access_token, user, expires, token_type}
3. Client lưu vào localStorage:
   - lenful_seller._access_token = JWT
   - lenful_seller._user = user JSON
   - lenful_seller._expires = thời gian hết hạn
   - lenful_seller._token_type = "root" | "staff"
4. Mọi API request tiếp theo đính kèm Bearer token trong header
5. Khi token hết hạn → redirect về /login
```

**RBAC Check:**
- `token_type === "root"` → Seller, toàn quyền
- `token_type !== "root"` → Staff, kiểm tra permissions list trước mỗi action

---

### 5.2 Luồng Quản lý Thiết kế (Design Library)

```
1. Seller chọn Base Product (VD: T-Shirt)
2. Hệ thống load design-config của Product (DTG/EMB/2D/3D)
3. Mở giao diện upload:
   a. Upload Design File (PNG/JPG, CMYK)
   b. Upload Mockup File
4. Browser upload trực tiếp lên AWS S3:
   - Bucket: lenful-seller
   - Region: ap-southeast-1
   - Auth: Cognito Identity Pool (bản clone dùng Pre-signed URL)
5. Nhận S3 URLs → gọi Design API lưu vào DB
6. Seller nhập design_sku (mã duy nhất)
7. Hệ thống/Admin duyệt (1-3 ngày):
   - APPROVED → sẵn sàng đặt hàng
   - REJECTED → Seller chỉnh sửa và resubmit
```

---

### 5.3 Luồng Giỏ hàng & Tính phí (Cart & Order Preview)

```
1. Seller chọn Base Product + Design SKU + Variant (Size/Màu) + Số lượng
2. "Add to Cart" → lưu vào localStorage._order
3. Mỗi khi giỏ thay đổi → gọi POST /order/preview:
   Payload: {line_items, shipping_address, shipping_method}
   Response: {base_cost, shipping_fee, tax, total}
4. Hiển thị tổng phí realtime cho Seller
5. Seller điền Shipping Address → Preview cập nhật lại
6. Seller chọn Shipping Method → Preview cập nhật lại
```

---

### 5.4 Luồng Tạo Đơn & Thanh toán

```
1. Seller submit giỏ hàng:
   POST /order (v3) → tạo đơn trạng thái PENDING + UNPAID
2. Thanh toán:
   - Kiểm tra balance_available trong Ví
   - Nếu đủ: POST /order/payment (v4) → trừ ví, cập nhật PAID
   - Nếu không đủ: yêu cầu nạp thêm tiền
3. Đơn chuyển sang PROCESSING → bắt đầu in ấn
4. Không thể cancel sau bước này
```

---

### 5.5 Luồng Nạp tiền Ví (Top-up)

```
1. Seller vào /finance/wallet → chọn "Nạp tiền"
2. Nhập số tiền → POST /acb-qrcode
3. Backend sinh mã VietQR với:
   - Số tài khoản ACB của Lenful
   - Nội dung chuyển khoản = mã định danh Seller
4. Seller quét QR bằng App ngân hàng → chuyển khoản
5. ACB gửi Webhook về Backend Lenful
6. Backend xác nhận → cộng tiền vào ví + tạo Transaction record (Money In)
```

---

### 5.6 Luồng Tích hợp Store

```
1. Seller vào /stores → chọn nền tảng (Shopify/WooCommerce/TikTok)
2. Thực hiện OAuth 2.0 hoặc nhập API Key/Secret
3. Lenful thiết lập Webhook trên store của Seller
4. Khi có đơn mới trên Shopify:
   Webhook → Lenful tạo đơn PENDING tự động
5. Khi đơn được ship:
   Lenful cập nhật Tracking Number ngược lại Shopify
```

---

### 5.7 Luồng Public (Khách vãng lai)

```
Browse Catalog:
lenful.com/collections/all
    → Filter (Collections / Tags / Fulfillment location)
    → Product Card → /products/{slug}
    → Xem: Product Info / Shipping / Note tabs
    → Add to Cart → /cart → /checkouts

Search SKU:
lenful.com/page/search-sku
    → Nhập SKU code → Xem thông tin sản phẩm

Liên hệ:
lenful.com/contact-us
    → Form (Name, Email, Message) → Gửi → email support@lenful.com
```

---

## 6. State Machine Đơn hàng

### 6.1 Vòng đời chính

```
[Seller tạo đơn / Store sync]
         │
         ▼
    ┌─────────┐    Cancel (Seller/Admin)    ┌────────────┐
    │ PENDING │ ─────────────────────────► │ CANCELLED  │
    └─────────┘                            └────────────┘
         │
         │ Thanh toán thành công
         ▼
    ┌────────────┐    Không thể cancel sau điểm này
    │ PROCESSING │
    └────────────┘
         │
         │ In ấn hoàn tất (2-7 business days)
         ▼
    ┌─────────┐
    │ PRINTED │
    └─────────┘
         │
         │ Bàn giao cho Carrier
         ▼
    ┌──────────┐    Tracking number issued + Email notification
    │ SHIPPING │
    └──────────┘
         │
         │ Giao thành công
         ▼
    ┌───────────┐
    │ DELIVERED │
    └───────────┘
         │
         │ Khiếu nại trong 15 ngày làm việc
         ▼
    ┌──────────┐    Xét duyệt    ┌──────────┐    ┌─────────┐
    │ DISPUTED │ ──────────────► │ REFUNDED │ OR │ RESENT  │
    └──────────┘                 └──────────┘    └─────────┘
```

### 6.2 Điều kiện đặc biệt

| Tình huống | Hành vi |
|-----------|---------|
| Tracking không cập nhật > 20 ngày làm việc | Eligible for refund/resend |
| Delivered > 25 ngày (standard) / 15 ngày (express) | Eligible for refund/resend |
| Marked "Delivered" nhưng buyer không nhận | Lenful hỗ trợ liên hệ carrier, KHÔNG tự động refund |
| Khiếu nại sau 15 ngày làm việc | Không được chấp nhận |

### 6.3 State Machine: Design Review

```
[Seller upload design + mockup]
         │
         ▼
    [LENFUL REVIEW]  1-3 ngày
         │
    ┌────┴────┐
    │         │
    ▼         ▼
[APPROVED] [REJECTED]
    │         │
    ▼         │ Seller chỉnh sửa
[PRODUCTION]  └──────────────►
```

---

## 7. Edge Cases & Error Handling

| Tình huống | Hành vi hệ thống |
|-----------|----------------|
| `/login`, `/register` trên `lenful.com` | Trả về 404 — redirect sang seller.lenful.com |
| Địa chỉ ship sai | Không refund nếu do seller/buyer cung cấp sai |
| Buyer đổi địa chỉ trực tiếp với DHL/FedEx | Phí phát sinh tính vào seller |
| Màu sắc chênh lệch nhỏ | Không được refund |
| Artwork không dùng CMYK | In theo file cung cấp, Lenful không chịu trách nhiệm |
| Mockup không khớp artwork | Không được refund |
| Gửi đến PO Box / APO | Hỗ trợ nhưng tracking ngừng sau khi vào hệ thống quân sự |
| Đơn hàng giao đến HI, AK, PR | Không khuyến khích, thời gian không đảm bảo |
| Stocking quá 1 tháng | Tính phí thêm hoặc ship về địa chỉ seller |
| Wallet không đủ tiền | Yêu cầu nạp thêm, không tự động debit quá limit_debit |

---

## 8. Background Jobs

| Job | Trigger | Tần suất |
|-----|---------|---------|
| Order Sync Worker | Webhook từ Shopify/Amazon | Real-time |
| Email Notification Worker | Event: order status change | Real-time (queue) |
| Tracking Update Worker | Cron poll từ carrier APIs | Mỗi 4-6 giờ |
| Design Review Notification | Event: approved/rejected | Real-time (queue) |
| Newsletter Email Worker | Manual / Cron | Theo lịch |
| Stale Stock Checker | Cron | Hàng ngày |
| Payment Verification Worker | Webhook từ Stripe/Paypal | Real-time |
| Report Generation Worker | Cron hoặc manual | Hàng tuần/tháng |
