# Backend Requirements — Lenful POD Platform

> Tài liệu yêu cầu kỹ thuật Backend | NestJS + TypeORM + PostgreSQL | 2026-04-27

---

## Cấu trúc tài liệu

| File | Nội dung |
|------|---------|
| [tech-stack.md](./tech-stack.md) | Tech stack, tooling, conventions |
| [architecture.md](./architecture.md) | Kiến trúc hệ thống, service boundaries |
| [auth.md](./auth.md) | Authentication, JWT, RBAC (NestJS Guards) |
| [graphql-server.md](./graphql-server.md) | GraphQL server setup (code-first), resolvers |
| [database.md](./database.md) | TypeORM entities, migrations, seeding |
| [background-jobs.md](./background-jobs.md) | BullMQ processors, cron jobs |
| [integrations.md](./integrations.md) | Third-party integrations (Shopify, Stripe, ACB...) |
| [security.md](./security.md) | Security requirements |
| [phase-plan.md](./phase-plan.md) | Kế hoạch triển khai theo phase |

---

## Tổng quan

Backend Lenful là **GraphQL API monolith** (Federation-ready), xây dựng trên **NestJS 10** với **Apollo Server** (code-first), **TypeORM 0.3** + **PostgreSQL 16**, phục vụ cả 2 frontend apps và webhooks từ bên ngoài.

```
api.lenful.com/graphql      → GraphQL endpoint (Apollo Server, code-first)
api.lenful.com/webhooks/*   → Webhook receivers (Shopify, Stripe, ACB...)
api.lenful.com/health       → Health check
```

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Framework | NestJS 10 |
| GraphQL | @nestjs/graphql + Apollo Server 4 (code-first) |
| ORM | TypeORM 0.3 |
| Database | PostgreSQL 16 |
| Cache / Queue | Redis 7 + BullMQ + @nestjs/bullmq |
| Auth | passport-jwt + @nestjs/jwt (httpOnly cookie) |
| Validation | class-validator + class-transformer |
