# Cấu trúc Giao diện: Dashboard & Các Phân Hệ (Seller Authenticated)

## 1. Mục đích (Purpose)
Đây là màn hình chính (Control Panel) của người bán. Cung cấp truy cập nhanh đến toàn bộ các tính năng vận hành: quản lý đơn, file thiết kế, ví tiền, tích hợp cửa hàng.

## 2. Các Màn hình (Pages) cốt lõi

### 2.1. Trang chủ Dashboard (`/`)
Được thiết kế theo dạng Multi-section Overview (Tổng quan nhiều thành phần) để truy cập nhanh các tính năng thiết yếu.
- **Top Header:** 
  - Logo.
  - Tỉ giá hiện tại (VD: `$1 = 27,600 ₫`).
  - Nút Cart Widget và User Profile Dropdown.
- **Financial Summary Cards (Khối Thống kê Tài chính):** Gồm 4 thẻ chỉ số:
  - **Balance:** Số dư hiện tại.
  - **Available:** Số dư khả dụng có thể sử dụng ngay.
  - **Credit:** Hạn mức tín dụng.
  - **Min Topup:** Yêu cầu nạp tối thiểu.
- **Integration Section (Kết nối nền tảng):** Lưới các nút kết nối với `Lencam`, `Shopify`, `Tiktok`, `WooCommerce`, `Shopbase`, và `API Store`.
- **Quick Links (Lenful System):** Menu truy cập nhanh dạng dọc: `Create/Publish Design`, `Create order`, `View tracking`, `Topup`.
- **Footer Lists:** Cột "What's new" (cập nhật từ Blog) và "Transaction" (hoạt động tài chính gần nhất).

### 2.2. Trang Quản lý Đơn hàng (Orders -> List Orders - `/orders/list`)
- **Header Actions:** Nút `Guide`, `Order Sync`, `Import Order`, `Export Order`, `Create Order` (Nút Primary).
- **Statistics Row (Thống kê nhanh):** Các thẻ động báo cáo: Total Orders, Total Items, Total Price, Total Transactions.
- **Search & Filter Bar (Thanh tìm kiếm & lọc phức tạp):**
  - **Search:** Ô input tìm keyword kèm icon cài đặt (Gear icon).
  - **Date Range:** Bộ chọn lịch (Calendar picker) để lọc theo khoảng thời gian.
  - **Status Tabs:** Các tab lọc nhanh trạng thái: `Pending`, `Picked`, `Processing`, `Fulfillment`...
  - **Advanced Filter:** Nút phễu lọc nâng cao.
- **Main Data Table:** Bảng dữ liệu chính với các cột tiêu chuẩn: `Order ID`, `Date`, `Customer Information`, `Items`, `Total Price`, `Status`, `Action`.

### 2.3. Trang Quản lý Thư viện Thiết kế (Design Library -> Design SKU - `/designs/design-sku`)
- **Bố cục:** Thiết kế tập trung vào việc quản lý Catalog (danh mục) một cách gọn gàng.
- **Alert Banner:** Thanh thông báo (Màu xanh lá) về việc phê duyệt thiết kế được sao chép (Cloned design approvals).
- **Top Action Buttons:** Nút `Export`, `Import`, `Quick create design`, `Create group design`.
- **Search & Sort:**
  - Ô tìm kiếm bằng kính lúp.
  - Dropdown sắp xếp (Mặc định: "Create Date (Newest First)").
- **Main Content:** Hiển thị lưới (Grid) hoặc danh sách (List) các thiết kế.
  - Mỗi thẻ thiết kế hiển thị: Ảnh preview, Tên SKU, Ngày tạo và Các icon trạng thái (Status indicators).

### 2.4. Trang Tài chính Ví (Finance -> Wallet - `/finance/wallet`)
- **Sub-Header:** Mô tả về lịch sử giao dịch và các lựa chọn nạp tiền.
- **Top Actions:** Nút `Verify Top Up`, `Top Up`.
- **Financial Summary:** Lặp lại 4 thẻ chỉ số tài chính từ Dashboard (`Balance`, `Available`, `Credit`, `Min Topup`) để đồng bộ trải nghiệm.
- **Money Overview (Tổng quan dòng tiền):**
  - **Visual Chart:** Biểu đồ (Đường/Cột) diện tích lớn theo dõi dòng tiền vào ("Money in") và dòng tiền ra ("Money out").
  - **Statistics Sidebar:** Các cột hiển thị tổng giá trị dòng tiền vào/ra.
- **Filter Bar:** Ô tìm kiếm keyword và bộ chọn ngày (Date range picker) để lọc lịch sử giao dịch ở bảng bên dưới.

### 2.5. Trang Danh mục Sản phẩm (Products - `/products`)
- **Two-Pane Layout:** Bố cục chia 2 vùng - Thanh lọc bên trái (Sidebar Filter) và Lưới sản phẩm bên phải (Product Grid).
- **Sidebar Filter Components:**
  - **Keyword Search:** Ô tìm kiếm kèm tính năng lọc sản phẩm yêu thích (Star filter toggle).
  - **Category Filter:** Danh sách hộp kiểm (Checkbox) nhóm sản phẩm: `Accessories`, `Apparel`, `Dropship`, `Embroidery`, `Foot Wears`...
  - **Fulfillment Location:** Lọc nhà máy theo quốc gia: `Vietnam`, `United States`, `China`.
- **Product Grid:** Lưới hiển thị 4 sản phẩm trên mỗi hàng (Desktop).
- **Product Card Details (Thẻ sản phẩm):**
  - Ảnh mockup chất lượng cao có cờ quốc gia đè lên (Overlay flag).
  - Tên sản phẩm (Clickable link).
  - Giá khởi điểm (VD: "From: $9.70").
  - **Action Buttons:** Nút "Favorite" (Icon sao) và "Details" (Icon info) ở dưới cùng.

## 3. Đánh giá Trải nghiệm UI/UX Chung (General UX Observations)
- **Sidebar:** Hệ thống sử dụng thanh điều hướng dính (Sticky Sidebar) bên trái với các phân vùng có thể gập/mở (Collapsible).
- **Theme:** Sử dụng nền trắng (Clean white) làm chủ đạo kết hợp các mảng màu xanh dương làm điểm nhấn (Primary blue accents `#007bff`).
- **Components:** Tái sử dụng rất nhiều class button riêng (`lf-btn`), các input có tích hợp icon bên trong, và spinner tải vòng tròn.
- **Responsiveness:** Các phần tử như thẻ số liệu (Dashboard cards) và lưới sản phẩm có khả năng co giãn (scale), tuy nhiên thiết kế này rõ ràng được tối ưu hóa cho màn hình lớn (Desktop management) hơn là Mobile.
- **Điểm yếu (Cần khắc phục khi Rebuild):** Bố cục hiện tại hơi rườm rà ở phần Filter (Quá nhiều nút/Tab lặp lại). Biểu đồ tài chính có thể chuyển sang các thư viện hiện đại như Recharts để mượt mà và tương tác tốt hơn. Việc thiếu thống nhất trong hiển thị Empty States (Trang rỗng) cũng cần được chuẩn hoá.
