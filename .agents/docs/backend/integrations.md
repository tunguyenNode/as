# Third-Party Integrations — Backend

> NestJS services wrapping third-party SDKs | 2026-04-27

---

## Shopify

### OAuth Flow
```ts
// modules/stores/shopify.service.ts
@Injectable()
export class ShopifyService {
  constructor(
    private configService: ConfigService,
    private redisService: RedisService,
    @InjectRepository(Store) private storeRepo: Repository<Store>,
    @InjectQueue('shopify-sync') private shopifyQueue: Queue,
  ) {}

  async getAuthUrl(shop: string, userId: string): Promise<string> {
    const state = randomBytes(16).toString('hex')
    await this.redisService.set(`shopify-state:${state}`, userId, 600)
    const shopify = this.buildClient()
    return shopify.auth.buildAuthorizationUrl({ shop, state })
  }

  async handleCallback(query: Record<string, string>): Promise<Store> {
    const { shop, code, state } = query
    const userId = await this.redisService.get(`shopify-state:${state}`)
    if (!userId) throw new UnauthorizedException('Invalid state')

    const shopify = this.buildClient()
    const { accessToken } = await shopify.auth.exchangeCode({ shop, code })

    const store = await this.storeRepo.save({
      userId,
      platform: StorePlatform.SHOPIFY,
      shopDomain: shop,
      accessToken: encrypt(accessToken),
      status: StoreStatus.ACTIVE,
    })

    await this.registerWebhooks(shop, accessToken)
    return store
  }
}
```

### Webhook Verification (NestJS Controller)
```ts
// modules/stores/shopify-webhook.controller.ts
@Controller('webhooks/shopify')
export class ShopifyWebhookController {
  constructor(@InjectQueue('shopify-sync') private shopifyQueue: Queue) {}

  @Post()
  async handle(@Req() req: Request, @Res() res: Response) {
    const hmac = req.headers['x-shopify-hmac-sha256'] as string
    const body = (req as any).rawBody as Buffer

    const computed = createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET!)
      .update(body)
      .digest('base64')

    if (!timingSafeEqual(Buffer.from(hmac), Buffer.from(computed))) {
      return res.status(401).send()
    }

    const topic = req.headers['x-shopify-topic'] as string
    await this.shopifyQueue.add(topic, JSON.parse(body.toString()))
    res.status(200).send('OK')
  }
}
```

---

## AWS S3 (File Upload)

```ts
// integrations/s3.service.ts
@Injectable()
export class S3Service {
  private client = new S3Client({ region: process.env.AWS_REGION })

  async generateUploadUrl(filename: string, contentType: string, userId: string) {
    const key = `designs/${userId}/${Date.now()}-${filename}`
    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET!,
      Key: key,
      ContentType: contentType,
      Metadata: { userId },
    })
    const url = await getSignedUrl(this.client, command, { expiresIn: 900 })
    return { url, key }
  }

  async getObject(key: string): Promise<Buffer> {
    const command = new GetObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key })
    const response = await this.client.send(command)
    return Buffer.from(await response.Body!.transformToByteArray())
  }

  async putObject(key: string, body: Buffer, contentType = 'application/octet-stream') {
    await this.client.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET!,
      Key: key,
      Body: body,
      ContentType: contentType,
    }))
  }
}
```

### S3 Bucket Policy
- Bucket is private (no public access)
- CloudFront distribution serves files via signed URLs
- CORS: allow PUT from `seller.lenful.com`

---

## AWS SES (Email)

```ts
// integrations/ses.service.ts
@Injectable()
export class SesService {
  private client = new SESClient({ region: process.env.AWS_REGION })

  async sendTemplatedEmail(to: string, template: string, data: Record<string, string>) {
    await this.client.send(new SendTemplatedEmailCommand({
      Source: process.env.SES_FROM_EMAIL!,
      Destination: { ToAddresses: [to] },
      Template: template,
      TemplateData: JSON.stringify(data),
    }))
  }
}
```

Email templates stored in SES:
- `welcome`, `email-verification`, `password-reset`
- `order-confirmed`, `order-shipped`, `order-cancelled`
- `design-approved`, `design-rejected`
- `low-balance-warning`, `topup-confirmed`

---

## Casso.vn (VietQR / ACB)

### Webhook Handler
```ts
// modules/wallet/casso-webhook.controller.ts
@Controller('webhooks/casso')
export class CassoWebhookController {
  constructor(@InjectQueue('wallet-reconciliation') private walletQueue: Queue) {}

  @Post()
  async handle(@Req() req: Request, @Res() res: Response) {
    const signature = req.headers['secure-token'] as string
    if (signature !== process.env.CASSO_WEBHOOK_SECRET) {
      return res.status(401).send()
    }

    const { data } = req.body as CassoWebhookPayload
    for (const transaction of data) {
      await this.walletQueue.add('process-topup', {
        bankTransactionId: transaction.id,
        amount: transaction.amount,
        description: transaction.description,
        transactionDate: transaction.when,
      })
    }
    res.status(200).send()
  }
}
```

### Idempotency
```ts
// jobs/wallet-reconciliation.processor.ts
@Processor('wallet-reconciliation')
export class WalletReconciliationProcessor extends WorkerHost {
  async process(job: Job) {
    if (job.name !== 'process-topup') return
    const { bankTransactionId, amount, description } = job.data

    const existing = await this.paymentTxRepo.findOneBy({ externalId: bankTransactionId })
    if (existing) return  // idempotency check

    const userId = parseUserIdFromDescription(description)
    if (!userId) return

    await this.dataSource.transaction(async (manager) => {
      await manager.insert(PaymentTransaction, {
        userId, externalId: bankTransactionId,
        provider: PaymentProvider.VIETQR,
        amountUsd: convertVndToUsd(amount),
        status: PaymentStatus.COMPLETED,
      })
      await manager.increment(WalletAccount, { userId }, 'balance', convertVndToUsd(amount))
    })
  }
}
```

---

## Stripe (Phase 2+)

```ts
// integrations/stripe.service.ts
@Injectable()
export class StripeService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

  async createTopupIntent(amountUsd: number, userId: string) {
    return this.stripe.paymentIntents.create({
      amount: Math.round(amountUsd * 100),
      currency: 'usd',
      metadata: { userId },
    })
  }

  verifyWebhookSignature(payload: Buffer, signature: string) {
    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    )
  }
}
```
