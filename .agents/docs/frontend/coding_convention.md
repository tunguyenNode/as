# Lenful Frontend - Coding Convention & Clean Code Guidelines

Dự án sử dụng **Angular (Standalone Components)**. Mọi đoạn code được viết ra phải tuân thủ nghiêm ngặt các quy tắc dưới đây để đảm bảo tính module hóa cao, dễ dàng scale, và hạn chế tối đa ảnh hưởng chéo (side-effects) giữa các module.

## 1. Kiến trúc thư mục (Directory Architecture)
Chúng ta áp dụng kiến trúc **LIFT** (Locating, Identify, Flat, Try to DRY) kết hợp **Feature-based Folder Structure**:
```
src/app/
 ├── core/              # Singleton services, interceptors, guards (Chỉ import vào app.config.ts)
 ├── shared/            # Dumb components (UI primitives), pipes, directives (Tái sử dụng khắp nơi)
 ├── features/          # Smart components chứa business logic
 │    ├── marketing/    # Public pages (Home, Catalog, Blogs)
 │    ├── seller/       # Dashboard, Orders, Wallet (Requires Auth)
 │    └── auth/         # Login, Register
 └── app.routes.ts      # Lazy loading định tuyến các feature
```

## 2. Quy tắc Decoupling (Chống phụ thuộc chéo)
- **Tuyệt đối KHÔNG** được phép import code từ `features/A` sang `features/B`. Nếu 2 feature cần dùng chung 1 logic hoặc component, phải chuyển logic/component đó xuống thư mục `shared/` hoặc `core/`.
- **Smart vs Dumb Components**:
  - `Shared Components` phải là "Dumb": Nhận data qua `@Input()`, phát sự kiện qua `@Output()`. Không chứa logic gọi API.
  - `Feature Components` là "Smart": Gọi service, quản lý state, truyền data xuống Dumb components.

## 3. Quy tắc Naming Convention (Đặt tên)
- **Tên file**: Kebab-case. VD: `order-list.component.ts`.
- **Tên class**: PascalCase. VD: `OrderListComponent`.
- **Tên biến & hàm**: CamelCase. VD: `getUserProfile()`, `totalAmount`.
- **Tên interface**: Bắt buộc thêm tiền tố/hậu tố hoặc không, nhưng tuân thủ chuẩn: Nên dùng `IUser` hoặc chỉ `User`. Ở dự án này, dùng danh từ chuẩn `User` thay vì `IUser`.
- **Boolean variables**: Bắt buộc bắt đầu bằng `is`, `has`, `should`. VD: `isLoading`, `hasError`.

## 4. RxJS & Quản lý State
- Hạn chế tối đa sử dụng `.subscribe()` lồng nhau (Callback hell). Sử dụng các pipe operators như `switchMap`, `mergeMap`, `concatMap`.
- Ưu tiên sử dụng `AsyncPipe` trong HTML template thay vì subscribe thủ công trong TS để tự động dọn dẹp bộ nhớ (Memory leak prevention).
- Mọi `Subject` hoặc `Subscription` tạo bằng tay bắt buộc phải được `unsubscribe()` trong `ngOnDestroy`.
- Bắt đầu dần sử dụng **Angular Signals** (`signal`, `computed`, `effect`) cho UI state đồng bộ.

## 5. Unit Testing & QA
- **TDD / Đủ coverage**: Mỗi component, service sinh ra bắt buộc phải đi kèm file `.spec.ts`.
- **Test Cô lập (Isolated Tests)**: Khi test Smart Component, phải Mock/Spy toàn bộ các Services được inject vào, không gọi API thật.
- Chỉ báo cáo hoàn thành task khi lệnh `ng test` trả về pass 100% không có lỗi.

## 6. CSS & Style
- Sử dụng **Tailwind CSS**. Hạn chế viết custom CSS vào file `.scss` trừ khi thật sự cần thiết (như các animation cực kỳ phức tạp).
- Không lạm dụng `@apply`. Code CSS utility trực tiếp trên HTML để dễ tracking.

---
> Mọi sai lầm và lỗi phát sinh trong quá trình phát triển sẽ được ghi log vào `.agents\memories` để rút kinh nghiệm liên tục.
