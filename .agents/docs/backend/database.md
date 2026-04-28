# Database Requirements — Backend

> PostgreSQL 16 + TypeORM 0.3 | 2026-04-27

---

## TypeORM Entity Example

```ts
// database/entities/user.entity.ts
import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, DeleteDateColumn, OneToOne,
} from 'typeorm'

export enum UserRole {
  SELLER = 'seller',
  STAFF = 'staff',
  ADMIN = 'admin',
  ROOT = 'root',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ unique: true, length: 255 })
  email: string

  @Column({ name: 'password_hash', length: 255, nullable: true })
  passwordHash: string

  @Column({ name: 'full_name', length: 255 })
  fullName: string

  @Column({ type: 'enum', enum: UserRole, default: UserRole.SELLER })
  role: UserRole

  @Column({ name: 'email_verified_at', type: 'timestamptz', nullable: true })
  emailVerifiedAt: Date | null

  @Column({ name: 'avatar_url', type: 'text', nullable: true })
  avatarUrl: string | null

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, unknown>

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null
}
```

---

## Migration Strategy

```bash
# Generate migration from entity changes
pnpm typeorm migration:generate src/database/migrations/AddUserAvatarUrl -d ormconfig.ts

# Run pending migrations
pnpm typeorm migration:run -d ormconfig.ts

# Revert last migration
pnpm typeorm migration:revert -d ormconfig.ts
```

### ormconfig.ts
```ts
import { DataSource } from 'typeorm'
import { config } from 'dotenv'
config()

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
})
```

### Migration Rules
- Never edit existing migration files
- Each migration is a TypeScript class with `up()` and `down()` methods
- Migrations run in CI before deployment
- `synchronize: false` always in production

---

## Indexes

Critical indexes (beyond PKs and FKs):

```sql
-- Orders: seller's orders by status
CREATE INDEX idx_orders_user_status ON orders(user_id, status) WHERE deleted_at IS NULL;

-- Orders: store orders
CREATE INDEX idx_orders_store ON orders(store_id) WHERE store_id IS NOT NULL;

-- Designs: seller's designs by status
CREATE INDEX idx_designs_user_status ON designs(user_id, status) WHERE deleted_at IS NULL;

-- Products: catalog search
CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_category ON products(category_id) WHERE deleted_at IS NULL;

-- Wallet transactions: user's transaction history
CREATE INDEX idx_wallet_tx_account ON wallet_transactions(wallet_account_id, created_at DESC);

-- Blog posts: published posts
CREATE INDEX idx_blog_posts_published ON blog_posts(published_at DESC) WHERE published_at IS NOT NULL;

-- Notifications: unread notifications
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, created_at DESC) WHERE read_at IS NULL;
```

TypeORM index decorator:
```ts
@Entity('orders')
@Index(['userId', 'status'], { where: '"deleted_at" IS NULL' })
export class Order { ... }
```

---

## Soft Deletes

TypeORM `@DeleteDateColumn()` handles soft deletes automatically:

```ts
@Entity('orders')
export class Order {
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null
}
```

```ts
// Soft delete (sets deleted_at)
await this.orderRepo.softDelete(id)

// Restore
await this.orderRepo.restore(id)

// Queries automatically exclude soft-deleted rows
// To include them:
await this.orderRepo.find({ withDeleted: true })
```

Tables with soft delete: `users`, `stores`, `designs`, `orders`, `products`, `blog_posts`, `disputes`

---

## Transactions

Use `DataSource.transaction()` for any multi-table write:

```ts
// Wallet top-up: update balance + insert transaction record
@Injectable()
export class WalletService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(WalletAccount) private walletRepo: Repository<WalletAccount>,
  ) {}

  async topUp(userId: string, amount: number, externalId: string) {
    await this.dataSource.transaction(async (manager) => {
      await manager.increment(WalletAccount, { userId }, 'balance', amount)
      await manager.insert(WalletTransaction, {
        walletAccountId: (await this.walletRepo.findOneBy({ userId }))!.id,
        type: 'TOPUP',
        amount,
        referenceId: externalId,
      })
    })
  }
}
```

---

## Repository Pattern

```ts
// modules/orders/orders.service.ts
@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private orderRepo: Repository<Order>,
  ) {}

  async findByUser(userId: string, args: OrdersArgs) {
    return paginate(this.orderRepo, { userId }, args.first, args.after)
  }

  async findOneByUser(id: string, userId: string) {
    return this.orderRepo.findOne({ where: { id, userId } })
  }
}
```

---

## Seeding

```ts
// database/seeds/index.ts
import { DataSource } from 'typeorm'
import * as bcrypt from 'bcrypt'

export async function seed(dataSource: DataSource) {
  const userRepo = dataSource.getRepository(User)

  await userRepo.save({
    email: 'root@lenful.com',
    passwordHash: await bcrypt.hash('changeme', 12),
    fullName: 'Root Admin',
    role: UserRole.ROOT,
    emailVerifiedAt: new Date(),
  })

  const categoryRepo = dataSource.getRepository(Category)
  await categoryRepo.save([
    { name: 'T-Shirts', slug: 't-shirts' },
    { name: 'Hoodies', slug: 'hoodies' },
    { name: 'Mugs', slug: 'mugs' },
  ])
}
```

---

## Backup Strategy

- Automated daily backups via AWS RDS or managed PostgreSQL
- Point-in-time recovery (PITR) enabled
- Backup retention: 30 days
- Test restore quarterly
- Never backup to same region as primary
