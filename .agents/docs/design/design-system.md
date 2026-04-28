# Design System — Lenful POD Platform

> Màu sắc, Typography, Spacing, Icons | 2026-04-27

---

## Brand Identity

**Lenful** = Professional + Approachable + Efficient
- Marketing site: trustworthy, conversion-focused, clean
- Seller dashboard: data-dense, workflow-first, minimal distraction

---

## Color Palette

### Primary (Brand Blue)
| Token | Hex | Usage |
|-------|-----|-------|
| `brand-50` | `#f0f9ff` | Light backgrounds, hover states |
| `brand-100` | `#e0f2fe` | Subtle highlights |
| `brand-200` | `#bae6fd` | Borders, dividers |
| `brand-500` | `#0ea5e9` | Primary buttons, links, active states |
| `brand-600` | `#0284c7` | Button hover |
| `brand-700` | `#0369a1` | Button active, dark text on light bg |
| `brand-900` | `#0c4a6e` | Dark mode primary |

### Semantic Colors
| Token | Hex | Usage |
|-------|-----|-------|
| `success-500` | `#22c55e` | Success states, approved badges |
| `success-100` | `#dcfce7` | Success backgrounds |
| `warning-500` | `#f59e0b` | Warning states, pending badges |
| `warning-100` | `#fef3c7` | Warning backgrounds |
| `danger-500` | `#ef4444` | Error states, rejected badges, destructive actions |
| `danger-100` | `#fee2e2` | Error backgrounds |
| `info-500` | `#3b82f6` | Info states, notifications |
| `info-100` | `#dbeafe` | Info backgrounds |

### Neutral (Gray Scale)
| Token | Hex | Usage |
|-------|-----|-------|
| `neutral-50` | `#f8fafc` | Page backgrounds |
| `neutral-100` | `#f1f5f9` | Card backgrounds, sidebar |
| `neutral-200` | `#e2e8f0` | Borders, dividers |
| `neutral-400` | `#94a3b8` | Placeholder text, disabled |
| `neutral-600` | `#475569` | Secondary text |
| `neutral-800` | `#1e293b` | Primary text |
| `neutral-950` | `#020617` | Headings, high contrast |

### Lenful Black (Premium)
| Token | Hex | Usage |
|-------|-----|-------|
| `black-500` | `#18181b` | Premium tier accent |
| `black-gold` | `#d4af37` | Premium badge, crown icon |

---

## Typography

### Font Family
- **Primary:** Inter (Google Fonts) — all UI text
- **Mono:** JetBrains Mono — code, IDs, tracking numbers

### Type Scale
| Name | Size | Line Height | Weight | Usage |
|------|------|------------|--------|-------|
| `text-xs` | 12px | 16px | 400 | Captions, labels |
| `text-sm` | 14px | 20px | 400 | Body small, table cells |
| `text-base` | 16px | 24px | 400 | Body text |
| `text-lg` | 18px | 28px | 500 | Subheadings |
| `text-xl` | 20px | 28px | 600 | Section titles |
| `text-2xl` | 24px | 32px | 700 | Page titles |
| `text-3xl` | 30px | 36px | 700 | Hero subheadings |
| `text-4xl` | 36px | 40px | 800 | Hero headings |
| `text-5xl` | 48px | 52px | 800 | Marketing hero |

### Font Loading
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
```

---

## Spacing System

Base unit: **4px**

| Token | Value | Usage |
|-------|-------|-------|
| `space-1` | 4px | Tight gaps (icon + label) |
| `space-2` | 8px | Small gaps |
| `space-3` | 12px | Form field internal padding |
| `space-4` | 16px | Standard padding |
| `space-5` | 20px | Medium gaps |
| `space-6` | 24px | Section internal spacing |
| `space-8` | 32px | Between sections |
| `space-10` | 40px | Large section gaps |
| `space-12` | 48px | Page section padding |
| `space-16` | 64px | Hero padding |
| `space-24` | 96px | Marketing section gaps |

---

## Shadows

```css
--shadow-sm:  0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-md:  0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-lg:  0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
--shadow-xl:  0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
```

---

## Icons

**Library:** Lucide React (consistent, 24x24 default, stroke-based)

Key icons used:
| Icon | Usage |
|------|-------|
| `Package` | Orders |
| `Palette` | Designs |
| `Store` | Stores |
| `Wallet` | Wallet |
| `Bell` | Notifications |
| `Settings` | Settings |
| `BarChart2` | Analytics |
| `Users` | Customers / Admin |
| `FileText` | Blog / Content |
| `AlertCircle` | Disputes |
| `CheckCircle` | Success |
| `XCircle` | Error / Rejected |
| `Clock` | Pending |
| `Truck` | Shipping |
| `Crown` | Lenful Black premium |

---

## Motion & Animation

- Page transitions: fade (150ms ease-out)
- Modal open: scale 0.95→1 + fade (200ms)
- Toast: slide in from right (250ms)
- Skeleton loading: pulse animation
- Button loading: spinner replace icon (no layout shift)
- Hover: `transition-colors duration-150`

**Principle:** Motion should be subtle and purposeful. Never animate for decoration alone.
