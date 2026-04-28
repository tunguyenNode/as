# Seller Dashboard UX — seller.lenful.com

> UX Flows & Wireframe Specs | 2026-04-27

---

## Design Principles

1. **Workflow-first** — common tasks reachable in ≤ 2 clicks
2. **Data-dense but not cluttered** — tables, not cards, for lists
3. **Status always visible** — order status, wallet balance, pending designs
4. **Minimal modals** — prefer inline actions or dedicated pages

---

## Layout

```
┌──────────────────────────────────────────────────────────┐
│  TOPBAR: [Hamburger] Logo    [🔔 3] [Avatar ▼]           │
├────────────┬─────────────────────────────────────────────┤
│  SIDEBAR   │  PAGE CONTENT                               │
│  (240px)   │                                             │
│            │                                             │
│  Dashboard │                                             │
│  Đơn hàng  │                                             │
│  Thiết kế  │                                             │
│  Sản phẩm  │                                             │
│  Cửa hàng  │                                             │
│  Ví tiền   │                                             │
│  ─────     │                                             │
│  Analytics │                                             │
│  Khách hàng│                                             │
│  Tranh chấp│                                             │
│  ─────     │                                             │
│  Cài đặt   │                                             │
│            │                                             │
│  [Avatar]  │                                             │
│  Tên seller│                                             │
│  [Đăng xuất│                                             │
└────────────┴─────────────────────────────────────────────┘
```

---

## Page Wireframes

### Dashboard `/dashboard`

```
┌─────────────────────────────────────────────────────────┐
│  Xin chào, [Tên]!  Hôm nay: 27/04/2026                 │
├──────────┬──────────┬──────────┬──────────┬─────────────┤
│ Doanh thu│ Đơn hàng │ Thiết kế │  Số dư   │ Cửa hàng   │
│ tháng này│ hôm nay  │ chờ duyệt│  ví tiền │ đã kết nối │
│  $1,240  │    12    │    3     │  $45.00  │  Shopify ✓  │
│ ↑ 15%    │          │ [Xem →]  │ [Nạp →]  │             │
├──────────┴──────────┴──────────┴──────────┴─────────────┤
│  ĐƠN HÀNG GẦN ĐÂY                    [Xem tất cả →]    │
│  ┌──────────────────────────────────────────────────┐   │
│  │ #ORD-001 | Shopify | 2 items | Đang xử lý | $24  │   │
│  │ #ORD-002 | Manual  | 1 item  | Chờ xác nhận| $12 │   │
│  │ #ORD-003 | Shopify | 3 items | Đã giao    | $36  │   │
│  └──────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────┤
│  THAO TÁC NHANH                                         │
│  [+ Upload thiết kế] [Xem đơn hàng] [Nạp ví]           │
└─────────────────────────────────────────────────────────┘
```

### OrderList `/orders`

```
┌─────────────────────────────────────────────────────────┐
│  Đơn hàng                              [Export CSV]     │
├─────────────────────────────────────────────────────────┤
│  [Tìm kiếm...]  [Trạng thái ▼] [Cửa hàng ▼] [Ngày ▼]  │
├────────┬─────────┬────────┬──────────┬────────┬─────────┤
│ Mã đơn │ Cửa hàng│ Sản phẩm│ Trạng thái│ Tổng  │ Ngày   │
├────────┼─────────┼────────┼──────────┼────────┼─────────┤
│ORD-001 │Shopify  │ 2 items│●Đang xử lý│ $24.00│27/04   │
│ORD-002 │Manual   │ 1 item │●Chờ xác nhận$12.00│26/04   │
│ORD-003 │Shopify  │ 3 items│●Đã giao   │ $36.00│25/04   │
├────────┴─────────┴────────┴──────────┴────────┴─────────┤
│  < 1 2 3 ... >                          20 / trang ▼    │
└─────────────────────────────────────────────────────────┘
```

### OrderDetail `/orders/[id]`

