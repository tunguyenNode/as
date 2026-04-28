# GraphQL Server Setup — Backend

> NestJS + Apollo Server (Code-First) | 2026-04-27

---

## GraphQL Module Setup

```ts
// app.module.ts
GraphQLModule.forRoot<ApolloDriverConfig>({
  driver: ApolloDriver,
  autoSchemaFile: join(process.cwd(), 'src/graphql/schema.gql'),
  sortSchema: true,
  playground: process.env.NODE_ENV !== 'production',
  subscriptions: {
    'graphql-ws': {
      onConnect: (context) => {
        const { connectionParams } = context
        // validate JWT from connectionParams for WS auth
      },
    },
  },
  context: ({ req, res }) => ({ req, res }),
  formatError: (error) => ({
    message: error.message,
    code: error.extensions?.code,
    path: error.path,
  }),
})
```

---

## Resolver Pattern (Code-First)

```ts
// modules/orders/orders.resolver.ts
@Resolver(() => Order)
export class OrdersResolver {
  constructor(
    private ordersService: OrdersService,
    private ordersLoader: OrdersLoader,
  ) {}

  @Query(() => OrderConnection)
  @UseGuards(GqlAuthGuard)
  async orders(
    @CurrentUser() user: AuthUser,
    @Args() args: OrdersArgs,
  ): Promise<OrderConnection> {
    return this.ordersService.findByUser(user.id, args)
  }

  @Query(() => Order, { nullable: true })
  @UseGuards(GqlAuthGuard)
  async order(
    @CurrentUser() user: AuthUser,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<Order | null> {
    return this.ordersService.findOneByUser(id, user.id)
  }

  @Mutation(() => CancelOrderResult)
  @UseGuards(GqlAuthGuard)
  async cancelOrder(
    @CurrentUser() user: AuthUser,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<typeof CancelOrderResult> {
    return this.ordersService.cancel(id, user.id)
  }

  @Subscription(() => Order)
  @UseGuards(GqlAuthGuard)
  orderStatusChanged(
    @Args('orderId', { type: () => ID }) orderId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return pubSub.asyncIterator(`ORDER_STATUS_${orderId}`)
  }

  @ResolveField(() => [OrderLineItem])
  async lineItems(@Parent() order: Order) {
    return this.ordersLoader.lineItemsByOrderId.load(order.id)
  }
}
```

---

## ObjectType / InputType (Code-First)

```ts
// modules/orders/dto/order.type.ts
@ObjectType()
export class Order {
  @Field(() => ID)
  id: string

  @Field(() => OrderStatus)
  status: OrderStatus

  @Field(() => Float)
  totalUsd: number

  @Field(() => Date)
  createdAt: Date

  @Field(() => [OrderLineItem])
  lineItems: OrderLineItem[]
}

// modules/orders/dto/create-order.input.ts
@InputType()
export class CreateOrderInput {
  @Field(() => ID)
  @IsUUID()
  designId: string

  @Field(() => ID)
  @IsUUID()
  productVariantId: string

  @Field(() => Int)
  @Min(1)
  @Max(999)
  quantity: number

  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsUUID()
  storeId?: string
}
```

---

## Union Result Pattern

```ts
// modules/orders/dto/cancel-order-result.type.ts
@ObjectType()
export class OrderError {
  @Field(() => OrderErrorCode)
  code: OrderErrorCode

  @Field()
  message: string
}

export const CancelOrderResult = createUnionType({
  name: 'CancelOrderResult',
  types: () => [Order, OrderError] as const,
  resolveType(value) {
    return 'code' in value ? OrderError : Order
  },
})
```

---

## Pagination Helper (Relay Cursor)

```ts
// common/pagination/paginate.ts
export async function paginate<T extends { createdAt: Date }>(
  repo: Repository<T>,
  where: FindOptionsWhere<T>,
  first: number,
  after?: string,
): Promise<Connection<T>> {
  const cursor = after ? decodeCursor(after) : null
  const qb = repo.createQueryBuilder('e').where(where)
  if (cursor) qb.andWhere('e.createdAt > :cursor', { cursor })
  qb.orderBy('e.createdAt', 'ASC').take(first + 1)

  const rows = await qb.getMany()
  const hasNextPage = rows.length > first
  const edges = rows.slice(0, first).map(node => ({
    node,
    cursor: encodeCursor(node.createdAt),
  }))

  return {
    edges,
    pageInfo: {
      hasNextPage,
      hasPreviousPage: !!after,
      startCursor: edges[0]?.cursor ?? null,
      endCursor: edges[edges.length - 1]?.cursor ?? null,
    },
  }
}
```

---

## Custom Scalars

```ts
// graphql/scalars/date.scalar.ts
@Scalar('DateTime', () => Date)
export class DateTimeScalar implements CustomScalar<string, Date> {
  parseValue = (value: string) => new Date(value)
  serialize = (value: Date) => value.toISOString()
  parseLiteral = (ast: ValueNode) =>
    ast.kind === Kind.STRING ? new Date(ast.value) : null
}
```

---

## Exception Filter

```ts
// common/filters/gql-exception.filter.ts
@Catch()
export class GqlExceptionFilter implements GqlExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    if (exception instanceof HttpException) {
      return new GraphQLError(exception.message, {
        extensions: { code: exception.getStatus() },
      })
    }
    if (exception instanceof GraphQLError) return exception
    return new GraphQLError('Internal server error', {
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    })
  }
}
```

---

## Schema Composition

NestJS code-first approach auto-generates `schema.gql` from decorators. Each module registers its own resolvers and types:

```ts
// modules/orders/orders.module.ts
@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderLineItem]),
    BullModule.registerQueue({ name: 'order-fulfillment' }),
  ],
  providers: [OrdersResolver, OrdersService, OrdersLoader],
  exports: [OrdersService],
})
export class OrdersModule {}
```
