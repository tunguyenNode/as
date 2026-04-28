# Background Jobs — Backend

> BullMQ + @nestjs/bullmq + Redis | 2026-04-27

---

## Queue Registration

```ts
// app.module.ts
BullModule.forRootAsync({
  useFactory: (config: ConfigService) => ({
    connection: { url: config.get('REDIS_URL') },
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 500 },
    },
  }),
  inject: [ConfigService],
})

// Per-module queue registration
BullModule.registerQueue(
  { name: 'email' },
  { name: 'design-processing' },
  { name: 'order-fulfillment' },
  { name: 'shopify-sync' },
  { name: 'notifications' },
  { name: 'wallet-reconciliation' },
)
```

---

## Processors

### Email Processor
```ts
// jobs/email.processor.ts
@Processor('email')
export class EmailProcessor extends WorkerHost {
  constructor(private sesService: SesService) { super() }

  async process(job: Job<EmailJobData>) {
    const { to, template, data } = job.data
    await this.sesService.sendTemplatedEmail(to, template, data)
  }
}
```

**Job types:**
- `welcome` — after registration
- `email-verification` — OTP email
- `password-reset` — reset link
- `order-confirmed` — order placed
- `order-shipped` — tracking number available
- `design-approved` — design approved by staff
- `design-rejected` — design rejected with reason
- `low-balance` — wallet balance below threshold
- `topup-confirmed` — VietQR payment confirmed

### Design Processing Processor
```ts
// jobs/design.processor.ts
@Processor('design-processing', { concurrency: 3 })
export class DesignProcessor extends WorkerHost {
  async process(job: Job<{ designVersionId: string; s3Key: string }>) {
    const { designVersionId, s3Key } = job.data

    const file = await this.s3Service.getObject(s3Key)

    const colorMode = await detectColorMode(file)
    if (colorMode === 'RGB') {
      const cmykFile = await convertToCMYK(file)
      await this.s3Service.putObject(`cmyk/${s3Key}`, cmykFile)
    }

    const thumbnail = await generateThumbnail(file)
    await this.s3Service.putObject(`thumbs/${s3Key}.png`, thumbnail)

    await this.designVersionRepo.update(designVersionId, {
      thumbnailUrl: `${process.env.CDN_URL}/thumbs/${s3Key}.png`,
      processedAt: new Date(),
    })
  }
}
```

### Order Fulfillment Processor
```ts
// jobs/order.processor.ts
@Processor('order-fulfillment', { concurrency: 5 })
export class OrderProcessor extends WorkerHost {
  async process(job: Job<{ orderId: string }>) {
    const { orderId } = job.data
    const order = await this.ordersService.findWithLineItems(orderId)

    await this.walletService.deduct(order.userId, order.totalUsd, orderId)

    const externalOrderId = await this.printProviderService.createOrder(order)

    await this.ordersRepo.update(orderId, {
      status: OrderStatus.IN_PRODUCTION,
      externalOrderId,
    })

    await this.notificationQueue.add('order-in-production', {
      orderId,
      userId: order.userId,
    })
  }
}
```

---

## Enqueueing Jobs

```ts
// Inject queue in service
@Injectable()
export class OrdersService {
  constructor(
    @InjectQueue('order-fulfillment') private orderQueue: Queue,
    @InjectQueue('email') private emailQueue: Queue,
  ) {}

  async createOrder(input: CreateOrderInput, userId: string) {
    const order = await this.saveOrder(input, userId)
    await this.orderQueue.add('fulfill', { orderId: order.id })
    await this.emailQueue.add('order-confirmed', { to: user.email, orderId: order.id })
    return order
  }
}
```

---

## Cron Jobs

```ts
// jobs/cron.service.ts
@Injectable()
export class CronService {
  constructor(
    @InjectQueue('wallet-reconciliation') private walletQueue: Queue,
    @InjectQueue('notifications') private notificationQueue: Queue,
  ) {}

  @Cron('0 2 * * *')  // Daily at 2am UTC
  async dailyReconciliation() {
    await this.walletQueue.add('daily-reconciliation', {}, {
      jobId: 'daily-reconciliation',
    })
  }

  @Cron('0 * * * *')  // Hourly
  async checkPendingTopups() {
    await this.walletQueue.add('check-pending-topups', {}, {
      jobId: 'check-pending-topups',
    })
  }

  @Cron('0 9 * * *')  // Daily at 9am UTC
  async lowBalanceCheck() {
    await this.notificationQueue.add('low-balance-check', {}, {
      jobId: 'low-balance-check',
    })
  }
}
```

---

## Job Retry Policy

| Queue | Attempts | Backoff |
|-------|---------|---------|
| email | 3 | exponential 2s |
| design-processing | 2 | fixed 5s |
| order-fulfillment | 5 | exponential 5s |
| shopify-sync | 3 | exponential 3s |
| notifications | 3 | exponential 1s |

---

## Dead Letter Queue

Failed jobs after max attempts are kept in BullMQ's failed set.
Admin can inspect and retry via BullMQ Board (internal tool at `/admin/queues`).

```ts
// Monitor failed jobs via BullMQ events
@OnWorkerEvent('failed')
onFailed(job: Job, error: Error) {
  this.logger.error(`Job ${job.id} failed: ${error.message}`)
}
```
