# Component Specs — UI

> Spec chi tiết từng component | 2026-04-27

---

## Status Badges

Order status color mapping:
| Status | Label | Color |
|--------|-------|-------|
| `PENDING` | Chờ xác nhận | `warning` (amber) |
| `CONFIRMED` | Đã xác nhận | `info` (blue) |
| `IN_PRODUCTION` | Đang in | `info` (blue) |
| `SHIPPED` | Đang giao | `brand` (sky) |
| `DELIVERED` | Đã giao | `success` (green) |
| `CANCELLED` | Đã hủy | `neutral` (gray) |
| `DISPUTED` | Tranh chấp | `danger` (red) |
| `REFUNDED` | Hoàn tiền | `neutral` (gray) |

Design status color mapping:
| Status | Label | Color |
|--------|-------|-------|
| `DRAFT` | Nháp | `neutral` |
| `PENDING_REVIEW` | Chờ duyệt | `warning` |
| `APPROVED` | Đã duyệt | `success` |
| `REJECTED` | Từ chối | `danger` |
| `ARCHIVED` | Lưu trữ | `neutral` |

---

## DataTable

**Props:**
```ts
interface DataTableProps<T> {
  columns: ColumnDef<T>[]
  data: T[]
  loading?: boolean
  pagination?: {
    page: number
    pageSize: number
    total: number
    onPageChange: (page: number) => void
  }
  onRowClick?: (row: T) => void
  emptyMessage?: string
}
```

**States:**
- Loading: skeleton rows (5 rows, same height as data rows)
- Empty: centered illustration + message + optional CTA
- Error: error message + retry button

---

## Form Components

### Input
```
Normal:   [                    ]  ← 40px height, border neutral-200
Focus:    [                    ]  ← border brand-500, ring brand-100
Error:    [                    ]  ← border danger-500
          ↳ Error message text (danger-500, text-sm)
Disabled: [                    ]  ← bg neutral-100, cursor not-allowed
```

### Select
- Custom styled (not native `<select>`)
- Dropdown with search for long lists (>10 items)
- Multi-select variant for filter dropdowns

### File Upload
```
┌─────────────────────────────────────────────────────┐
│                                                     │
│  ↑  Kéo thả file vào đây hoặc                      │
│     [Chọn file từ máy tính]                         │
│                                                     │
│  PNG, PDF, TIFF • Tối đa 50MB • Tối thiểu 300 DPI  │
└─────────────────────────────────────────────────────┘
```
After upload:
```
┌─────────────────────────────────────────────────────┐
│  ✓ design-final.png (12.4 MB)              [Xóa ×]  │
│  ████████████████████████████████████ 100%          │
└─────────────────────────────────────────────────────┘
```

---

## Navigation

### Sidebar Active States
```
Normal:   [icon] Label          ← text neutral-600, bg transparent
Hover:    [icon] Label          ← text neutral-800, bg neutral-100
Active:   [icon] Label          ← text brand-600, bg brand-50, left border brand-500 (3px)
```

### Breadcrumb
```
Đơn hàng / #ORD-001
```
- Used on detail pages
- Last item: current page (not a link)

---

## Notification Bell

```
[🔔]  ← no badge when 0 unread
[🔔³] ← red badge with count when unread > 0
[🔔⁹⁺] ← "9+" when unread > 9
```

Dropdown (max 5 items):
```
┌─────────────────────────────────────┐
│  Thông báo              [Đánh dấu đọc] │
├─────────────────────────────────────┤
│  ● Đơn #ORD-001 đã được giao       │
│    2 phút trước                     │
├─────────────────────────────────────┤
│  ● Thiết kế "Logo Áo" đã được duyệt │
│    1 giờ trước                      │
├─────────────────────────────────────┤
│  [Xem tất cả thông báo →]           │
└─────────────────────────────────────┘
```

---

## Empty States

Each list page has a meaningful empty state:

| Page | Illustration | Message | CTA |
|------|-------------|---------|-----|
| Orders | Package icon | "Chưa có đơn hàng nào" | "Kết nối cửa hàng" |
| Designs | Palette icon | "Chưa có thiết kế nào" | "Upload thiết kế đầu tiên" |
| Stores | Store icon | "Chưa kết nối cửa hàng" | "Kết nối Shopify" |
| Notifications | Bell icon | "Không có thông báo mới" | — |

---

## Loading States

- **Page load:** skeleton layout (not spinner) — matches page structure
- **Table load:** 5 skeleton rows
- **Button submit:** spinner replaces icon, text stays, button disabled
- **Image load:** gray placeholder with pulse animation
- **Wallet balance:** number skeleton (60px wide)

---

## Confirmation Dialogs

Used for destructive actions only:
```
┌─────────────────────────────────────┐
│  Hủy đơn hàng?                      │
│                                     │
│  Đơn hàng #ORD-001 sẽ bị hủy.      │
│  Hành động này không thể hoàn tác.  │
│                                     │
│  [Không, giữ lại]  [Có, hủy đơn]   │
│                    (danger button)  │
└─────────────────────────────────────┘
```

Destructive button always on the right, secondary action on the left.
