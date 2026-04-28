# Kế hoạch Thiết kế lại UI/UX (Redesign Plan)

Tài liệu này xác định phương hướng thiết kế lại (Redesign) cho nền tảng POD. Mục tiêu: **Giữ nguyên 100% chức năng cốt lõi** nhưng thay đổi hoàn toàn "lớp áo" UI/UX để mang lại cảm giác thân thiện, dễ sử dụng trên mọi thiết bị (Mobile & Web), và đáp ứng nghiêm ngặt các tiêu chuẩn về Accessibility.

## 1. Định hướng Thẩm mỹ Mới (Friendly Modern Aesthetic)

Dựa trên yêu cầu "màu sắc thân thiện hơn", chúng ta sẽ chuyển từ phong cách "Sleek Industrial" sang **"Soft & Accessible Modernism"**.

- **Màu sắc (Color Palette):**
  - **Màu chủ đạo (Primary):** `Soft Indigo` (Xanh chàm nhạt) hoặc `Ocean Blue` tạo cảm giác tin cậy, nhẹ nhàng và an toàn cho các thao tác tài chính/đơn hàng.
  - **Màu nền (Backgrounds):** `Off-white` (trắng ngà) hoặc `Light Gray` (xám rất nhạt) cho nền ứng dụng để giảm mỏi mắt. Các thẻ (Cards) sẽ dùng màu Trắng tinh khiết `White` để nổi bật dữ liệu.
  - **Màu nhấn (Accents):** `Emerald Green` (Xanh ngọc) cho các trạng thái thành công (Success/Money in), `Soft Coral` (Hồng cam) cho các cảnh báo (Error). Tránh dùng màu quá chói (Neon).
- **Typography (Nghệ thuật chữ):**
  - **Headings (Tiêu đề):** Sử dụng `Plus Jakarta Sans` hoặc `Outfit` – các font có bo góc nhẹ, hình học nhưng rất thân thiện.
  - **Body & Data:** Sử dụng `Inter` kèm class `tabular-nums` (cho các số liệu tài chính) để đảm bảo độ nét và dễ đọc. Áp dụng `text-pretty` cho các đoạn văn bản dài.
- **Hình khối (Shapes) & Motion:**
  - Viền bo góc (Border Radius) từ mức `md` đến `xl` cho các thẻ (Cards), Nút (Buttons), và Input để tạo sự mềm mại.
  - **Shadows:** Dùng bóng đổ (Box-shadow) cực kỳ nhẹ và tán rộng (soft & diffuse) để tạo chiều sâu thay vì viền cứng.
  - **Motion:** Animation chuyển trang, mở Modal hay Hover chỉ tác động vào `opacity` và `transform`, diễn ra nhanh dưới `200ms` (Chuẩn Baseline-UI), dùng easing `ease-out`.

## 2. Tối ưu Trải nghiệm Đa thiết bị (Web & Mobile UX)

Hệ thống cũ có Grid và Table rất khó xem trên Mobile. Phiên bản Redesign sẽ áp dụng quy tắc **Mobile-First** ở các Component phức tạp.

### 2.1. Tái cấu trúc Navigation (Menu Điều hướng)
- **Trên Desktop (Web):** Giữ lại Sidebar bên trái nhưng gom nhóm lại gọn gàng hơn. Khi hover vào các mục sẽ có tooltip giải thích (A11y).
- **Trên Mobile:** 
  - Bỏ Sidebar ẩn (Hamburger menu cũ) đi đôi với một **Bottom Navigation Bar** (Thanh điều hướng dưới đáy màn hình) cho 4 tính năng dùng nhiều nhất: `Home`, `Orders`, `Design`, `Wallet`.
  - Các tính năng phụ sẽ nằm trong nút `More` (Hamburger menu góc trên).

### 2.2. Xử lý Bảng dữ liệu (Data Tables) trên Mobile
Bảng Đơn hàng (Orders) và Giao dịch (Wallet Transactions) có quá nhiều cột.
- **Web:** Hiển thị dạng bảng (Table) tiêu chuẩn.
- **Mobile:** Chuyển đổi Bảng (Table) thành dạng **Danh sách Thẻ (Card List)**. Mỗi đơn hàng là một Card chứa các thông tin quan trọng nhất (Mã đơn, Trạng thái màu sắc, Tổng tiền), click vào Card để xem chi tiết.

### 2.3. Trải nghiệm Giỏ hàng (Cart) và Upload
- **Upload Component:** Thay thế nút upload cũ bằng một vùng **Drag & Drop (Kéo thả)** rộng rãi, thân thiện. Trên mobile là một nút bấm lớn dễ chạm (Tap-target size chuẩn). Cung cấp thanh Progress Bar mượt mà khi file đang tải lên S3.
- **Cart Widget:** Giỏ hàng trượt từ bên phải (Off-canvas) sẽ được mở rộng ra full-screen trên thiết bị di động để người dùng dễ chỉnh sửa Size/Màu trước khi thanh toán.

## 3. Tiêu chuẩn Tiếp cận và Code (Accessibility & Code Guidelines)

Áp dụng toàn bộ quy tắc từ skill `fixing-accessibility` và `baseline-ui`:

1. **Bàn phím & Focus:** 
   - Mọi nút bấm, input, tab đều phải truy cập được bằng phím `Tab`.
   - Trạng thái `:focus-visible` phải được style rõ ràng (Ví dụ: viền xanh dương 2px offset) thay vì bị ẩn đi.
2. **ARIA Labels:**
   - Các nút chỉ có Icon (như nút Xóa thùng rác, nút Hamburger) bắt buộc phải có `aria-label`.
   - Các thông báo lỗi form (Ví dụ: Nhập thiếu địa chỉ) phải sử dụng `aria-describedby` liên kết trực tiếp với thẻ `<input>` lỗi.
3. **Màu sắc Tương phản (Contrast):**
   - Đảm bảo text màu xám trên nền nhạt hoặc nền trắng phải đạt độ tương phản chuẩn WCAG AA. Không dùng text màu quá mờ (như `#999`).
4. **Trạng thái Trống (Empty States):**
   - Khi chưa có đơn hàng hoặc thiết kế nào, hiển thị một hình minh họa (Illustration) thân thiện kèm theo một nút CTA rõ ràng (VD: "Tạo thiết kế đầu tiên của bạn").

## 4. Lộ trình Triển khai (Implementation Roadmap)

1. **Giai đoạn 1: Base UI Framework**
   - Khởi tạo dự án (Angular 17+ kết hợp Tailwind CSS).
   - Thiết lập CSS Variables (Màu sắc, Font, Spacing) theo chuẩn thân thiện.
   - Build các Component nền tảng (Primitives): Button, Input, Modal, Table/Card List.
2. **Giai đoạn 2: Layout Core**
   - Xây dựng Sidebar (Desktop) và Bottom Navigation (Mobile).
   - Xây dựng Header (User Dropdown, Cart Widget).
3. **Giai đoạn 3: Phân hệ cốt lõi (Core Pages)**
   - Màn hình Dashboard Overview (Thẻ thống kê, Biểu đồ doanh thu mượt mà).
   - Màn hình Quản lý Đơn hàng (Orders List dạng Table/Card).
   - Màn hình Wallet & Top-up (Trải nghiệm giao dịch tin cậy).
4. **Giai đoạn 4: Marketing Site & Public Catalog**
   - Tái thiết kế trang chủ Lenful.com theo phong cách Soft Modernism.
   - Cải thiện Public Catalog UI.
