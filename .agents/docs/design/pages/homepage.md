# Cấu trúc Giao diện: Trang Chủ (Homepage)

## 1. Mục đích (Purpose)
Landing page chính của nền tảng, thu hút seller mới (người bán POD) đăng ký sử dụng dịch vụ. Truyền tải thông điệp về sự dễ dàng, đa dạng sản phẩm, và tốc độ fulfillment.

## 2. Cấu trúc UI (UI Structure)

### 2.1. Header (Navigation Bar)
- **Logo:** Nằm bên trái.
- **Main Menu (Center/Right):**
  - How It Work
  - All Products
  - SKU (Tìm kiếm mã)
  - Blogs
  - Contact Us
  - Help Center
- **Action Buttons:**
  - Cart Icon (Giỏ hàng)
  - Sign In (Chuyển hướng sang `seller.lenful.com/login`)
  - Get Started (Chuyển hướng sang trang đăng ký Seller)

### 2.2. Hero Section
- **Headline:** Giới thiệu giải pháp in ấn và sản xuất, giao hàng trực tiếp toàn cầu.
- **CTA:** Nút "Get Started" to, nổi bật.
- **Visual:** (Thường là video/ảnh nền minh họa xưởng in hoặc sản phẩm mockup chất lượng cao).

### 2.3. Our Solution (Tính năng cốt lõi)
- **Cấu trúc:** Lưới (Grid) các thẻ (Cards) mô tả lợi ích:
  - Easy & convenient (Nền tảng thân thiện)
  - Wide Range of Products (Đa dạng sản phẩm)
  - Fulfillment Service (Nhận, xử lý, giao hàng)

### 2.4. Product Showcase (Sản phẩm tiêu biểu)
- Tiêu đề: "300+ Custom products and more are frequently added"
- Khối hiển thị hình ảnh mockup nổi bật.
- Nút CTA phụ: "See All" trỏ về `/collections/all`

### 2.5. Why Lenful? (Điểm khác biệt)
- Khối (Section) hiển thị lý do chọn Lenful (Chất lượng, Giá thành, Độ tiện dụng, Giao hàng đúng hạn).

### 2.6. Profit Calculator / Motivation
- Bảng hoặc khối hiển thị tiềm năng lợi nhuận (Your profit: $15.00+ / item).
- Nút CTA: "Get Start".

### 2.7. Blogs & News
- Danh sách (List/Carousel) các bài viết mới nhất (Thông báo nghỉ lễ, USPS delay, Cập nhật thị trường).

### 2.8. Footer
- Cột 1: Thông tin công ty & Newsletter (Input email + Submit).
- Cột 2 (Lenful): About Us, Price List, VN Price List.
- Cột 3 (Support): Contact Us, How It Work, Help Center, FAQs.
- Cột 4 (Policies): Shipping, Payment, Return & Refund, Terms & Conditions, Privacy.
- Cột 5 (Features): Connect Store, Fulfillment, 2D & 3D Design.
- Copyright & Badge "Powered by Lencam".

## 3. Trạng thái (States) & Tương tác (Interactions)
- **Trạng thái Khách chưa đăng nhập:** Hiển thị "Sign In" và "Get Started".
- **Responsive:** Header thu gọn thành Hamburger menu trên thiết bị di động. Các khối lưới chuyển từ 3-4 cột sang 1 cột.
