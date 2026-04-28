# Backend Tech Stack — Lenful POD Platform

> NestJS + TypeORM + PostgreSQL | 2026-04-27

---

## Core Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Runtime | **Node.js 20 LTS** | Stable, LTS, ecosystem |
| Framework | **NestJS 10** | Modular, DI container, decorator-based, production-ready |
| GraphQL | **@nestjs/graphql** + **Apollo Server 4** | Code-first schema, NestJS integration |
| Language | **TypeScript 5** | Type safety, codegen compatibility |
| ORM | **TypeORM 0.3** | Decorator-based entities, migrations, NestJS native support |
| Database | **PostgreSQL 16** | JSONB, full-text search, row-level security |
| Cache | **Redis 7** (ioredis) | Session, rate limit, queue, pub/sub |
| Queue | **BullMQ** + **@nestjs/bullmq** | Reliable job processing, retries, cron |
| File Storage | **AWS S3** + pre-signed URLs | Scalable, direct upload from client |
| Email | **AWS SES** | Transactional email |
| CDN | **Cloudflare** | Static assets, DDoS protection |
| Auth | **@nestjs/jwt** + **passport-jwt** (httpOnly cookie) + **bcrypt** | Secure, stateless |
| Validation | **class-validator** + **class-transformer** | DTO validation, NestJS native |
| Testing | **Jest** + **Supertest** + **@nestjs/testing** | Unit + integration tests |
| Linting | **ESLint** + **Prettier** | Consistent code style |
| Package Manager | **pnpm** | Fast, disk-efficient |
| Container | **Docker** + **Docker Compose** | Local dev + production |

---

## Project Structure

```
api/
├── src/
│   ├── main.ts                    # NestJS bootstrap
│   ├── app.module.ts              # Root module
│   ├── config/                    # ConfigModule, env validation
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   ├── redis.config.ts
│   │   └── jwt.config.ts
│   ├── database/
│   │   ├── entities/              # TypeORM entity classes
│   │   ├── migrations/            # Generated migration files
│   │   └── seeds/                 # Seed scripts
│   ├── common/
│   │   ├── decorators/            # @CurrentUser, @Roles, @Permissions
│   │   ├── guards/                # JwtAuthGuard, RolesGuard, GqlAuthGuard
│   │   ├── interceptors/          # LoggingInterceptor, TransformInterceptor
│   │   ├── filters/               # GqlExceptionFilter, AllExceptionsFilter
│   │   └── pagination/            # Relay cursor pagination helpers
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── catalog/
│   │   ├── designs/
│   │   ├── orders/
│   │   ├── wallet/
│   │   ├── stores/
│   │   ├── notifications/
│   │   ├── disputes/
│   │   └── content/
│   ├── graphql/
│   │   ├── scalars/               # DateTime, JSON, Upload scalars
│   │   └── schema.gql             # Auto-generated (code-first)
│   └── jobs/
│       ├── email.processor.ts
│       ├── design.processor.ts
│       ├── order.processor.ts
│       ├── shopify-sync.processor.ts
│       └── wallet-reconciliation.processor.ts
├── test/
│   ├── unit/
│   └── e2e/
├── Dockerfile
├── docker-compose.yml
└── ormconfig.ts
```

---

## NestJS Module Structure

Each domain module follows this pattern:

```
modules/orders/
├── orders.module.ts
├── orders.resolver.ts       # @Resolver() — GraphQL queries/mutations
├── orders.service.ts        # @Injectable() — business logic
├── orders.loader.ts         # DataLoader (N+1 prevention)
├── dto/
│   ├── create-order.input.ts   # @InputType()
│   ├── order.type.ts           # @ObjectType()
│   └── order-connection.type.ts
└── entities/
    └── order.entity.ts         # @Entity() TypeORM
```

---

## Key Dependencies (package.json)

```json
{
  "dependencies": {
    "@nestjs/common": "^10.0.0",
    "@nestjs/core": "^10.0.0",
    "@nestjs/platform-express": "^10.0.0",
    "@nestjs/graphql": "^12.0.0",
    "@nestjs/apollo": "^12.0.0",
    "@nestjs/typeorm": "^10.0.0",
    "@nestjs/jwt": "^10.0.0",
    "@nestjs/passport": "^10.0.0",
    "@nestjs/bullmq": "^10.0.0",
    "@nestjs/schedule": "^4.0.0",
    "@nestjs/config": "^3.0.0",
    "@nestjs/throttler": "^5.0.0",
    "typeorm": "^0.3.20",
    "pg": "^8.11.0",
    "apollo-server-express": "^3.13.0",
    "graphql": "^16.8.0",
    "graphql-subscriptions": "^2.0.0",
    "graphql-ws": "^5.14.0",
    "dataloader": "^2.2.2",
    "ioredis": "^5.3.0",
    "bullmq": "^5.0.0",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "bcrypt": "^5.1.1",
    "class-validator": "^0.14.0",
    "class-transformer": "^0.5.1",
    "helmet": "^7.1.0",
    "@aws-sdk/client-s3": "^3.500.0",
    "@aws-sdk/s3-request-presigner": "^3.500.0",
    "@aws-sdk/client-ses": "^3.500.0",
    "cookie-parser": "^1.4.6",
    "reflect-metadata": "^0.2.0"
  }
}
```

---

## Environment Variables

```env
# Server
NODE_ENV=production
PORT=4000

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/lenful
REDIS_URL=redis://localhost:6379

# Auth
JWT_SECRET=<256-bit random>
JWT_EXPIRES_IN=7d
COOKIE_SECRET=<256-bit random>

# AWS
AWS_REGION=ap-southeast-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
S3_BUCKET=lenful-uploads
SES_FROM_EMAIL=noreply@lenful.com

# Shopify
SHOPIFY_API_KEY=...
SHOPIFY_API_SECRET=...
SHOPIFY_WEBHOOK_SECRET=...

# Stripe
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...

# Casso (VietQR)
CASSO_API_KEY=...
CASSO_WEBHOOK_SECRET=...

# App URLs
MARKETING_URL=https://lenful.com
DASHBOARD_URL=https://seller.lenful.com
API_URL=https://api.lenful.com
```

---

## Conventions

### Error Handling
- GraphQL errors use Union Result pattern: `... on XxxError { code message }`
- HTTP errors (webhooks): standard HTTP status codes
- NestJS `GqlExceptionFilter` catches all unhandled exceptions
- Never expose stack traces in production

### Logging
- **@nestjs/common Logger** — structured logs per module
- Request ID propagated via `AsyncLocalStorage`
- Log levels: `error`, `warn`, `log`, `debug`, `verbose`

### Database Queries
- All queries via TypeORM Repository / QueryBuilder — no raw SQL except migrations
- Transactions for multi-table writes via `DataSource.transaction()`
- Soft deletes: `@DeleteDateColumn()` + `withDeleted(false)` in queries

### Security
- Rate limiting: `@nestjs/throttler` — 100 req/min per IP
- CORS: allow only `lenful.com`, `seller.lenful.com`
- Helmet: security headers via `helmet` middleware
- Input validation: `class-validator` on all DTOs via `ValidationPipe`
- SQL injection: impossible via TypeORM parameterized queries
