# REVIEW REPORT — LANDING-PAGE-001

Reviewer: independent Claude Reviewer session (not the Frontend author)
Date: 2026-12-04
Verdict: **PASS** after re-review (initial verdict BLOCKED on B1; B1 resolved, see section 7)

## 1. Validator
`node validate.mjs` run by me: `SUMMARY 46 PASS / 0 FAIL / 46 TOTAL` — `VALIDATION PASS`.
The validator is a string/regex check. It does not exercise layout, so it did not catch the blocker below.

## 2. Method and limits
- Microsoft Edge headless (`msedge.exe --headless=new --dump-dom`) against a temporary Node static server in the OS temp dir. Server and scripts are removed. No project file was changed except this report.
- Widths were tested with **exact-width same-origin iframes** (360, 390, 768, 1024, 1440, 1920), not by resizing the OS window. Media queries respond to the iframe width. All six widths were covered.
- Not measured: numerical colour contrast, Lighthouse, LCP/CLS/INP, screen-reader behaviour, real-device touch. No WCAG, contrast or performance compliance is claimed.
- The four .webp files are placeholders. Their natural sizes are 1200x700 (hero) and 700x450 (services), unlike the declared 1960x1000 and 1200x800. I did not judge photographic quality.
- I did not capture a console log. I only checked that all 7 `<img>` elements loaded (`naturalWidth > 0`) at every width. A missing favicon request is likely, because there is no `<link rel=icon>`. I did not confirm it.

## 3. BLOCKING (initial review; RESOLVED in re-review, section 7)

### B1 — Hero image ignores its container, so the crop and object-position fail
Evidence (Edge, measured):

| Width | `figure.hero__media` | `<picture>` / `<img>` |
|---|---|---|
| 360 | 311x233 | 311x181 |
| 768 | 699x349 | 699x408 |
| 1440 | 1312x669 | 1312x765 |

Cause: `<img>` is wrapped in `<picture>` (`index.html:74-76`). `base.css` sets `picture { display:block }` and nothing gives it a height. `.media img { height:100% }` therefore resolves against an auto-height parent and computes to auto. As a result `object-fit: cover` and `object-position` never apply to the hero. The image keeps its natural ratio inside the aspect-ratio box.

Consequences:
- **Mobile (<768px, box 4/3):** the image is shorter than the box. A strip of `--c-surface-2` shows under the photo. With the placeholder it is about 52px. With the declared 1960x1000 asset it would be about 74px (image about 159px high in a 233px box). That is a visible defect, not a cosmetic one.
- **768–1023px (box 16/8) and ≥1440px:** the image is taller than the box and `overflow:hidden` clips it from the bottom. The intended `object-position: 55% 50%` is not used. The vertical crop is always top-anchored. The hero subject may be cut off.
- At ≥1024px with the real 1960:1000 asset the ratios roughly match, so the defect would be hidden there. It still depends on the asset ratio. That is the fragility the brief asked me to check.

Required fix (for the Frontend, not applied by me): make the picture fill the figure. For example, add `.media picture { display:block; width:100%; height:100% }`, or drop `<picture>` for the hero. Then re-measure so that `img` equals `figure` at all widths.

The service and gallery images are not affected. Their `<img>` is a direct child of `.media` or `.service__media` and measured equal to the box (for example 309x206 at 360 for 3/2). The `service__media` ratio is 3/2 against a 1200x800 declaration (3/2) and a 700x450 placeholder. `object-fit: cover` absorbs the difference, so there is no layout shift.

## 4. Passed checks (measured unless marked "code")

**Overflow:** at 360, 390, 768, 1024, 1440 and 1920, `documentElement.scrollWidth === clientWidth`. The 15px gap to the iframe width is the iframe scrollbar. No element extended past the viewport. `body` has `overflow-x:hidden`, which could hide an overflow. The element-level scan found nothing, so this is not masking one.

**Body font:** 16px at every width.

**Touch targets:** no `a`, `button`, `summary` or form control under 44px high in a visible state, at any of the six widths. The skip link and visually-hidden elements were excluded.

**Nav (measured at 360):** the panel is closed by default. The toggle opens it (`aria-expanded=true`). Escape closes it, sets `aria-expanded=false` and returns focus to the toggle. At ≥1024px the toggle has `display:none` and the horizontal list shows. At 768px the toggle is still shown, which matches the CSS comment.
- Code: link click closes the menu. A click outside `.site-header` closes it. Crossing 1024px closes it.
- Without JS the list is visible, because collapsing only happens under `.js`.

