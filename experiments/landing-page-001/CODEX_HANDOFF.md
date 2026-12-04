# Codex handoff — LANDING-PAGE-001

## Status and ownership

Claude Frontend owns the implementation of `index.html`, production CSS and JavaScript, `404.html`, `robots.txt`, `README.md`, and the remaining frontend-facing documents listed below. Codex has supplied the implementation contract and deterministic validator only.

**The site has NOT been validated because the frontend has not been built yet.** A passing validator run is necessary but is not the same as browser, accessibility, responsive, performance, or independent reviewer approval.

## Implementation contract

Build a Spanish (`lang="es"`) static landing page for the fictional demo brand AUREUM DETAIL using HTML5, CSS3, and vanilla ES6+ only. It must work from a simple static HTTP server with no build step, backend, database, framework, UI framework, or unnecessary dependency.

Use these stable section IDs and link the relevant navigation/CTA anchors to them:

- `hero`
- `services`
- `process`
- `benefits`
- `faq`
- `request`

Implement the full information architecture in `ARCHITECT_BRIEF.md`, including problem, solution, applications/gallery, and process-based credibility content. The six IDs above are the validator-facing contract; additional semantic sections are expected where the brief calls for them.

The request builder must let a visitor choose a service, enter vehicle make/model, optionally enter year and condition/objective notes, generate a plain-text summary, and copy it with `navigator.clipboard` or the Clipboard API. Provide accessible `aria-live` success/error feedback. It must not submit, call `fetch`, use XHR, claim that anything was sent, or imply a connected commercial channel.

Reference every local asset from `docs/IMAGE-MANIFEST.json` in responsive `<picture>`/`<img>` markup. Give images meaningful Spanish alt text, explicit dimensions, intentional `object-position`, eager/high-priority loading for the hero, and lazy loading below the fold. Never use remote or Base64 images and never fabricate a missing asset.

Create and link the CSS files and JavaScript file defined in the required structure. Include a visible `:focus-visible` treatment, a `prefers-reduced-motion` fallback, and a clear base body typography declaration of at least `16px` (or `1rem` with a 16px root). Design mobile navigation and touch targets, and test at 360, 390, 768, 1024, 1440, and 1920 CSS pixels with no horizontal overflow.

Keep all copy within the honesty rules in `docs/CONTENT-STRATEGY.md`: no invented contacts, testimonials, ratings, client counts, experience duration, certifications, partners, awards, addresses, or superlative market claims. Display the footer disclosure `Demo conceptual — canal comercial por conectar` and use 2026 (static or generated) for copyright.

Add a unique title, meta description, viewport, and basic Open Graph metadata. Do not add a canonical URL, business JSON-LD, or sitemap without a real production URL.

## Required deliverables

- `index.html`, `404.html`, `robots.txt`, `README.md`
- `assets/css/tokens.css`, `base.css`, `components.css`, `sections.css`, `responsive.css`
- `assets/js/main.js`
- all four image files named in `docs/IMAGE-MANIFEST.json`
- `docs/CREATIVE-DIRECTION.md`, `DESIGN-SYSTEM.md`, `IMAGE-PROMPTS.md`, `VALIDATION-REPORT.md`
- preserve `ARCHITECT_BRIEF.md`, `CODEX_HANDOFF.md`, `validate.mjs`, `docs/CONTENT-STRATEGY.md`, and `docs/IMAGE-MANIFEST.json`

Do not add `sitemap.xml` in this run because no production URL is known.

## Acceptance workflow

Run from the landing root:

```sh
node validate.mjs
```

Resolve every reported failure. Then perform real browser checks for responsive composition, image crops, keyboard/menu/form behavior, copy feedback, overflow, contrast, heading order, semantic landmarks, console errors, broken resources, and performance. Record evidence and any tooling limitations in `docs/VALIDATION-REPORT.md`; never report an unperformed check as passed. A separate Claude Reviewer must still audit the artifacts and return PASS before Architect final acceptance.