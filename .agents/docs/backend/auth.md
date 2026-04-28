# Authentication & Authorization — Backend

> NestJS JWT + httpOnly Cookie + RBAC | 2026-04-27

---

## Auth Flow

### Login
```
1. POST /graphql { mutation login(input: { email, password }) }
2. Verify email exists + bcrypt.compare(password, hash)
3. Generate JWT: { sub: userId, role, iat, exp }
4. Set httpOnly cookie: Set-Cookie: auth_token=<jwt>; HttpOnly; Secure; SameSite=Lax; Path=/
5. Return { user { id email role } }
```

### Request Auth
```
1. JwtAuthGuard reads cookie: req.cookies.auth_token
2. passport-jwt verifies JWT signature + expiry
3. JwtStrategy.validate() loads user from DB (or Redis cache)
4. Attaches to request: req.user = { id, role, permissions }
5. @CurrentUser() decorator extracts user in resolvers
```

### Logout
```
1. mutation logout
2. Clear cookie: Set-Cookie: auth_token=; Max-Age=0
3. Optionally: add JWT jti to Redis blocklist until expiry
```

---

## NestJS Auth Implementation

### JWT Strategy
```ts
// auth/strategies/jwt.strategy.ts
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.auth_token ?? null,
      ]),
      secretOrKey: configService.get('JWT_SECRET'),
    })
  }

  async validate(payload: JwtPayload) {
    const user = await this.usersService.findById(payload.sub)
    if (!user) throw new UnauthorizedException()
    return { id: user.id, role: user.role }
  }
}
```

### GQL Auth Guard
```ts
// common/guards/gql-auth.guard.ts
@Injectable()
export class GqlAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext) {
    const ctx = GqlExecutionContext.create(context)
    return ctx.getContext().req
  }
}
```

### CurrentUser Decorator
```ts
// common/decorators/current-user.decorator.ts
export const CurrentUser = createParamDecorator(
  (data: unknown, context: ExecutionContext) => {
    const ctx = GqlExecutionContext.create(context)
    return ctx.getContext().req.user
  },
)
```

---

## JWT Structure

```ts
interface JwtPayload {
  sub: string        // userId (UUID)
  role: 'seller' | 'staff' | 'admin' | 'root'
  iat: number        // issued at
  exp: number        // expires at (7 days default)
}
```

### Token Rotation
- Access token: 7 days (httpOnly cookie)
- On each request: if token expires in < 1 day, issue new token silently
- No refresh token needed (httpOnly cookie is already secure)

---

## RBAC Implementation

### Roles
| Role | Description |
|------|-------------|
| `seller` | Regular seller — can only access own data |
| `staff` | Lenful staff — limited admin access |
| `admin` | Full admin access |
| `root` | Super admin — can manage other admins |

### Roles Guard
```ts
// common/guards/roles.guard.ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ])
    if (!roles) return true
    const ctx = GqlExecutionContext.create(context)
    const user = ctx.getContext().req.user
    return roles.includes(user?.role)
  }
}
```

### Usage in Resolvers
```ts
@Resolver(() => Order)
export class OrdersResolver {
  @Query(() => OrderConnection)
  @UseGuards(GqlAuthGuard)
  async orders(@CurrentUser() user: AuthUser, @Args() args: OrdersArgs) {
    return this.ordersService.findByUser(user.id, args)
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('admin', 'root')
  async deleteOrder(@Args('id') id: string) {
    return this.ordersService.delete(id)
  }
}
```

### Data Isolation (Seller)
Every service method that returns seller-owned data must filter by `userId`:
```ts
// CORRECT
async findByUser(userId: string, args: OrdersArgs) {
  return this.orderRepo.find({
    where: { userId, deletedAt: IsNull() },
  })
}

// WRONG — never do this for seller data
async findAll() {
  return this.orderRepo.find()
}
```

### Staff Permissions
Staff have granular permissions stored in `staff_permissions` table:
```ts
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private staffPermissionsService: StaffPermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.get<string[]>('permissions', context.getHandler())
    if (!required) return true
    const ctx = GqlExecutionContext.create(context)
    const user = ctx.getContext().req.user
    return this.staffPermissionsService.hasAll(user.id, required)
  }
}
```

---

## Email Verification

```
1. Register → generate 6-digit OTP
2. Store in Redis: SET otp:{email} {code} EX 600 (10 min)
3. Send email via SES (BullMQ email queue)
4. User submits OTP → verify + delete from Redis
5. Set users.emailVerifiedAt = NOW()
```

---

## Password Reset

```
1. forgotPassword(email) → generate secure token (crypto.randomBytes(32))
2. Store in Redis: SET reset:{token} {userId} EX 3600 (1 hour)
3. Send reset link: https://lenful.com/reset-password?token={token}
4. resetPassword(token, newPassword) → verify token, bcrypt hash, update DB, delete Redis key
```

---

## Security Hardening

- bcrypt rounds: 12
- JWT secret: minimum 256-bit random string
- Cookie flags: `HttpOnly; Secure; SameSite=Lax`
- Rate limit login: 5 attempts per 15 min per IP (ThrottlerGuard)
- Account lockout: after 10 failed attempts, lock for 30 min
- CORS: only allow `lenful.com`, `seller.lenful.com`
- No JWT in localStorage, URL params, or response body