```
┌─────────────────────────────────────────────────────────┐
│  ← Đơn hàng  #ORD-001  ● Đang xử lý  [Hủy đơn]        │
├──────────────────────────┬──────────────────────────────┤
│  SẢN PHẨM                │  TIMELINE                    │
│  ┌────┐ Áo thun trắng    │  ✓ Đặt hàng  27/04 10:00    │
│  │img │ Size M, Trắng    │  ✓ Xác nhận  27/04 10:05    │
│  └────┘ x1  $12.00       │  ● Đang xử lý (hiện tại)    │
│                          │  ○ Đang giao                 │
│  ┌────┐ Áo hoodie đen    │  ○ Đã giao                   │
│  │img │ Size L, Đen      │                              │
│  └────┘ x1  $18.00       │  THÔNG TIN GIAO HÀNG        │
│                          │  Nguyễn Văn A               │
│  Tổng: $30.00            │  123 Đường ABC, Q1, HCM     │
│  Phí ship: $5.00         │  Tracking: (chờ cập nhật)   │
│  Tổng cộng: $35.00       │                              │
└──────────────────────────┴──────────────────────────────┘
```

### DesignUpload Wizard `/designs/new`

```
Step 1/5: Chọn sản phẩm
┌─────────────────────────────────────────────────────────┐
│  [Tìm kiếm sản phẩm...]                                 │
│  ┌────┐ Áo thun Unisex    ┌────┐ Áo hoodie              │
│  │    │ DTG | từ $8.00    │    │ DTG | từ $15.00        │
│  └────┘ [Chọn]            └────┘ [Chọn]                 │
│                                                         │
│                                    [Tiếp theo →]        │
└─────────────────────────────────────────────────────────┘

Step 2/5: Chọn màu & kích thước
Step 3/5: Upload file thiết kế
Step 4/5: Đặt vị trí thiết kế
Step 5/5: Đặt tên & gửi duyệt
```

### WalletPage `/wallet`

```
┌─────────────────────────────────────────────────────────┐
│  Ví tiền                                                │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Số dư hiện tại                                 │   │
│  │  $45.00 USD                                     │   │
│  │                          [+ Nạp tiền]           │   │
│  └─────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────┤
│  LỊCH SỬ GIAO DỊCH         [Ngày ▼] [Loại ▼]          │
│  ┌──────────────────────────────────────────────────┐   │
│  │ 27/04 | Nạp tiền VietQR | +$50.00 | Số dư: $45  │   │
│  │ 26/04 | Đơn ORD-003     | -$5.00  | Số dư: -$5  │   │
│  │ 25/04 | Nạp tiền VietQR | +$20.00 | Số dư: $20  │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

**Top-up Modal:**
```
┌─────────────────────────────────┐
│  Nạp tiền qua VietQR            │
│                                 │
│  [QR Code ACB]                  │
│                                 │
│  Ngân hàng: ACB                 │
│  Số TK: 1234567890              │
│  Nội dung: LENFUL-{userId}      │
│                                 │
│  ⏳ Đang chờ xác nhận...        │
│  (tự động cập nhật)             │
│                                 │
│  [Đóng]                         │
└─────────────────────────────────┘
```

---

## UX Flows

### Design Approval Flow
```
Seller uploads design
  → Status: "Chờ duyệt" (yellow badge)
  → Staff reviews in admin panel
  → Approved → Status: "Đã duyệt" (green) + email notification
  → Rejected → Status: "Từ chối" (red) + reason + email notification
  → Seller can resubmit with corrections
```

### Order Lifecycle (Seller View)
```
Shopify order arrives
  → Webhook → create order in Lenful
  → Seller sees "Chờ xác nhận" in dashboard
  → Auto-confirm (if wallet sufficient) OR manual confirm
  → "Đang xử lý" → "Đang in" → "Đang giao" → "Đã giao"
  → Realtime status updates via WebSocket subscription
```
