# Design system (rev. 2)

All tokens are in `assets/css/tokens.css`.

## Colour
| Token | Value | Use |
|---|---|---|
| `--c-bg` | `#0a0b0d` | page background, hero blend colour |
| `--c-bg-2` | `#0f1114` | alternate sections |
| `--c-surface` / `--c-surface-2` | `#15181d` / `#1c2026` | cards, bar, forms |
| `--c-line` / `--c-line-strong` | `#262a31` / `#3b414b` | hairlines, control borders |
| `--c-text` / `--c-text-muted` | `#f5f3ee` / `#b5bac3` | primary / secondary text |
| `--c-gold` / `-bright` / `-deep` | `#d5a84a` / `#f0c35a` / `#8d7132` | fills, emphasis and hover, dividers |
| `--c-on-gold` | `#0a0b0d` | text on gold buttons |
| `--c-error` / `--c-ok` | `#ff9d8f` / `#b8d9a0` | status text, always accompanied by words |

Contrast was not measured with a tool.

## Type
System sans stack only (`Segoe UI Variable Display`, `Segoe UI`, `system-ui`, `-apple-system`, `SF Pro Display`, Roboto, Helvetica Neue, Arial). No serif and no web fonts.
- H1: weight 850, `clamp(2.375rem, 1rem + 3vw, 3.5rem)`, tracking -0.03em.
- H2: weight 800, `clamp(1.75rem, 1.2rem + 1.9vw, 2.75rem)`.
- H3: weight 700, `clamp(1.0625rem, 1rem + 0.3vw, 1.25rem)`.
- Body 1rem / 1.55. Lead 1.0625rem. Small text 0.9375rem. Eyebrow 0.8125rem, uppercase, tracked, and the only uppercase body-level style.

## Space and layout
Section padding `--sec-y: clamp(2.75rem, 2rem + 3vw, 5rem)`. Container max `--w-max` 76rem (82 at ≥1440, 90 at ≥1920) with a fluid gutter. Radii 2px and 4px. Hairline `1px solid --c-line`.

## Breakpoints (`responsive.css`, mobile-first)
640 · 768 · **1024** (full nav with CTA; split hero; 4-column trust bar; two-column process, builder and FAQ) · **1200** (four-card service row, four process steps in a row) · 1440 · 1920, plus a ≤400 tweak for 360/390 phones.

## Components
- `.btn` (`--primary` filled gold, default outlined/dark, `--sm`, `--quiet`).
- `.eyebrow`, `.accent`, `.lead`, `.note`.
- `.icon` and `.icon-badge`, fed by the inline SVG sprite (`<symbol id="i-…">`).
- `.media` (with the `picture` fill rule from HERO-MEDIA-001).
- `.svc` photographic service card with a stretched CTA link.
- `.bar` trust bar, `.ps` problem/solution band, `.steps` numbered steps, `.gallery`.
- `.faq-item` (native `details`).
- `.nav*`, `.field` / `.control` / `.status` (the aria-live region).

## Accessibility primitives
Skip link; 3px gold `:focus-visible` outline (inset on the stretched service links); 44–56px touch targets; `prefers-reduced-motion` handling; error text prefixed "Error:".