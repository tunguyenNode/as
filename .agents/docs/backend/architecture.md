# System Architecture — Backend

> NestJS + TypeORM | 2026-04-27

---

## High-Level Architecture

```
                    ┌─────────────────────────────────────┐
                    │           Cloudflare CDN             │
                    └──────────────┬──────────────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
     ┌────────▼────────┐  ┌────────▼────────┐  ┌───────▼────────┐
     │   lenful.com    │  │seller.lenful.com│  │api.lenful.com  │
     │  (Angular SSR)  │  │  (Angular SPA)  │  │  (NestJS +     │
     │  Vercel/CF Pages│  │  Vercel/CF Pages│  │  Apollo GQL)   │
     └─────────────────┘  └─────────────────┘  └───────┬────────┘
                                                        │
                          ┌─────────────────────────────┤
                          │                             │
                 ┌────────▼────────┐          ┌────────▼────────┐
                 │   PostgreSQL 16  │          │    Redis 7       │
                 │  (TypeORM ORM)   │          │  (Cache/Queue)   │
                 └─────────────────┘          └────────┬────────┘
                                                       │
                                              ┌────────▼────────┐
                                              │   BullMQ Workers │
                                              │  (Background Jobs)│
                                              └─────────────────┘
```

## API Endpoints

```
api.lenful.com/graphql          → GraphQL (GET: playground, POST: queries)
api.lenful.com/graphql/ws       → WebSocket (subscriptions via graphql-ws)
api.lenful.com/webhooks/shopify → Shopify webhook receiver
api.lenful.com/webhooks/stripe  → Stripe webhook receiver
api.lenful.com/webhooks/casso   → Casso/VietQR webhook receiver
api.lenful.com/health           → Health check { status, db, redis }
api.lenful.com/metrics          → Prometheus metrics (internal only)
```

## NestJS Application Bootstrap

```ts
// main.ts
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'
import * as cookieParser from 'cookie-parser'
import helmet from 'helmet'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  app.use(helmet())
  app.use(cookieParser())
  app.enableCors({
    origin: [process.env.MARKETING_URL!, process.env.DASHBOARD_URL!],
    credentials: true,
  })
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }))

  await app.listen(process.env.PORT ?? 4000)
}
bootstrap()
```

## AppModule Structure

```ts
// app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({ useFactory: databaseConfig }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: 'schema.gql',
      sortSchema: true,
      subscriptions: { 'graphql-ws': true },
      context: ({ req, res }) => ({ req, res }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    BullModule.forRootAsync({ useFactory: redisConfig }),
    ScheduleModule.forRoot(),
    // Domain modules
    AuthModule, UsersModule, CatalogModule, DesignsModule,
    OrdersModule, WalletModule, StoresModule, NotificationsModule,
    DisputesModule, ContentModule,
  ],
})
export class AppModule {}
```

## Service Boundaries

### GraphQL API (NestJS + Apollo)
- Handles all client requests (queries, mutations, subscriptions)
- Stateless — scales horizontally
- Reads JWT from httpOnly cookie on every request via `JwtAuthGuard`
- Context: `{ req, res, user }` — user injected by guard

### Background Workers (BullMQ Processors)
- Separate NestJS worker app or same app with `@Processor()` decorators
- Queues:
  - `email` — send transactional emails
  - `design-processing` — CMYK conversion, thumbnail generation
  - `order-fulfillment` — push orders to print provider
  - `shopify-sync` — sync products/orders from Shopify
  - `notifications` — fan-out push notifications
  - `wallet-reconciliation` — daily balance reconciliation

### Webhook Receivers (NestJS Controllers)
- Verify signatures before processing
- Enqueue to BullMQ — never process inline
- Return 200 immediately

---

## Database Architecture

### TypeORM DataSource Config

```ts
// config/database.config.ts
export const databaseConfig = (): TypeOrmModuleOptions => ({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
  synchronize: false,  // always false in production
  logging: process.env.NODE_ENV === 'development',
  extra: {
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
})
```

### Read Replicas (Phase 2+)
- Write: primary PostgreSQL DataSource
- Read (analytics, reports): read replica DataSource
- TypeORM supports multiple named connections

### Redis Usage

| Key Pattern | TTL | Purpose |
|-------------|-----|---------|
| `session:{userId}` | 7d | User session data |
| `rate:{ip}` | 60s | Rate limit counter |
| `otp:{email}` | 10m | Email OTP |
| `upload-url:{key}` | 15m | Pre-signed URL tracking |
| `wallet-lock:{userId}` | 30s | Distributed lock for wallet ops |
| `exchange-rate:{pair}` | 1h | Cached exchange rates |

---

## DataLoader Pattern (N+1 Prevention)

```ts
// modules/orders/orders.loader.ts
import DataLoader from 'dataloader'
import { Injectable, Scope } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, In } from 'typeorm'
import { OrderLineItem } from '../entities/order-line-item.entity'

@Injectable({ scope: Scope.REQUEST })
export class OrdersLoader {
  constructor(
    @InjectRepository(OrderLineItem)
    private lineItemRepo: Repository<OrderLineItem>,
  ) {}

  readonly lineItemsByOrderId = new DataLoader<string, OrderLineItem[]>(
    async (orderIds: readonly string[]) => {
      const items = await this.lineItemRepo.find({
        where: { orderId: In([...orderIds]) },
      })
      return orderIds.map(id => items.filter(i => i.orderId === id))
    },
  )
}
```

---

## Horizontal Scaling

- API: stateless → multiple instances behind load balancer
- Workers: multiple instances, BullMQ handles job distribution
- Sessions: Redis (shared across instances)
- WebSocket subscriptions: Redis pub/sub for cross-instance fan-out

```ts
// graphql subscriptions via Redis pub/sub
import { RedisPubSub } from 'graphql-redis-subscriptions'
import Redis from 'ioredis'

export const pubSub = new RedisPubSub({
  publisher: new Redis(process.env.REDIS_URL),
  subscriber: new Redis(process.env.REDIS_URL),
})
```
