# Validation report — LANDING-PAGE-001

Date: 2026-12-04
Author: Claude Frontend (documentation closure)

## Summary

| Gate | Result | Source |
|---|---|---|
| Codex deterministic validator (`node validate.mjs`) | **46 PASS / 0 FAIL / 46 TOTAL — VALIDATION PASS** (run twice by the Reviewer: before and after the fix) | `REVIEW_REPORT.md` §1, §7 |
| Independent Reviewer, initial review | **BLOCKED** — finding HERO-MEDIA-001 | `REVIEW_REPORT.md` §3 |
| Authorized CSS fix | Applied | `ARCHITECT_DECISION.md`, `assets/css/components.css` |
| Independent Reviewer, re-review | **PASS** (`REVIEW_LANDING_PASS`) | `REVIEW_REPORT.md` §7–8 |
| Architect final acceptance | Not recorded here; owned by the Architect (`FINAL_ACCEPTANCE.md`) | `ARCHITECT_BRIEF.md` §12 |

I (Claude Frontend) did not run any of these checks. This session had file tools only. The evidence below was produced by the Reviewer and recorded here from `REVIEW_REPORT.md`. The validator is a string/regex check; it does not exercise layout.

## Reviewer method

- Microsoft Edge headless against a temporary static Node server (removed afterwards).
- Exact-width same-origin iframes at 360, 390, 768, 1024, 1440 and 1920 CSS px, not true browser windows. Browser chrome, `dvh` and scrollbar differences are not covered.
- The four `.webp` files were placeholders (natural sizes 1200×700 hero, 700×450 services), not the final AI-generated images.

## HERO-MEDIA-001

**Initial finding (BLOCKED).** The hero `<img>` sits inside a `<picture>` with no resolved height, so `.media img { height: 100% }` computed to auto and `object-fit` / `object-position` did not apply. Measured: at 360 the image was 311×181 in a 311×233 box (background strip visible); at 768, 699×408 in 699×349 (clipped); at 1440, 1312×765 in 1312×669 (clipped).

**Authorized fix.** One rule added in `assets/css/components.css`: `.media picture { display: block; width: 100%; height: 100% }`. The Reviewer observed that `components.css` was the only CSS file modified after the first report, and that `index.html`, `main.js`, `responsive.css` and `sections.css` were untouched.

**Re-review result (PASS).** The hero `img`, `picture` and `figure` boxes were equal at all six widths, with `object-fit: cover` and the per-breakpoint `object-position` in effect:

| Width | Hero box (CSS px) | `object-position` |
|---|---|---|
| 360 | 311×233.3 | 62% 50% |
| 390 | 339.5×254.6 | 62% 50% |
| 768 | 698.6×349.3 | 55% 50% |
| 1024 | 941.8×480.5 | 55% 50% |
| 1440 | 1312×669.4 | 55% 50% |
| 1920 | 1440×734.7 | 55% 50% |

This was measured with the current placeholder and again with the same `<img>` pointed at a synthetic 1960×1000 image. The second run is a layout simulation only and is not evidence of image quality. The background strip at 360 and the clipping at 768 and 1440 are gone. Service and gallery images were re-measured and still equal their boxes, and the hero kept `eager`, `fetchpriority="high"` and its width/height attributes.

## Other checks the Reviewer performed

**Measured**
- **Horizontal overflow:** `documentElement.scrollWidth === clientWidth` at 360, 390, 768, 1024, 1440 and 1920, both in the first review and after the fix (in both placeholder and 1960×1000-simulation modes). An element-level scan found 0 elements past the viewport. The 15px gap to the iframe width is the iframe scrollbar. `body` has `overflow-x: hidden`, and the scan showed it is not masking an overflow.
- **Body font:** 16px at every width.
- **Touch targets:** no visible `a`, `button`, `summary` or form control under 44px high at any of the six widths (skip link and visually hidden elements excluded).
- **Images loaded:** all 7 `<img>` elements had `naturalWidth > 0` at every width.
- **Mobile menu (at 360):** closed by default; the toggle opens it (`aria-expanded="true"`); Escape closes it, sets `aria-expanded="false"` and returns focus to the toggle. At ≥1024px the toggle is hidden and the horizontal list shows. At 768px the toggle is still shown, as designed.
- **Request builder (at 360):** copying with an empty form shows an error status and "Selecciona un servicio.", with focus on the service field. Valid input generates the expected plain-text summary (service, vehicle, year, notes; last line "Aún no se ha enviado a ningún canal."). Year "20" shows the validation message. In headless Edge the clipboard write was rejected, which exercised the failure fallback: the text was selected and the "No se pudo copiar automáticamente… Ctrl+C" message appeared with `data-state="error"`.

**Verified by Reviewer code reading, not by execution**
- Menu closes on link click, on outside click, and when crossing 1024px; without JS the nav list stays visible.
- A missing Clipboard API takes the same fallback path. `#copy-status` has `role="status"`, `aria-live="polite"`, `aria-atomic`. Reset clears the summary and sets "Formulario limpio.".
- Service CTAs (`data-service`) preselect the service field.
- No `fetch`, XHR or form `action`; the form uses `novalidate` and `preventDefault`.
- Semantics: landmarks, one `h1`, no skipped heading levels, `aria-labelledby` sections, native `details`/`summary` FAQ, labelled form controls with linked errors and `aria-invalid`, error text prefixed "Error:", `:focus-visible` 3px outline, `prefers-reduced-motion: reduce` handling, all six required anchors resolve.
- Claim integrity: no invented contacts, testimonials, ratings, counts, years, certifications, partners, prices, guarantees or fixed times; demo status disclosed; no remote or Base64 images, frameworks, canonical, JSON-LD or sitemap.

## Limitations — not tested, and not claimed

- **Colour contrast:** no numerical measurement. Contrast values in `docs/DESIGN-SYSTEM.md` are design estimates. No WCAG AA compliance is claimed.
- **Lighthouse / LCP / CLS / INP:** not measured. No performance score or performance compliance is claimed.
- **Screen readers:** not tested. `aria-live` behaviour is verified by code only.
- **Successful clipboard write:** not observed. In headless Edge the write was rejected, so only the failure fallback ran. The success path and its message are verified by code only.
- **Console log:** not captured. A `/favicon.ico` 404 is likely, since there is no `<link rel="icon">`, but this was not confirmed.
- **Real devices and true viewport windows:** not tested.
- **Reduced-motion in a browser:** CSS inspected only.

## Known issues and risks (non-blocking, not fixed in this cycle)

- **Final images:** the four `.webp` files were placeholders during all measurements. The Architect will integrate the final AI-generated image bytes. After that swap, the hero and service crops, `object-position` values, alt-text accuracy and the declared dimensions (1960×1000 hero, 1200×800 services; both were assumptions) must be rechecked against the real files. The hero fix no longer depends on the asset ratio, but image content and crop quality have not been judged.
- `404.html` uses root-relative `/assets/...` paths and renders correctly only when served from a domain root.
- A few inline `style=` attributes remain in `index.html` and `404.html` (maintainability only).
- The three service images are reused in the gallery; the fourth service card uses a tile without an image.
- The clipboard needs a secure context (`https` or `localhost`); otherwise the page selects the text for manual copy.
- Mobile menu: no focus trap, and Tab does not close it (acceptable for a disclosure pattern).
- The prompt's footer text was cut off after "Demo"; the full string from the Brief and CODEX_HANDOFF was used.
- `FRONTEND_HANDOFF.md` still says "implemented, not validated". It was outside the scope of this documentation closure and was not changed.