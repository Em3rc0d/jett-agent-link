# REVIEW REPORT — LANDING-PAGE-001

Reviewer: same independent Claude Reviewer session (not the Frontend author)
Date: 2026-12-04

## CURRENT CYCLE — Visual rework review (against VISUAL_ACCEPTANCE_CONTRACT.md)

| Gate | Verdict |
|---|---|
| A. CODE / LAYOUT | **PASS** (no blocking code or layout defect found) |
| B. FINAL MATERIALIZATION | **BLOCKED** — the image bytes are unchanged placeholders |
| Overall | **REVIEW_VISUAL_BLOCKED** |

The sections below under "PREVIOUS CYCLE" describe the old design. They are historical and superseded by this cycle.

### Method and honest limits
- `node validate.mjs` run by me: `SUMMARY 46 PASS / 0 FAIL / 46 TOTAL` — `VALIDATION PASS`. The validator checks strings only. It does not test visuals.
- Edge headless against a temporary Node static server in the OS temp dir (removed afterwards). Exact-width same-origin iframes at 390, 768, 1024, 1440 and 1920. Geometry and computed styles were read from the DOM.
- I took Edge screenshots at 1440x900 and 390x844 (top and `#services`). **I could not view them.** My file tools are confined to the workspace, and I was told to write only `REVIEW_REPORT.md`, so I did not copy screenshots into it. Every visual statement below therefore rests on measured geometry and computed style, not on looking at the render. The Architect must inspect the render themselves, as the contract requires in section 14.
- I have not seen the user's PrimeDetail/ProDetail reference images. I make **no claim of similarity** to them. I only compare against the textual contract.
- Not measured: contrast, Lighthouse, console log, screen-reader behaviour. No WCAG or performance claim is made.

### A. CODE / LAYOUT VERDICT — PASS

Contract evidence, as measured:

| Contract item | Evidence | Result |
|---|---|---|
| H1/H2/H3 not serif | The computed `font-family` for h1, h2 and h3 is `"Segoe UI Variable Display", "Segoe UI", system-ui, …` (sans). A scan of h1–h4 and the brand name found 0 serif font stacks. | pass |
| Weights | h1 850, h2 800 | pass (contract: 750–900 and 700–850) |
| Body size | 16px at all widths | pass |
| H1 size / lines | 390: 38px, 4 lines. 768: 39px, 3 lines. 1024: 46.7px, 4 lines. 1440 and 1920: 56px, 3 lines | pass. Compact, never 5–7 lines. The mobile size of 38px is the bottom of the contract's 38–54px range. |
| Desktop hero is one split | At 1440 the copy box is x=57 to 634 (about 40% of the 1425px viewport). The media box is x=570 to 1425 (about 60%). The hero section is 609px tall. The `.hero__media` is `position:absolute` inside `#hero`. | pass. At 1440 the copy is about 40%, slightly under the "40–45%" band. The media is 60%, at the top of the "55–60%" band. |
| Other widths | 1024: copy 34–448 and media 404–1009 (60%). 1920: copy 233–867 and media 762–1905 | pass. The copy and media boxes overlap slightly (7px at 1440, 44px at 1024, 105px at 1920). This is intentional blend (a gradient `::after`). |
| Hero is not a detached full-width block below copy at ≥1024 | The media starts at y=65, the same y as the hero section. It does not start below the copy. | pass |
| Hero footprint | 577 (1024), 609 (1440), 641px (1920) | pass. Inside the 520–700px target. |
| Hero below 1024 | Copy first, then the image directly below. At 390 the image starts at y=576 and the hero ends at y=835, so the image fills its 375x258 box with no gap. At 768 the copy ends about y=434 and the image starts at y=450. | pass (the contract allows this on mobile) |
| Hero image fills its box | Image box = picture box = figure box at all widths. HERO-MEDIA-001 has not regressed. | pass |
| Compact trust bar follows hero | `#benefits` starts at y=674 (1440), right where the hero ends. It has 4 items and is 183px tall at 1440 and 373px at 390. | pass |
| 4 services, each with a photo | `.svc` count is 4. 4 of 4 have a loaded `<img>`. | pass |
| Fourth card uses hero-detailing.webp | `card4src = assets/images/hero/hero-detailing.webp` | pass |
| Photo share of card | 45% at 1440, 49% at 1920, 55% at 1024, 43–45% at 390–768 | pass at desktop. About 43% on mobile and tablet, marginally below the "45–60%" guide. Not blocking. |
| Layout of cards | 1440 and 1920: one row of 4. 1024 and 768: 2x2. 390: stacked. Cards are 471–530px tall. | pass. At 1024 the contract asks for four cards "at large widths", and 1440+ meets that. |
| Problem/solution compressed | One band (`#problema`) of 626–673px at desktop. At 390 it is 974px. | pass |
| Process compact | `#process` is 596–642px on desktop and has the photo plus steps 01–04. At 390 it is 920px. | pass |
| Section density | Section padding is 75px (1440), 80px (1920), 63px (1024) and 44px (390). The contract asks for 64–96px on desktop. | pass. At 1024 it is 62.7px, which is a trivial 1.3px under 64. |
| Page length | 5538px (1440), 5647px (1920), 9277px (390) | information only |
| No horizontal overflow | `scrollWidth === clientWidth` at 390, 768, 1024, 1440 and 1920. No element extends past the viewport. | pass |
| Touch targets | No interactive element under 44px high at any width. | pass |
| Nav | At 1024+ the toggle is hidden, links sit on one row (single top value), and the gold CTA is present. At 390 and 768 the toggle shows. | pass |
| Mobile 390 | The hero (770px) shows copy then image with no empty gap. Cards stack. | pass by geometry. Not viewed. |

