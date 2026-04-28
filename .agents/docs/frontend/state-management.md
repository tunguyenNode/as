# State Management, Caching & Realtime — Frontend

> Angular 19 + NgRx Signal Store + Apollo Angular | 2026-04-27

---

## Apollo Angular Setup

```ts
// core/graphql/apollo.config.ts
import { ApplicationConfig } from '@angular/core'
import { provideApollo } from 'apollo-angular'
import { ApolloClient, InMemoryCache, HttpLink, split } from '@apollo/client/core'
import { GraphQLWsLink } from '@apollo/client/link/subscriptions'
import { getMainDefinition } from '@apollo/client/utilities'
import { createClient } from 'graphql-ws'

export const apolloConfig: ApplicationConfig['providers'] = [
  provideApollo(() => {
    const httpLink = new HttpLink({ uri: environment.graphqlUrl, credentials: 'include' })

    const wsLink = new GraphQLWsLink(createClient({
      url: environment.graphqlWsUrl,
      connectionParams: () => ({}),  // cookie-based auth, no token needed
    }))

    const splitLink = split(
      ({ query }) => {
        const def = getMainDefinition(query)
        return def.kind === 'OperationDefinition' && def.operation === 'subscription'
      },
      wsLink,
      httpLink,
    )

    return new ApolloClient({
      link: splitLink,
      cache: new InMemoryCache({
        typePolicies: {
          Query: {
            fields: {
              orders: { keyArgs: ['filter'], merge: false },
              designs: { keyArgs: ['filter'], merge: false },
            },
          },
        },
      }),
    })
  }),
]
```

---

## NgRx Signal Store

### Auth Store
```ts
// core/store/auth.store.ts
import { signalStore, withState, withComputed, withMethods } from '@ngrx/signals'
import { computed, inject } from '@angular/core'
import { Apollo } from 'apollo-angular'
import { Router } from '@angular/router'

interface AuthState {
  user: User | null
  loading: boolean
}

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState<AuthState>({ user: null, loading: false }),
  withComputed((store) => ({
    isLoggedIn: computed(() => !!store.user()),
    isAdmin: computed(() => ['admin', 'root'].includes(store.user()?.role ?? '')),
  })),
  withMethods((store, apollo = inject(Apollo), router = inject(Router)) => ({
    async fetchMe() {
      const result = await apollo.query({ query: ME_QUERY }).toPromise()
      patchState(store, { user: result?.data?.me ?? null })
    },
    async logout() {
      await apollo.mutate({ mutation: LOGOUT_MUTATION }).toPromise()
      patchState(store, { user: null })
      router.navigate(['/login'])
    },
  })),
)
```

### Notification Store
```ts
// core/store/notifications.store.ts
export const NotificationsStore = signalStore(
  { providedIn: 'root' },
  withState({ items: [] as Notification[], loading: false }),
  withComputed((store) => ({
    unreadCount: computed(() => store.items().filter(n => !n.readAt).length),
  })),
  withMethods((store, apollo = inject(Apollo)) => ({
    async fetchRecent() {
      const result = await apollo.query({ query: NOTIFICATIONS_QUERY, variables: { first: 20 } }).toPromise()
      patchState(store, { items: result?.data?.notifications.edges.map((e: any) => e.node) ?? [] })
    },
    markRead(id: string) {
      apollo.mutate({ mutation: MARK_NOTIFICATION_READ, variables: { id } }).subscribe()
      patchState(store, {
        items: store.items().map(n => n.id === id ? { ...n, readAt: new Date().toISOString() } : n),
      })
    },
    prependNotification(notification: Notification) {
      patchState(store, { items: [notification, ...store.items()] })
    },
  })),
)
```

