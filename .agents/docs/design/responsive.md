# Responsive & Accessibility Requirements

> 2026-04-27

---

## Breakpoints

| Name | Min Width | Target Devices |
|------|-----------|---------------|
| `sm` | 640px | Large phones (landscape) |
| `md` | 768px | Tablets |
| `lg` | 1024px | Small laptops |
| `xl` | 1280px | Desktops |
| `2xl` | 1536px | Large monitors |

**Mobile-first:** base styles = mobile, then override at breakpoints.

---

## Marketing Site Responsive Behavior

### Header
- Desktop: horizontal nav + CTA buttons
- Mobile: hamburger → full-screen drawer menu

### Hero
- Desktop: 2-column (text left, image right)
- Mobile: stacked (image top, text bottom)

### Product Grid
- Desktop: 4 columns
- Tablet: 3 columns
- Mobile: 2 columns

### Pricing Cards
- Desktop: 3 columns side by side
- Mobile: stacked, most popular card first

### Footer
- Desktop: 4-column grid
- Mobile: stacked accordion sections

---

## Seller Dashboard Responsive Behavior

### Sidebar
- Desktop (≥1024px): always visible, 240px wide
- Tablet (768-1023px): collapsed to 64px (icons only), hover to expand
- Mobile (<768px): hidden, toggle via hamburger → slide-in drawer with overlay

### Dashboard Widgets
- Desktop: 5-column stat row
- Tablet: 3-column + 2-column
- Mobile: 2-column grid

### DataTable
- Desktop: all columns visible
- Tablet: hide less important columns (e.g., hide "Ngày" column)
- Mobile: card view instead of table (each row becomes a card)

### Order Detail
- Desktop: 2-column (items left, timeline right)
- Mobile: stacked (items top, timeline bottom)

---

## Accessibility Requirements

### Keyboard Navigation
- All interactive elements reachable via Tab
- Logical tab order (left-to-right, top-to-bottom)
- Skip-to-content link: first focusable element on every page
- Modal: trap focus inside, return focus to trigger on close
- Dropdown menus: arrow keys to navigate items, Escape to close

### Screen Reader Support
- Semantic HTML: `<nav>`, `<main>`, `<header>`, `<footer>`, `<section>`, `<article>`
- Headings: proper hierarchy (h1 → h2 → h3, no skipping)
- Images: meaningful `alt` text; decorative images `alt=""`
- Icon-only buttons: `aria-label` required
- Status badges: `role="status"` or `aria-label` with full text
- Loading states: `aria-busy="true"` on loading containers
- Form errors: `aria-describedby` linking input to error message
- Live regions: `aria-live="polite"` for toast notifications

### Color & Contrast
- Normal text (< 18px): contrast ratio ≥ 4.5:1
- Large text (≥ 18px bold or ≥ 24px): contrast ratio ≥ 3:1
- UI components (borders, icons): contrast ratio ≥ 3:1
- Never use color alone to convey information (always pair with icon or text)
- Status badges: icon + color + text label (not color alone)

### Focus Indicators
```css
/* Visible focus ring on all interactive elements */
:focus-visible {
  outline: 2px solid #0ea5e9;
  outline-offset: 2px;
  border-radius: 4px;
}
```

### Touch Targets
- Minimum touch target: 44×44px (iOS HIG / WCAG 2.5.5)
- Spacing between adjacent targets: ≥ 8px

### Motion
- Respect `prefers-reduced-motion`:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Language
- `<html lang="vi">` for Vietnamese content
- `lang` attribute on any English sections

---

## Browser Support

| Browser | Version |
|---------|---------|
| Chrome | Last 2 versions |
| Firefox | Last 2 versions |
| Safari | Last 2 versions |
| Edge | Last 2 versions |
| Mobile Safari (iOS) | iOS 15+ |
| Chrome Android | Last 2 versions |

No IE11 support required.
