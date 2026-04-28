# Frontend Tech Stack — Lenful POD Platform

> Angular 19 (latest) | 2026-04-27

---

## Unified Angular Architecture

Lenful sử dụng **một Angular workspace** với hai ứng dụng:

| App | Domain | Mode | Purpose |
|-----|--------|------|---------|
| `marketing` | `lenful.com` | SSR (Angular Universal) | Marketing site, SEO-first |
| `dashboard` | `seller.lenful.com` | SPA (CSR) | Seller dashboard, auth-gated |

---

## Core Stack

| Layer | Choice | Version |
|-------|--------|---------|
| Framework | **Angular** | 19.x (latest) |
| Language | **TypeScript** | 5.x |
| Styling | **Tailwind CSS** | 3.x |
| UI Components | **Angular Material** + custom components | 19.x |
| GraphQL Client | **Apollo Angular** (`apollo-angular`) | 7.x |
| State Management | **NgRx Signals** (Signal Store) | 19.x |
| Forms | **Angular Reactive Forms** + **Zod** | — |
| Routing | **Angular Router** (standalone, lazy-loaded) | 19.x |
| SSR | **Angular Universal** (`@angular/ssr`) | 19.x |
| HTTP | **Angular HttpClient** | 19.x |
| Realtime | **GraphQL Subscriptions** (graphql-ws) | — |
| Tables | **Angular CDK Table** + custom | — |
| Charts | **ng2-charts** (Chart.js wrapper) | — |
| Date | **date-fns** | 3.x |
| Icons | **Material Icons** + **Lucide Angular** | — |
| Testing | **Jest** + **Angular Testing Library** | — |
| E2E | **Playwright** | — |
| Linting | **ESLint** + **Prettier** | — |
| Package Manager | **pnpm** | — |
| Build | **Angular CLI** + **esbuild** | — |

---

## Workspace Structure

```
lenful-frontend/
├── projects/
│   ├── marketing/              # lenful.com (SSR)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── app.config.ts
│   │   │   │   ├── app.routes.ts
│   │   │   │   ├── pages/
│   │   │   │   │   ├── home/
│   │   │   │   │   ├── catalog/
│   │   │   │   │   ├── product-detail/
│   │   │   │   │   ├── login/
│   │   │   │   │   └── register/
│   │   │   │   └── shared/
│   │   │   └── server.ts       # Express SSR server
│   │   └── project.json
│   └── dashboard/              # seller.lenful.com (SPA)
│       ├── src/
│       │   ├── app/
│       │   │   ├── app.config.ts
│       │   │   ├── app.routes.ts
│       │   │   ├── core/
│       │   │   │   ├── auth/   # AuthGuard, AuthService
│       │   │   │   ├── graphql/ # Apollo setup
│       │   │   │   └── store/  # NgRx Signal stores
│       │   │   ├── features/
│       │   │   │   ├── orders/
│       │   │   │   ├── designs/
│       │   │   │   ├── wallet/
│       │   │   │   ├── stores/
│       │   │   │   ├── notifications/
│       │   │   │   └── admin/
│       │   │   └── shared/
│       │   │       ├── components/  # UI component library
│       │   │       └── graphql/     # Generated types + operations
│       └── project.json
├── libs/
│   └── ui/                     # Shared UI components (both apps)
├── angular.json
├── package.json
└── codegen.ts                  # GraphQL Code Generator config
```

---

## Angular 19 Key Features Used

| Feature | Usage |
|---------|-------|
| **Standalone Components** | All components — no NgModules |
| **Signals** | Reactive state (`signal()`, `computed()`, `effect()`) |
| **NgRx Signal Store** | Feature-level state management |
| **Control Flow** (`@if`, `@for`, `@switch`) | Templates — replaces `*ngIf`, `*ngFor` |
| **Deferred Loading** (`@defer`) | Lazy-load heavy components (charts, 3D viewer) |
| **Functional Guards** | Route guards as pure functions |
| **inject()** | DI in functions, not just constructors |
| **SSR with hydration** | Marketing site — full hydration support |

---

## GraphQL Code Generation

```ts
// codegen.ts
import type { CodegenConfig } from '@graphql-codegen/cli'

const config: CodegenConfig = {
  schema: 'https://api.lenful.com/graphql',
  documents: ['projects/**/src/**/*.graphql'],
  generates: {
    'projects/dashboard/src/app/shared/graphql/': {
      preset: 'client',
      plugins: ['typescript', 'typescript-operations', 'typescript-apollo-angular'],
    },
  },
}
export default config
```

---

## Environment Variables

```ts
// environments/environment.ts
export const environment = {
  production: false,
  graphqlUrl: 'https://api.lenful.com/graphql',
  graphqlWsUrl: 'wss://api.lenful.com/graphql',
  cdnUrl: 'https://cdn.lenful.com',
}
```

---

## Shared Conventions

### TypeScript
- `strict: true` in tsconfig
- No `any` — use `unknown` + type guards
- Generate types from GraphQL schema via GraphQL Code Generator

### Git Conventions
- Branch: `feat/`, `fix/`, `chore/`
- Commit: Conventional Commits (`feat:`, `fix:`, `docs:`)
- PR: squash merge to `main`

### CI/CD
- GitHub Actions
- Build check + type check + lint on every PR
- Deploy: marketing → Vercel (SSR), dashboard → Cloudflare Pages (SPA)