### Upload Store (Design Wizard)
```ts
// features/designs/store/upload.store.ts
export const UploadStore = signalStore(
  withState({
    step: 1,
    selectedProduct: null as Product | null,
    selectedVariant: null as ProductVariant | null,
    uploadedFileKey: null as string | null,
    designName: '',
    notes: '',
  }),
  withMethods((store) => ({
    reset: () => patchState(store, {
      step: 1, selectedProduct: null, selectedVariant: null,
      uploadedFileKey: null, designName: '', notes: '',
    }),
    nextStep: () => patchState(store, { step: store.step() + 1 }),
    prevStep: () => patchState(store, { step: store.step() - 1 }),
  })),
)
```

---

## Realtime Subscriptions

### Global Notification Subscription
```ts
// core/services/global-subscriptions.service.ts
@Injectable({ providedIn: 'root' })
export class GlobalSubscriptionsService {
  private apollo = inject(Apollo)
  private notifStore = inject(NotificationsStore)

  startNotificationSubscription() {
    this.apollo.subscribe({ query: NOTIFICATION_RECEIVED_SUBSCRIPTION })
      .subscribe(({ data }) => {
        if (data?.notificationReceived) {
          this.notifStore.prependNotification(data.notificationReceived)
        }
      })
  }
}
// Called once in AppComponent.ngOnInit()
```

### Order Status Subscription
```ts
// features/orders/components/order-detail/order-detail.component.ts
@Component({ ... })
export class OrderDetailComponent {
  private apollo = inject(Apollo)
  orderId = input.required<string>()
  order = signal<Order | null>(null)

  ngOnInit() {
    this.apollo.subscribe({
      query: ORDER_STATUS_CHANGED_SUBSCRIPTION,
      variables: { orderId: this.orderId() },
    }).subscribe(({ data }) => {
      if (data?.orderStatusChanged) {
        this.order.update(o => o ? { ...o, status: data.orderStatusChanged.status } : o)
      }
    })
  }
}
```

### Wallet Balance Subscription
```ts
// features/wallet/components/wallet-page/wallet-page.component.ts
this.apollo.subscribe({ query: WALLET_BALANCE_UPDATED_SUBSCRIPTION })
  .subscribe(({ data }) => {
    if (data?.walletBalanceUpdated) {
      this.balance.set(data.walletBalanceUpdated.balance)
    }
  })
```

---

## Caching Strategy (Dashboard)

| Data | Cache | Invalidation |
|------|-------|-------------|
| `me` query | NgRx Signal Store | On logout, on profile update |
| Orders list | Apollo InMemoryCache | On new order mutation (refetchQueries) |
| Designs list | Apollo InMemoryCache | On upload/delete |
| Wallet balance | Apollo cache + subscription | On subscription event |
| Notifications | NgRx Signal Store | On subscription event |
| Product catalog | Apollo cache | 1 hour TTL (watchQuery pollInterval) |

### Optimistic Updates
```ts
// Mark notification as read — optimistic
this.apollo.mutate({
  mutation: MARK_NOTIFICATION_READ,
  variables: { id },
  optimisticResponse: {
    markNotificationRead: { __typename: 'Notification', id, readAt: new Date().toISOString() },
  },
}).subscribe()
```

---

## Marketing Site (SSR)

```ts
// marketing/app/app.config.server.ts
import { mergeApplicationConfig } from '@angular/core'
import { provideServerRendering } from '@angular/platform-server'
import { appConfig } from './app.config'

export const config = mergeApplicationConfig(appConfig, {
  providers: [provideServerRendering()],
})
```

```ts
// marketing/app/pages/catalog/catalog.component.ts
@Component({ ... })
export class CatalogComponent {
  private apollo = inject(Apollo)
  products = signal<Product[]>([])

  ngOnInit() {
    // Apollo Angular handles SSR transfer state automatically
    this.apollo.watchQuery({ query: PRODUCTS_QUERY })
      .valueChanges.subscribe(({ data }) => {
        this.products.set(data.products.edges.map((e: any) => e.node))
      })
  }
}
```