**Request builder (measured at 360, plus code):**
- Empty copy: error status, "Selecciona un servicio." shown, focus on the service field.
- Valid input produces the expected plain-text summary. It includes service, vehicle, year and notes. Its last line reads "Aún no se ha enviado a ningún canal."
- Year "20": the validation message is shown. Range is 1900 to current year + 1.
- Copy: `navigator.clipboard` exists and the context is secure on localhost. In headless Edge the write rejected, which exercised the **failure fallback**. The text was selected and the message was "No se pudo copiar automáticamente… Ctrl+C", with `data-state=error`. A successful clipboard write was **not** observed. That branch is verified by code only.
- Code: a missing Clipboard API takes the same fallback path. `aria-live` is on `#copy-status` (`role=status`, `aria-live=polite`, `aria-atomic`). Reset clears the summary and sets the status "Formulario limpio.".
- No `fetch`, XHR or `action` anywhere. The form uses `novalidate` and `preventDefault`.
- The service CTAs (`data-service`) preselect the select. This is by code only.

**Claim integrity:**
- Fictional demo is disclosed in the title, meta, footer, 404, builder and image captions.
- No phone, email, address, testimonials, ratings, client counts, years, certifications, partners, prices, guarantees or fixed times.
- Testimonials are replaced by a "Qué esperar" section that says why they are absent.
- Ceramic and paint-correction limits are stated.
- "Beneficios" and the trust items are worded as process commitments, with a note that they are not certifications or guarantees.
- No remote images, Base64 or frameworks. Local system fonts only. No canonical, JSON-LD or sitemap, as required.

**Semantics (code):**
- `header`, `nav` (two, each labelled), `main#main`, `footer`, skip link.
- One `h1`. The `h2` and `h3` hierarchy has no skipped levels. Sections use `aria-labelledby`.
- Anchors `#hero #services #process #benefits #faq #request` all resolve. `scroll-padding-top` is set for the sticky header.
- FAQ uses native `details`/`summary` (5 items, answers in `faq-item__answer`). Marker is CSS-only.
- Form labels use `for`. Errors are linked with `aria-describedby`, and `aria-invalid` is toggled. Error text is prefixed "Error:" so status is not colour-only.
- `:focus-visible` has a 3px gold outline. `prefers-reduced-motion: reduce` neutralises animation, transition and smooth scroll.

**Images (code and measured):** the four manifest paths are used verbatim with alt text identical to the manifest. Hero is `eager` + `fetchpriority=high`. The others are `lazy`. All have width and height attributes.

## 5. Non-blocking findings
1. `docs/VALIDATION-REPORT.md` and `FRONTEND_HANDOFF.md` still say "NOT VALIDATED / NOT RUN". They are out of date and should be refreshed after the fix. They should record only the checks actually performed, and this review is not a substitute.
2. The `README.md` footer-year claim is fine. The doc statements about "static 2026" are consistent with the JS update.
3. `404.html` uses root-relative `/assets/...` paths. It is documented, and it works only at a domain root.
4. Inline `style=` attributes remain in `index.html:113,141,142` and `404.html`. They are a maintainability issue only.
5. The gallery reuses the three service images. The browser caches them, but the 4th service card has a placeholder tile with no image. That is declared honestly.
6. Declared dimensions (1960x1000 and 1200x800) must match the final assets. Re-verify the hero ratio against the real file after the Architect swaps it in. Fix B1 so that nothing depends on it.
7. No `<link rel="icon">`. This is a probable 404 console line on `/favicon.ico`.
8. `aria-describedby` points to empty `<p>` error nodes. This is harmless.
9. Mobile menu: Tab does not close it and there is no focus trap. This is acceptable for a disclosure pattern.
10. Colour contrast was **not measured**. The muted gold-on-dark tokens look likely to pass, but that is unverified. Run a real contrast and Lighthouse pass before claiming WCAG AA.
11. The page was exercised in an iframe at exact widths, not in true viewport windows. Browser chrome, dvh and scrollbar differences are not covered.

## 6. Initial verdict (superseded by section 7)
Everything else meets the code and layout gate. B1 is a concrete defect in the hero crop. It is a one-rule CSS fix, but it must be fixed and re-measured before Architect acceptance.

