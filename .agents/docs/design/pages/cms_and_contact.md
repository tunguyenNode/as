# Cấu trúc Giao diện: Nội dung tĩnh (CMS & Contact)

## 1. Trang CMS (How it works, Privacy, TOS, FAQs)

### 1.1. Mục đích
Hiển thị nội dung tĩnh định dạng bài báo để giải thích cách thức hoạt động, chính sách và trả lời câu hỏi thường gặp.

### 1.2. Cấu trúc UI
- **Header/Footer:** Chung của Marketing Site.
- **Page Header Area:** Tiêu đề lớn (VD: "How it works", "Privacy Policy"). Có thể có breadcrumb.
- **Main Content Box:** 
  - Được format bằng Typography chuẩn (Typography Scale: H1, H2, H3, Paragraphs, Lists).
  - Đối với trang **FAQs**: Sử dụng cấu trúc Accordion (Mở/Đóng) để tiết kiệm không gian. Phân loại theo category (Ví dụ: "Order Issues", "Shipping", "Payment").
- **Sidebar (Tùy chọn):** Danh sách các chính sách khác để điều hướng nhanh.

## 2. Trang Liên hệ (Contact Us)

### 2.1. Mục đích
Cho phép khách hàng gửi tin nhắn/yêu cầu hỗ trợ tới đội ngũ CSKH của Lenful.

### 2.2. Cấu trúc UI
- **Khối Thông tin (Info Section):**
  - Địa chỉ văn phòng (US / VN).
  - Email Support.
  - Thời gian làm việc (Working hours).
- **Khối Biểu mẫu (Contact Form):**
  - Các ô Input: Full Name (Bắt buộc), Email Address (Bắt buộc, validate format).
  - Subject (Chủ đề - Dropdown hoặc Text input).
  - Message (Textarea, bắt buộc).
  - Nút Submit: Trạng thái Loading khi nhấn.
- **Feedback:** Thông báo Alert thành công hoặc lỗi (Inline Validation).
