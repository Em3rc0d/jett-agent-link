# Design system

All tokens live in `assets/css/tokens.css`.

## Colour
| Token | Value | Use |
|---|---|---|
| `--c-bg` | `#0c0c0e` | page background |
| `--c-surface` / `--c-surface-2` | `#131316` / `#1a1a1e` | alternate sections, cards |
| `--c-line` / `--c-line-strong` | `#2c2c31` / `#46464d` | hairlines, control borders |
| `--c-text` | `#f3f0e8` | primary text |
| `--c-text-muted` | `#b9b4a8` | secondary text |
| `--c-gold` / `-bright` / `-deep` | `#c9a45c` / `#e0bf7c` / `#8f7236` | accent, hover/focus, dividers |
| `--c-on-gold` | `#0c0c0e` | text on gold buttons |
| `--c-error` / `--c-ok` | `#ff9d8f` / `#b8d9a0` | status text (always accompanied by words) |

Contrast ratios were estimated by design, not measured with a tool; see the validation report.

## Type
System stacks only. Body 1rem / 1.6. Fluid sizes: `--fs-h1` `clamp(2.1rem … 4.5rem)`, `--fs-h2` `clamp(1.75rem … 3rem)`, `--fs-h3` `clamp(1.2rem … 1.5rem)`. Eyebrow: 0.8125rem uppercase, wide tracking, decorative text only.

## Space, shape, layout
Space scale `--s-1…--s-8` (the last is fluid). Container `--w-max` 76rem (82 at ≥1440, 90 at ≥1920) with fluid gutter. Radii 2px / 4px. Hairline `1px solid --c-line`.

## Breakpoints (`responsive.css`, mobile-first)
640 · 768 · 1024 (full nav, 4-column services/benefits/steps, 2-column builder) · 1440 · 1920, plus a ≤400 tweak for 360/390 phones.

## Components (`components.css`)
`.btn` (+ `--primary`, `--quiet`, `--text`), `.eyebrow`, `.brand`, `.media`, `.card`, `.faq-item` (native `details`), `.nav*`, `.field`/`.control`, `.status` (aria-live).

## Accessibility primitives
Skip link, 3px gold `:focus-visible` outline, 44–56px touch targets, `prefers-reduced-motion` (smooth scroll only when no-preference; transitions neutralised on reduce), error text prefixed with “Error:”.