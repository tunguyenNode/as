# Component Library & Design System — Frontend

> Angular 19 + Angular Material + Tailwind CSS | 2026-04-27

---

## Design Tokens

### Colors
```ts
// tailwind.config.ts
colors: {
  brand: {
    50:  '#f0f9ff',
    100: '#e0f2fe',
    500: '#0ea5e9', // primary
    600: '#0284c7',
    700: '#0369a1',
    900: '#0c4a6e',
  },
  success: { 500: '#22c55e', 100: '#dcfce7' },
  warning: { 500: '#f59e0b', 100: '#fef3c7' },
  danger:  { 500: '#ef4444', 100: '#fee2e2' },
  neutral: { /* gray scale 50-950 */ },
}
```

### Typography
```ts
fontFamily: {
  sans: ['Inter', 'system-ui', 'sans-serif'],
  mono: ['JetBrains Mono', 'monospace'],
}
// Scale: text-xs(12) sm(14) base(16) lg(18) xl(20) 2xl(24) 3xl(30) 4xl(36)
```

### Spacing
- Base unit: 4px
- Scale: 1(4px) 2(8px) 3(12px) 4(16px) 6(24px) 8(32px) 12(48px) 16(64px)

---

## Component Catalog

### Atoms

#### Button
```ts
// libs/ui/src/button/button.component.ts
@Component({
  selector: 'ui-button',
  standalone: true,
  template: `
    <button
      [class]="buttonClasses()"
      [disabled]="disabled() || loading()"
      [attr.aria-busy]="loading()"
    >
      @if (loading()) { <mat-spinner diameter="16" /> }
      <ng-content />
    </button>
  `,
})
export class ButtonComponent {
  variant = input<'primary' | 'secondary' | 'ghost' | 'danger'>('primary')
  size = input<'sm' | 'md' | 'lg'>('md')
  loading = input(false)
  disabled = input(false)

  buttonClasses = computed(() => /* tailwind classes based on variant/size */)
}
```

#### Badge
```ts
// Variants: success | warning | danger | info | neutral
// Used for: order status, design status, store status
@Component({
  selector: 'ui-badge',
  standalone: true,
  template: `<span [class]="badgeClasses()"><ng-content /></span>`,
})
export class BadgeComponent {
  variant = input<'success' | 'warning' | 'danger' | 'info' | 'neutral'>('neutral')
}
```

#### Input / Textarea / Select
- Wraps Angular Material `mat-form-field` with Tailwind styling
- Consistent height: 40px (md), 32px (sm)
- Error state: red border + error message below via `mat-error`
- Label always above input

#### Avatar
- Sizes: sm(24px) md(32px) lg(40px) xl(64px)
- Fallback: initials on colored background

### Molecules

#### FormField
```ts
@Component({
  selector: 'ui-form-field',
  standalone: true,
  template: `
    <mat-form-field [appearance]="'outline'" class="w-full">
      <mat-label>{{ label() }}</mat-label>
      <ng-content />
      @if (error()) {
        <mat-error>{{ error() }}</mat-error>
      }
    </mat-form-field>
  `,
})
export class FormFieldComponent {
  label = input.required<string>()
  error = input<string | null>(null)
}
```

#### DataTable
```ts
// Wraps Angular CDK Table
@Component({
  selector: 'ui-data-table',
  standalone: true,
  imports: [CdkTableModule, MatPaginatorModule, MatSortModule],
})
export class DataTableComponent<T> {
  columns = input.required<ColumnDef<T>[]>()
  data = input.required<T[]>()
  loading = input(false)
  totalCount = input(0)
  pageChange = output<PageEvent>()
}
```

#### Modal / Dialog
- Uses `MatDialog` from Angular Material
- Accessible (focus trap, ESC to close, aria-modal)
- Sizes: sm(400px) md(560px) lg(720px) full

#### Toast / Snackbar
- Uses `MatSnackBar` from Angular Material
- Types: success, error, warning, info via custom panel classes
- Auto-dismiss: 4s (success/info), persistent (error)

#### Dropdown Menu
- Uses `MatMenu` from Angular Material
- Trigger: button or avatar
- Items: icon + label, divider, destructive item (red)

### Organisms

#### PageHeader
```ts
@Component({
  selector: 'ui-page-header',
  standalone: true,
  template: `
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-semibold">{{ title() }}</h1>
        @if (subtitle()) { <p class="text-neutral-500 mt-1">{{ subtitle() }}</p> }
      </div>
      <ng-content select="[actions]" />
    </div>
  `,
})
export class PageHeaderComponent {
  title = input.required<string>()
  subtitle = input<string>()
}
```

#### Sidebar (Dashboard)
- Angular Material `mat-sidenav` + custom nav items
- Active state via `RouterLinkActive`
- Collapse to icon-only on mobile via `MatSidenav` mode toggle
- Bottom: user avatar + logout

#### OrderStatusTimeline
- Vertical timeline using Angular CDK Stepper (custom styled)
- Each step: icon, label, timestamp
- Current step highlighted, future steps grayed out

#### DesignUploadWizard
- Angular Material `MatStepper` (linear mode)
- Step indicator at top
- Back / Next buttons
- Validation via Reactive Forms before advancing
- Progress saved in `UploadStore` (NgRx Signal Store)

#### WalletCard
- Balance (large number, signal-driven)
- Currency: USD
- Top Up button → `MatDialog`
- Last transaction preview

---

## Accessibility Requirements

- All interactive elements keyboard-navigable (Tab, Enter, Space, Escape)
- Angular Material components are ARIA-compliant by default
- Focus visible outline on all focusable elements
- Color contrast ratio ≥ 4.5:1 for normal text, ≥ 3:1 for large text
- Form errors announced via `mat-error` (aria-live)
- Images have meaningful `alt` text (decorative images: `alt=""`)
- Modal focus trap via `MatDialog` (built-in)
- Skip-to-content link at top of page

---

## Responsive Breakpoints

| Name | Width | Layout |
|------|-------|--------|
| mobile | < 640px | Single column, hamburger nav |
| tablet | 640–1024px | 2-column grid, collapsible sidebar |
| desktop | > 1024px | Full layout, expanded sidebar |

### Dashboard Sidebar behavior
- Desktop: always visible (240px wide) — `MatSidenav mode="side"`
- Tablet: collapsible (icon-only = 64px)
- Mobile: drawer (slides in from left) — `MatSidenav mode="over"`