## 7. Re-review (same Reviewer session) — HERO-MEDIA-001

Scope: only the authorized fix. Unrelated non-blocking findings (section 5) were not re-litigated.

**Change observed:** `assets/css/components.css:120-125` adds `.media picture { display:block; width:100%; height:100% }`. In the file timestamps, `components.css` is the only CSS file modified after my first report. `index.html`, `main.js`, `responsive.css` and `sections.css` were not touched. The Frontend did not measure the fix, so I measured it myself.

**Validator:** `node validate.mjs` re-run: `SUMMARY 46 PASS / 0 FAIL / 46 TOTAL` — `VALIDATION PASS`.

**Method:** Edge headless, temporary Node static server and harness in the OS temp dir (removed afterwards). Exact-width same-origin iframes at all six widths. Two modes per width:
- the current placeholder (1200x700 natural size);
- the same `<img>` with its `src` swapped to a synthetic 1960x1000 image, to test the real declared ratio. This is a layout simulation only, not evidence of image quality.

**Measured results (CSS px; figure = intended media box):**

| Width | Mode | figure | picture | img | img = figure? | object-fit / position |
|---|---|---|---|---|---|---|
| 360 | placeholder | 311x233.3 | 311x233.3 | 311x233.3 | yes | cover / 62% 50% |
| 360 | 1960x1000 sim | 311x233.3 | 311x233.3 | 311x233.3 | yes | cover / 62% 50% |
| 390 | placeholder | 339.5x254.6 | same | same | yes | cover / 62% 50% |
| 390 | 1960x1000 sim | 339.5x254.6 | same | same | yes | cover / 62% 50% |
| 768 | placeholder | 698.6x349.3 | same | same | yes | cover / 55% 50% |
| 768 | 1960x1000 sim | 698.6x349.3 | same | same | yes | cover / 55% 50% |
| 1024 | placeholder | 941.8x480.5 | same | same | yes | cover / 55% 50% |
| 1024 | 1960x1000 sim | 941.8x480.5 | same | same | yes | cover / 55% 50% |
| 1440 | placeholder | 1312x669.4 | same | same | yes | cover / 55% 50% |
| 1440 | 1960x1000 sim | 1312x669.4 | same | same | yes | cover / 55% 50% |
| 1920 | placeholder | 1440x734.7 | same | same | yes | cover / 55% 50% |
| 1920 | 1960x1000 sim | 1440x734.7 | same | same | yes | cover / 55% 50% |

Compared with the first review:
- At 360 the image was 311x181 inside a 311x233 box. It is now 311x233.3, so the background strip is gone.
- At 768 the image was 699x408 inside a 699x349 box. It is now 698.6x349.3, so the bottom clipping is gone.
- At 1440 the image was 1312x765 inside a 1312x669 box. It is now 1312x669.4, so the bottom clipping is gone.
- `object-fit: cover` and the per-breakpoint `object-position` now take effect. They are no longer bypassed by the `<picture>` wrapper. Because the image always fills the box, any difference between the asset ratio and the box ratio is handled by `cover`. That includes the declared 1960x1000 ratio.

**Regression checks:**
- **Overflow:** `scrollWidth === clientWidth` at all six widths in both modes. No element reached beyond the viewport (0 offending elements). The 15px gap to the iframe width is the iframe scrollbar, as before.
- **Service and gallery media:** every non-hero `.media` still has an `<img>` equal to its box at all widths. The new rule did not disturb them.
- **No new defect** was found from the change. The hero image retains its `eager` / `fetchpriority=high` attributes and its explicit width and height.

**Residual limits (unchanged):**
- The four .webp files are placeholders and will be replaced. Re-measure the hero once with the final asset if the Architect wants proof on the real bytes. The fix no longer depends on the asset ratio.
- Contrast, Lighthouse, performance, screen reader and console logs were not measured. No WCAG or performance claim is made.
- The non-blocking findings in section 5 stand. In particular, `docs/VALIDATION-REPORT.md` and `FRONTEND_HANDOFF.md` still describe the original unvalidated state.

## 8. Final verdict
HERO-MEDIA-001 is objectively resolved. The rendered hero image equals the media box at 360, 390, 768, 1024, 1440 and 1920, with no background strip or clipping and no horizontal overflow regression. No blocking issue remains for the code/layout gate.

REVIEW_LANDING_PASS