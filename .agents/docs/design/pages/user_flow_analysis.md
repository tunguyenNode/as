# Phân tích Trải nghiệm và Luồng Người dùng (User Flow Analysis)

Tài liệu này tổng hợp phân tích UX/UI cho dự án Clone Lenful. Phục vụ cho việc thiết kế lại (Redesign) toàn bộ hệ thống sao cho ấn tượng, hiệu quả và khác biệt (theo tinh thần của `frontend-design` skill).

## 1. Hành trình Người dùng (User Journeys)

### 1.1. Luồng Người dùng vãng lai (Marketing Flow)
1. **Khám phá (Discovery):** Vào `Homepage`. Thấy Hero Banner cuốn hút, hiểu ngay Lenful làm gì.
2. **Xác thực nhu cầu (Validation):**
   - Click xem `How It Works` để hiểu quy trình.
   - Click `All Products` để xem Catalog (Có sản phẩm mình muốn bán không? Giá base cost là bao nhiêu?).
   - Lọc sản phẩm tại Catalog theo vị trí xưởng (US/VN).
3. **Chuyển đổi (Conversion):** Click `Sign In` / `Get Started` trên Header hoặc Footer -> Chuyển sang Seller Dashboard để Đăng ký/Đăng nhập.

### 1.2. Luồng Người bán (Seller Dashboard Flow)
1. **Onboarding:** Đăng nhập thành công, vào `Dashboard`. Nhìn thấy tổng quan số liệu (Doanh thu, Đơn hàng) và trạng thái Ví (Wallet).
2. **Nạp tiền (Top-up):** Nhận ra số dư ví bằng 0. Chuyển sang tab `Finance > Wallet`. Tạo mã QR thanh toán. Bank xử lý xong -> Ví có tiền.
3. **Thiết kế (Design):** 
   - Vào `Products`, chọn một áo thun. 
   - Upload file PNG/JPG lên AWS S3 (hệ thống xử lý ngầm, giao diện hiện progress bar).
   - Đặt tên Design SKU và lưu vào `Design Library`.
4. **Tạo Đơn & Thanh toán (Create Order):**
   - Tạo đơn thủ công: Chọn Design SKU vừa tạo -> Nhập Size/Màu -> Nhập địa chỉ khách hàng.
   - Ứng dụng tính phí ship/tax tự động. Seller click "Pay". 
   - Hệ thống trừ tiền trong ví. Đơn hàng vào trạng thái `Processing`.
5. **Theo dõi (Tracking):** Vài ngày sau, vào tab `Tracking` hoặc `Orders` lấy mã Tracking Code đưa cho khách.

## 2. Phân tích Các điểm yếu (Pain Points) của bản gốc (Cần Fix khi Rebuild)

- **Trải nghiệm Giỏ hàng (Cart):** Bản gốc dùng `localStorage` (`_order`) làm giỏ hàng, nếu user đổi máy tính hoặc trình duyệt sẽ mất đơn đang tạo dở. **(Giải pháp Rebuild: Cần thiết kế giao diện Draft Order được lưu trên Database liên kết với tài khoản Seller).**
- **Trải nghiệm Upload File:** File được up trực tiếp lên S3 từ client bằng public config. Có thể bị đứng nếu file nặng mà không có UI phản hồi (Feedback) đủ tốt. **(Giải pháp Rebuild: Cần giao diện Uploader xịn xò, có Dropzone, hình ảnh preview mượt mà, và Cancel token).**
- **Sitemap & Menu Dashboard:** Menu sidebar của bản gốc hơi lộn xộn (chia theo Functions, Platform Helper). **(Giải pháp Rebuild: Gom nhóm chức năng trực quan hơn: Orders, Catalog, Assets (Design), Finance, Settings).**

## 3. Định hướng Thẩm mỹ (Aesthetic Direction) khi Rebuild UI
*(Áp dụng Baseline UI và Frontend-design guidelines)*

- **Concept:** **"Sleek Industrial & Data-Driven"**
- **Typography:** Bỏ các font cơ bản như Roboto. Sử dụng **Inter** cho dữ liệu số (đảm bảo `tabular-nums` thẳng hàng) và **Outfit** hoặc **Satoshi** cho các tiêu đề (Heading) để tạo cảm giác hiện đại, tech-oriented.
- **Màu sắc (Colors):** 
  - Giao diện Admin: Dark mode làm chủ đạo (Graphite & Deep Navy) tạo cảm giác chuyên nghiệp. Màu nhấn (Accent) sử dụng Electric Blue hoặc Neon Green cho các nút Action / Tiền tệ.
  - Tránh dải màu (gradient) màu tím lòe loẹt. Dùng các viền mờ (glassmorphism nhẹ) cho Sidebar.
- **Animation (Motion):** 
  - Toàn bộ thời gian transition dưới `200ms` (phản hồi cực nhanh). 
  - Có hiệu ứng Stagger (xuất hiện tuần tự) khi load danh sách Đơn hàng hoặc Products.
- **Form & Validation:** Mọi lỗi nhập liệu (địa chỉ thiếu, ví không đủ tiền) phải báo lỗi ngay tại context hiện tại (inline error) bằng viền đỏ và text phụ, thay vì dùng Toast/Alert văng khắp nơi. Tích hợp A11y (ARIA-labels).
