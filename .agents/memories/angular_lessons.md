# QA & Development Memories (Lessons Learned)

File này ghi chú lại các lỗi (bugs), cảnh báo (warnings), và khó khăn gặp phải trong quá trình build project Angular Lenful, cùng với giải pháp rút kinh nghiệm để không lặp lại.

## 1. Init Project & Structure
- **Vấn đề:** Khởi tạo project Angular cần chú ý sử dụng đúng version và không nên lạm dụng import chồng chéo giữa các module để đảm bảo decoupling.
- **Rút kinh nghiệm:** Đã định nghĩa chuẩn `coding_convention.md`. Sẽ tạo nghiêm ngặt cấu trúc `core`, `shared`, `features`. Bất cứ logic nào dùng chung phải đẩy xuống `shared/` hoặc `core/`.

## 2. Tailwind CSS v4 vs v3 trong Angular
- **Vấn đề:** Mặc định `npm install tailwindcss` sẽ tải bản v4. Bản v4 đã chuyển đổi kiến trúc và báo lỗi "The PostCSS plugin has moved to a separate package" trên builder của Angular.
- **Rút kinh nghiệm:** Hãy dùng `npm install -D tailwindcss@3 postcss autoprefixer` với Angular cho tới khi builder chính thức support cấu hình v4 mặc định.

## 3. Unit Test với Vitest (Angular 18+) thay cho Jasmine
- **Vấn đề:** Lệnh `ng test --browsers=ChromeHeadless` báo lỗi thiếu thư viện Playwright/Webdriverio. Hơn nữa, các hàm như `toBeTrue()`, `toBeFalse()`, `spyOn` của Jasmine không tương thích với Vitest.
- **Rút kinh nghiệm:** 
  - Chỉ cần chạy `ng test --watch=false` là đủ.
  - Phải đổi cú pháp Jasmine sang Vitest:
    - `toBeTrue()` -> `toBe(true)`
    - `toBeFalse()` -> `toBe(false)`
    - `spyOn(obj, 'method')` -> `vi.spyOn(obj, 'method')` (Cần khai báo `declare const vi: any;` ở đầu file nếu compiler chưa nhận diện được biến `vi` toàn cục).

## 4. Xử lý lỗi Component Spec sau khi clear HTML
- **Vấn đề:** Sau khi xóa toàn bộ nội dung trong `app.component.html` và chỉ chừa lại `<router-outlet></router-outlet>`, bài test mặc định `should render title` của file `app.spec.ts` lập tức Failed do không tìm thấy thẻ `<h1>`.
- **Rút kinh nghiệm:** Khi dọn dẹp hoặc thay đổi sâu template HTML, bắt buộc phải vào file `.spec.ts` tương ứng để update/xóa các test cases mặc định cũ không còn hiệu lực. Mọi thay đổi code đều đi liền với thay đổi Test.

## 5. Kiến trúc Module quy mô lớn (15 Categories)
- **Vấn đề:** Hệ thống Lenful có tới 15 phân hệ lớn (Marketing, Auth, Dashboard, Orders, Settings, Wallet, ...), việc khởi tạo tất cả trong một lần dễ gây lỗi routing hoặc phình to `app.routes.ts`.
- **Rút kinh nghiệm:** Đã cấu trúc thành công bằng cách nhóm vào 2 Layout chính (`MarketingLayout` và `SellerLayout`). Các tính năng con được generate riêng biệt dưới thư mục `features/` và map thẳng vào children routes. Đã chạy Unit test đảm bảo không có route nào bị crash (Passed 24/24 tests).

## 6. Lỗi ActivatedRoute khi Unit Test các component chứa RouterLink
- **Vấn đề:** Khi một component (như Navbar hoặc Sidebar) sử dụng chỉ thị `routerLink`, Angular sẽ báo lỗi `No provider found for ActivatedRoute` trong môi trường Unit Test.
- **Rút kinh nghiệm:** Trong file `.spec.ts`, phải thêm `provideRouter([])` vào mảng `providers` của `TestBed.configureTestingModule`. Ví dụ:
  ```typescript
  await TestBed.configureTestingModule({
    imports: [SellerSidebar],
    providers: [provideRouter([])]
  }).compileComponents();
  ```

*(Tiếp tục cập nhật trong quá trình Unit Test và Code các Module...)*
