# Sơ đồ Luồng Người dùng Toàn diện (Full User Flow Diagram)

Sơ đồ này tổng hợp toàn bộ 27+ trang của hệ thống Lenful (Marketing Site + Seller Dashboard) dựa trên `system-overview.md`, mô tả cách người dùng điều hướng qua lại giữa các trang.

## Mermaid Flowchart

```mermaid
flowchart TD
    %% Định nghĩa Style
    classDef marketing fill:#f0f5ff,stroke:#3b82f6,stroke-width:2px,color:#1e3a8a
    classDef seller fill:#f8fafc,stroke:#64748b,stroke-width:2px,color:#0f172a
    classDef auth fill:#fef2f2,stroke:#ef4444,stroke-width:2px,color:#7f1d1d
    classDef external fill:#fffbeb,stroke:#f59e0b,stroke-width:2px,color:#78350f

    %% Nhóm Marketing Site
    subgraph Marketing["Marketing Site (lenful.com)"]
        H[/"1. Homepage (/)"/]:::marketing
        HW["2. How It Works (/page/how-it-work)"]:::marketing
        C["3. Catalog (/collections/all)"]:::marketing
        PD["10. Product Detail (/products/{slug})"]:::marketing
        Cart["11. Cart (/cart)"]:::marketing
        CO["12. Checkout (/checkouts)"]:::marketing
        SKU["4. Search SKU (/page/search-sku)"]:::marketing
        Blog["5. Blogs (/pages)"]:::marketing
        Contact["6. Contact Us (/contact-us)"]:::marketing
        Help["7. Help Center (/page/help-center)"]:::marketing
        FAQ["8. FAQs (/page/faqs)"]:::marketing
        Pol["9. Policies (Shipping, Payment, etc.)"]:::marketing
        
        H --> HW
        H --> C
        H --> SKU
        H --> Blog
        H --> Contact
        H --> Help
        C --> PD
        PD --> Cart
        Cart --> CO
        Help --> FAQ
        Help --> Pol
    end

    %% Nhóm Authentication
    subgraph Auth["Authentication (seller.lenful.com)"]
        L[/"13. Login (/login)"/]:::auth
        R["14. Register (/register)"]:::auth
        
        H -->|Sign In / Get Started| L
        CO -->|Create Account| R
        L <--> R
    end

    %% Nhóm Seller Dashboard
    subgraph Dashboard["Seller Dashboard (seller.lenful.com)"]
        DB[/"15. Dashboard (/)"/]:::seller
        
        subgraph Orders["Order Management"]
            OL["16. Orders List (/orders/list)"]:::seller
            OI["17. Import Orders (/orders/import)"]:::seller
            TR["18. Tracking (/tracking)"]:::seller
            CU["19. Customers (/customers)"]:::seller
        end
        
        subgraph Design["Assets"]
            DS["20. Design SKU (/designs/design-sku)"]:::seller
            GL["21. Gallery (/designs/gallery)"]:::seller
        end
        
        subgraph Finance["Finance"]
            FW["22. Wallet (/finance/wallet)"]:::seller
            FR["23. Revenue (/finance/revenue)"]:::seller
        end
        
        subgraph Store["Store & Products"]
            SP["24. Products Catalog (/products)"]:::seller
            EX["25. Export Center (/export)"]:::seller
            SI["26. Store Integrations (/stores/*)"]:::seller
        end
        
        subgraph Premium["Extra"]
            CT["27. Contest (/contest)"]:::seller
            LB["28. Lenful Black (/lenful-black)"]:::seller
        end
        
        L -->|Login Success| DB
        R -->|Register Success| DB
        
        DB --> OL
        DB --> OI
        DB --> TR
        DB --> CU
        
        DB --> DS
        DB --> GL
        
        DB --> FW
        DB --> FR
        
        DB --> SP
        DB --> EX
        DB --> SI
        
        DB --> CT
        DB --> LB
    end
    
    %% Kết nối
    SP -->|Create Design| DS
    OL -->|Topup needed| FW
    SI -->|Shopify/TikTok| ExternalStore[/"Third-Party Stores"/]:::external
```

## Giải thích Luồng Người dùng (User Flow)

1. **Khám phá (Discovery):** Khách hàng vãng lai vào **Homepage**, truy cập **Catalog** để xem sản phẩm, đọc **Policies/Help** để biết chính sách. Khách có thể xem **Product Detail** và thử vào **Cart/Checkout**.
2. **Chuyển đổi (Conversion):** Từ Marketing Site, khi khách muốn trở thành Seller hoặc lưu đơn hàng, họ sẽ click "Sign In" hoặc "Register", hệ thống điều hướng sang trang **Authentication** của Seller.
3. **Quản lý (Management):** 
   - Sau khi đăng nhập, Seller vào **Dashboard** (Hub trung tâm).
   - Từ Dashboard, Seller có 4 luồng chính:
     - **Quản lý Đơn (Orders/Tracking):** Xử lý đơn tay hoặc import.
     - **Quản lý Tài sản (Design/Products):** Tạo SKU thiết kế từ các sản phẩm gốc.
     - **Tài chính (Wallet/Revenue):** Nạp tiền (Topup) để hệ thống tự động trừ tiền khi đơn hàng fulfillment.
     - **Tích hợp (Store Integrations):** Kết nối Shopify/TikTok để lấy đơn tự động.
