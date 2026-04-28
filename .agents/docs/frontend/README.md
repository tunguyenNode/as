# Frontend Requirements — Lenful POD Platform

> Tài liệu yêu cầu kỹ thuật Frontend | Angular 19 | 2026-04-27

---

## Cấu trúc tài liệu

| File | Nội dung |
|------|---------|
| [tech-stack.md](./tech-stack.md) | Tech stack, tooling, conventions |
| [marketing-site.md](./marketing-site.md) | Requirements cho lenful.com (Angular SSR) |
| [seller-dashboard.md](./seller-dashboard.md) | Requirements cho seller.lenful.com (Angular SPA) |
| [components.md](./components.md) | Component library & design system |
| [state-management.md](./state-management.md) | State management, caching, realtime |
| [phase-plan.md](./phase-plan.md) | Kế hoạch triển khai theo phase |

---

## Tổng quan

Lenful có **2 Angular applications** trong cùng một workspace:

```
lenful.com              → Marketing Site (Angular 19 + SSR, SEO-first)
seller.lenful.com       → Seller Dashboard (Angular 19 SPA, Auth-gated)
```

Cả hai đều kết nối tới cùng 1 GraphQL endpoint: `https://api.lenful.com/graphql`

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Framework | Angular 19 (standalone components, signals) |
| State | NgRx Signal Store |
| GraphQL | Apollo Angular 7 |
| UI | Angular Material 19 + Tailwind CSS |
| SSR | @angular/ssr (Angular Universal) |
| Forms | Angular Reactive Forms + Zod |
