# Marketing Site Requirements — lenful.com

> Angular 17+ SSR | 2026-04-27

---

## Pages & Routes

### Public Pages

| Route | Component | SSR/SSG | Priority |
|-------|-----------|---------|---------|
| `/` | `HomePage` | SSG | P0 |
| `/products` | `CatalogPage` | SSG + ISR | P0 |
| `/products/[slug]` | `ProductDetailPage` | SSG + ISR | P0 |
| `/pricing` | `PricingPage` | SSG | P0 |
| `/blog` | `BlogListPage` | SSG + ISR | P1 |
| `/blog/[slug]` | `BlogPostPage` | SSG + ISR | P1 |
| `/about` | `AboutPage` | SSG | P2 |
| `/contact` | `ContactPage` | SSR | P2 |
| `/login` | `LoginPage` | CSR | P0 |
| `/register` | `RegisterPage` | CSR | P0 |
| `/forgot-password` | `ForgotPasswordPage` | CSR | P1 |
| `/reset-password` | `ResetPasswordPage` | CSR | P1 |

### SEO Requirements
- `<title>` + `<meta description>` per page via `generateMetadata()`
- Open Graph tags for blog posts and product pages
- `sitemap.xml` auto-generated from products + blog posts
- `robots.txt` — allow all except `/api/`
- Structured data (JSON-LD) for products and blog posts
- Canonical URLs on all pages

---

## Page Specs

### HomePage `/`

**Sections (top to bottom):**
1. Hero — headline, subheadline, CTA "Bắt đầu miễn phí", background image/video
2. How It Works — 3 steps: Upload Design → Connect Store → Auto Fulfill
3. Product Showcase — grid of 6-8 featured products (from catalog)
4. Integrations — Shopify, WooCommerce, Amazon, TikTok logos
5. Pricing Teaser — 3 plan cards (Free / Pro / Black), CTA to `/pricing`
6. Testimonials — 3-4 seller quotes
7. CTA Banner — "Đăng ký ngay, miễn phí mãi mãi"
8. Footer

**Data fetching:**
```ts
// src/app/home.component.ts
@Component({
  // ...
})
export class HomeComponent implements OnInit {
  featuredProducts$ = this.apollo.watchQuery({ query: FEATURED_PRODUCTS }).valueChanges;
}
```

### CatalogPage `/products`

**Features:**
- Filter sidebar: category, product type, print method (DTG/EMB/2D/3D)
- Sort: newest, popular, price asc/desc
- Grid view (default) / List view toggle
- Infinite scroll or pagination (12 per page)
- Search bar (client-side filter or GraphQL `catalogSearch`)

**GraphQL:**
```graphql
query CatalogPage($filter: ProductFilterInput, $first: Int, $after: String) {
  products(filter: $filter, first: $first, after: $after) {
    edges { node { id slug name basePrice images { url } } }
    pageInfo { hasNextPage endCursor }
  }
}
```

### ProductDetailPage `/products/[slug]`

**Sections:**
1. Image gallery (main + thumbnails, zoom on hover)
2. Product info: name, description, base price, available variants
3. Variant selector: size, color swatches
4. Print method info (DTG / EMB / 2D / 3D) with specs
5. Mockup examples
6. Related products (4 items)
7. CTA: "Thêm vào store" → redirect to register/login

**Static generation / SSR Routing:**
```ts
// Sử dụng Angular Router / Angular Universal để render trang chi tiết sản phẩm.
```

### LoginPage `/login`

**Form fields:** email, password
**Features:**
- "Nhớ tôi" checkbox (30-day session)
- "Quên mật khẩu?" link
- Google OAuth button (Phase 2)
- On success: redirect to `seller.lenful.com/dashboard`
- Error states: invalid credentials, account locked, unverified email

**Auth flow:**
```ts
// POST to api.lenful.com/graphql
mutation Login($input: LoginInput!) {
  login(input: $input) {
    ... on LoginSuccess { user { id email role } }
    ... on AuthError { code message }
  }
}
// JWT stored in httpOnly cookie by API
// Redirect to seller dashboard
```

### RegisterPage `/register`

**Form fields:** full name, email, password, confirm password
**Features:**
- Password strength indicator
- Terms of service checkbox
- Email verification flow (send OTP → verify)
- On success: redirect to onboarding flow at seller dashboard

---

## Components

### Layout
- `<RootLayout>` — font, theme provider, Apollo provider
- `<Header>` — logo, nav links, CTA button, mobile hamburger
- `<Footer>` — links, social, copyright

### Shared
- `<ProductCard>` — image, name, price, hover effect
- `<PricingCard>` — plan name, price, features list, CTA
- `<BlogCard>` — thumbnail, title, excerpt, date, author
- `<TestimonialCard>` — quote, avatar, name, store name
- `<IntegrationBadge>` — platform logo + name

### Forms
- `<AuthForm>` — reusable login/register wrapper
- `<ContactForm>` — name, email, message, submit

---

## Performance Requirements
- LCP < 2.5s on 4G mobile
- CLS < 0.1
- FID < 100ms
- Images: WebP, lazy load below fold
- Fonts: `next/font` with `display: swap`
- Bundle: code split per route, no unused CSS
- Critical CSS inlined for above-fold content
