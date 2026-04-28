# Marketing Site UX — lenful.com

> UX Flows & Wireframe Specs | 2026-04-27

---

## Design Principles

1. **Conversion-first** — every page has a clear CTA
2. **Trust signals** — social proof, integrations, security badges
3. **Fast to scan** — visitors decide in 5 seconds; headlines carry the message
4. **Mobile-first** — 60%+ traffic from mobile

---

## Page Wireframes

### HomePage

```
┌─────────────────────────────────────────────────────┐
│  HEADER: Logo | Products | Pricing | Blog | [Login] [Bắt đầu →] │
├─────────────────────────────────────────────────────┤
│                                                     │
│  HERO                                               │
│  ┌─────────────────────┐  ┌──────────────────────┐  │
│  │ H1: In ấn tự động   │  │                      │  │
│  │ cho store của bạn   │  │   Hero Image /        │  │
│  │                     │  │   Product Mockup      │  │
│  │ Subtext: Kết nối    │  │                      │  │
│  │ Shopify, upload     │  │                      │  │
│  │ thiết kế, Lenful    │  └──────────────────────┘  │
│  │ lo phần còn lại     │                            │
│  │                     │                            │
│  │ [Bắt đầu miễn phí]  │                            │
│  │ [Xem catalog →]     │                            │
│  └─────────────────────┘                            │
├─────────────────────────────────────────────────────┤
│  HOW IT WORKS (3 steps, horizontal)                 │
│  [1. Kết nối store] → [2. Upload thiết kế] → [3. Tự động ship] │
├─────────────────────────────────────────────────────┤
│  PRODUCT SHOWCASE                                   │
│  "Hơn 200+ sản phẩm để lựa chọn"                   │
│  [Card][Card][Card][Card][Card][Card]               │
│  [Xem tất cả sản phẩm →]                           │
├─────────────────────────────────────────────────────┤
│  INTEGRATIONS                                       │
│  "Kết nối với nền tảng bạn đang dùng"              │
│  [Shopify] [WooCommerce] [Amazon] [TikTok Shop]     │
├─────────────────────────────────────────────────────┤
│  PRICING TEASER                                     │
│  [Free Card] [Pro Card] [Black Card]                │
│  [Xem chi tiết giá →]                              │
├─────────────────────────────────────────────────────┤
│  TESTIMONIALS                                       │
│  [Quote 1] [Quote 2] [Quote 3]                      │
├─────────────────────────────────────────────────────┤
│  CTA BANNER                                         │
│  "Bắt đầu ngay hôm nay — miễn phí mãi mãi"        │
│  [Đăng ký ngay]                                    │
├─────────────────────────────────────────────────────┤
│  FOOTER                                             │
└─────────────────────────────────────────────────────┘
```

### CatalogPage `/products`

```
┌─────────────────────────────────────────────────────┐
│  HEADER                                             │
├──────────────┬──────────────────────────────────────┤
│  FILTER      │  PRODUCT GRID                        │
│  SIDEBAR     │                                      │
│  ─────────   │  [Search bar]  [Sort: Mới nhất ▼]   │
│  Danh mục    │                                      │
│  □ T-Shirts  │  ┌────┐ ┌────┐ ┌────┐ ┌────┐        │
│  □ Hoodies   │  │    │ │    │ │    │ │    │        │
│  □ Mugs      │  └────┘ └────┘ └────┘ └────┘        │
│              │  ┌────┐ ┌────┐ ┌────┐ ┌────┐        │
│  Phương pháp │  │    │ │    │ │    │ │    │        │
│  □ DTG       │  └────┘ └────┘ └────┘ └────┘        │
│  □ Thêu      │                                      │
│  □ 2D        │  [Load more / Pagination]            │
│  □ 3D        │                                      │
└──────────────┴──────────────────────────────────────┘
```

### ProductDetailPage `/products/[slug]`

```
┌─────────────────────────────────────────────────────┐
│  HEADER                                             │
├──────────────────────┬──────────────────────────────┤
│  IMAGE GALLERY       │  PRODUCT INFO                │
│                      │                              │
│  ┌──────────────┐    │  H1: Tên sản phẩm            │
│  │              │    │  Giá từ: $X.XX               │
│  │  Main Image  │    │                              │
│  │              │    │  Màu sắc: [●][●][●]          │
│  └──────────────┘    │  Kích thước: [S][M][L][XL]   │
│  [T1][T2][T3][T4]    │                              │
│                      │  Phương pháp in: DTG         │
│                      │  Thông số kỹ thuật:          │
│                      │  • Độ phân giải: 300 DPI     │
│                      │  • Màu: CMYK                 │
│                      │                              │
│                      │  [Thêm vào store →]          │
│                      │  (→ redirect to register)    │
├──────────────────────┴──────────────────────────────┤
│  DESCRIPTION (tabs: Mô tả | Thông số | Mockup)      │
├─────────────────────────────────────────────────────┤
│  SẢN PHẨM LIÊN QUAN                                │
│  [Card][Card][Card][Card]                           │
└─────────────────────────────────────────────────────┘
```

---

## User Flows

### New Visitor → Register Flow
```
Landing Page
  → Click "Bắt đầu miễn phí"
  → RegisterPage (name, email, password)
  → Email verification (OTP)
  → Redirect to seller.lenful.com/onboarding
  → Onboarding: connect store OR browse catalog
```

### Returning Seller → Login Flow
```
lenful.com/login
  → Enter email + password
  → JWT set in httpOnly cookie
  → Redirect to seller.lenful.com/dashboard
```

---

## Conversion Optimization

- Hero CTA above the fold on all screen sizes
- "Miễn phí mãi mãi" messaging prominent (reduce friction)
- Social proof: seller count, order count, countries served
- Trust badges: "Bảo mật SSL", "Thanh toán an toàn"
- Exit intent: show discount popup (Phase 2)
- A/B test hero headline (Phase 2)
