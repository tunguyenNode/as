# Cấu trúc Giao diện: Danh mục Sản phẩm (Public Catalog)

## 1. Mục đích (Purpose)
Cho phép khách vãng lai và seller tiềm năng xem toàn bộ danh mục sản phẩm phôi (Base Products) mà Lenful hỗ trợ, bao gồm giá gốc (base cost) và mockup để đánh giá trước khi đăng ký.

## 2. Cấu trúc UI (UI Structure)

### 2.1. Header & Footer
- Giữ nguyên cấu trúc Header và Footer từ Homepage (Nav, Sign In, Cart).

### 2.2. Page Header / Breadcrumb
- Tiêu đề trang: "All Product" hoặc theo tên Category.
- Text hiển thị tổng số lượng: "Display 0 - 30 of 1413 products."

### 2.3. Thanh bên Bộ lọc (Sidebar Filters)
- Nằm bên trái (trên desktop) hoặc nút "Filter" mở off-canvas (trên mobile).
- **Filters Apply:** Các tag lọc đang được chọn (có nút X để xóa).
- **Collections:** Danh sách danh mục sản phẩm (Categories) như T-Shirt, Hoodie, Mugs, ... (Dạng cây thư mục - Treeview).
- **Fulfillment location:** Lọc theo quốc gia sản xuất (US, VN, CN).
- **Tags:** Lọc theo Tag (VD: `Tiktok`, `HOT`).

### 2.4. Lưới Sản phẩm (Product Grid)
- Trải dài bên phải (hoặc full width nếu sidebar ẩn).
- Grid layout: 3-4 sản phẩm trên mỗi hàng (Desktop), 2 sản phẩm (Tablet), 1-2 sản phẩm (Mobile).
- **Cấu trúc Product Card:**
  - Thumbnail (Ảnh Mockup chính). Trạng thái hover có thể đổi sang ảnh thứ 2.
  - Tên sản phẩm (Title): VD "Embroidered Graduation Bunny Plush".
  - Giá (Pricing): VD "From: $9.70" (Hiển thị giá tối thiểu).
  - Badges (Tùy chọn): "New", "Hot", cờ hiển thị xưởng (VN, US).

### 2.5. Phân trang (Pagination)
- Nằm dưới cùng của Product Grid.
- Cấu trúc: Nút "Prev" + Các trang [1] [2] [3] [4] [5] ... [48] + Nút "Next".

## 3. Tương tác (Interactions)
- Click vào Product Card: Chuyển hướng đến chi tiết sản phẩm `/products/{slug}`.
- Click Filter: Tự động reload lại Product Grid (via AJAX hoặc reload params URL `?tag=...&p=1`).