Behaviour (tested at 390 in Edge):
- **Menu:** opens (`aria-expanded=true`). Escape closes it and returns focus to the toggle.
- **Builder:**
  - An empty copy shows "Selecciona un servicio." and moves focus to `f-service`.
  - A service CTA (`data-service=ceramica`) preselects the service.
  - A valid input builds the summary with service, vehicle, year, notes, and "Aún no se ha enviado a ningún canal."
  - The copy status was set. Reset restores the placeholder text.
- **FAQ:** the `details` opens on click.
- **Clipboard:** the success path was not observed. This is as in the earlier cycle, and the failure fallback was exercised there.
- **Images:** all 8 `<img>` load (`naturalWidth > 0`) at every width.
- **Claims:** I read the new `index.html`. It has no fabricated contacts, ratings, counts, years, certifications, partners or guarantees. The demo disclosures stay (captions, trust-bar note, footer `Demo conceptual — canal comercial por conectar`). The copy is shorter than the previous build.

Non-blocking findings from this cycle:
1. At 1024 the copy column (414px) overlaps the photo by 44px, so the H1 can sit over the image gradient. Legibility depends on the final photo and the overlay. **Re-inspect with the final assets**, since this was not viewed.
2. The hero image is reused three times (hero, card 4, process), and the service images are reused in the gallery. This is allowed by the contract, but the page repeats the same photos.
3. The `<h4>` elements under `<h3>` in the problem/solution band are valid, but a screen-reader outline is deeper there.
4. `docs/VALIDATION-REPORT.md` is stale, as the Frontend says. It describes the old design. The Architect should not use it as evidence.
5. Hero `object-position` crops (62% / 55%) and the service crops were tuned for unknown images. Re-check them on the final assets.
6. The earlier non-blocking items (favicon, `404.html` root paths, contrast not measured) are unchanged. I did not re-test them.

### B. FINAL MATERIALIZATION VERDICT — BLOCKED

Contract section 10 says any placeholder or unrelated image in the delivered site is an automatic FAIL even if layout passes.

Evidence:
- All four image files are **byte-identical to the ones from my first review.** Their sizes and last-write times have not changed (36306, 32766, 70880 and 17820 bytes, all 17:28). None of them has been replaced. No image metadata exists to identify content.
- Rendered natural sizes are 1200x700 for the hero and 700x450 for the services. These differ from the declared 1960x1000 and 1200x800. They are not the Architect's final assets.
- The Architect's own instruction to me said that these files are "temporary transport placeholders" to be replaced.
- I could not look at the image content, so I cannot say whether they are landscapes, roads or architecture. I do not claim to know. The gate does not depend on this, because they are declared placeholders and have not been replaced.

Required before the Architect's FINAL PASS:
1. Replace the four files at the canonical paths with the real AI-generated automotive assets.
2. Re-run `node validate.mjs`.
3. Re-check: the hero image box equals the figure box at the six widths, the hero crop keeps the automotive subject, the H1 stays legible over the photo at 1024, and the four card crops work (the hero image is also used in card 4 and the process).
4. The Architect personally inspects 1440 and 390 renders, per contract section 14.

Once the bytes are replaced, I expect gate A to hold, since the layout uses `object-fit: cover` in fixed-ratio boxes. That is an expectation, not a measurement.

### Final verdict
- A. CODE/LAYOUT: PASS.
- B. FINAL MATERIALIZATION: BLOCKED (placeholder bytes unchanged).

REVIEW_VISUAL_BLOCKED

---

# PREVIOUS CYCLE (old editorial design) — SUPERSEDED, kept for history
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
