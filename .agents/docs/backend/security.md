# Security Requirements — Backend

> NestJS Security | 2026-04-27

---

## OWASP Top 10 Mitigations

| Risk | Mitigation |
|------|-----------|
| Injection | TypeORM parameterized queries — no raw SQL |
| Broken Auth | httpOnly cookie, bcrypt 12 rounds, ThrottlerGuard on auth |
| Sensitive Data | Encrypt access tokens at rest (AES-256-GCM), HTTPS only |
| XXE | Not applicable (no XML parsing) |
| Broken Access Control | Per-resolver ownership checks, RolesGuard, PermissionsGuard |
| Security Misconfiguration | Helmet headers, CORS whitelist, no debug in prod |
| XSS | GraphQL JSON responses, no HTML rendering in API |
| Insecure Deserialization | class-validator validates all DTOs before use |
| Vulnerable Components | Dependabot alerts, `pnpm audit` in CI |
| Insufficient Logging | NestJS Logger, all auth events logged |

---

## Input Validation

All GraphQL inputs validated via `class-validator` DTOs + global `ValidationPipe`:

```ts
// modules/auth/dto/login.input.ts
@InputType()
export class LoginInput {
  @Field()
  @IsEmail()
  @MaxLength(255)
  email: string

  @Field()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string
}

// modules/auth/dto/register.input.ts
@InputType()
export class RegisterInput {
  @Field()
  @IsEmail()
  @MaxLength(255)
  email: string

  @Field()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/, { message: 'Password must contain uppercase letter' })
  @Matches(/[0-9]/, { message: 'Password must contain a number' })
  password: string

  @Field()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  @Transform(({ value }) => value.trim())
  fullName: string
}
```

---

## Rate Limiting

```ts
// app.module.ts
ThrottlerModule.forRoot([
  { name: 'global', ttl: 60000, limit: 100 },
  { name: 'auth', ttl: 900000, limit: 5 },  // 5 per 15 min for auth
])

// Apply stricter limit to auth resolver
@Resolver()
export class AuthResolver {
  @Mutation(() => AuthResult)
  @Throttle({ auth: { limit: 5, ttl: 900000 } })
  async login(@Args('input') input: LoginInput) { ... }
}
```

---

## Sensitive Data Handling

### Access Tokens (Shopify, etc.)
```ts
// common/utils/crypto.ts
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex') // 32 bytes

export function encrypt(text: string): string {
  const iv = randomBytes(16)
  const cipher = createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`
}

export function decrypt(encrypted: string): string {
  const [ivHex, tagHex, dataHex] = encrypted.split(':')
  const decipher = createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(ivHex, 'hex'))
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'))
  return decipher.update(Buffer.from(dataHex, 'hex')) + decipher.final('utf8')
}
```

### PII in Logs
- Never log passwords, tokens, or full credit card numbers
- Mask email in logs: `u***@example.com`
- NestJS Logger interceptor redacts sensitive fields

---

## HTTP Security Headers

```ts
// main.ts
app.use(helmet({
  contentSecurityPolicy: false,  // API only, no HTML
  crossOriginResourcePolicy: { policy: 'cross-origin' },  // allow CDN
}))
// Helmet adds: X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security, etc.
```

---

## Webhook Security

All webhooks verify signatures before processing:
- Shopify: HMAC-SHA256 of raw body
- Stripe: `stripe.webhooks.constructEvent()` with secret
- Casso: static secret token in header

Use `timingSafeEqual()` for all HMAC comparisons (prevent timing attacks).

```ts
// Raw body middleware needed for webhook signature verification
app.use('/webhooks', express.raw({ type: 'application/json' }))
```

---

## Audit Logging (Phase 3)

```ts
// common/decorators/audit.decorator.ts
export const Audit = (action: string, targetType: string) =>
  SetMetadata('audit', { action, targetType })

// common/interceptors/audit.interceptor.ts
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    @InjectRepository(AuditLog) private auditRepo: Repository<AuditLog>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const audit = this.reflector.get('audit', context.getHandler())
    if (!audit) return next.handle()

    return next.handle().pipe(
      tap(async (result) => {
        const ctx = GqlExecutionContext.create(context)
        const user = ctx.getContext().req.user
        await this.auditRepo.insert({
          userId: user.id,
          action: audit.action,
          targetType: audit.targetType,
          targetId: result?.id,
          ipAddress: ctx.getContext().req.ip,
        })
      }),
    )
  }
}
```
