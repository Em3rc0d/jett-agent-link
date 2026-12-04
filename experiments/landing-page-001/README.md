# AUREUM DETAIL — landing demo (LANDING-PAGE-001)

Static Spanish landing page for a **fictional** premium detailing brand. HTML5 + CSS3 + vanilla JS. No build step, backend, framework or remote asset.

## Run

Serve the folder with any static server, for example:

```sh
python -m http.server 8080
# or
npx serve .
```

Open `http://localhost:8080/`. Opening `index.html` via `file://` works for layout, but the Clipboard API may be unavailable there; the page then selects the summary text for manual copy.

`404.html` uses root-relative paths (`/assets/...`), so it only renders correctly when the site is served from a domain root.

## Validate

```sh
node validate.mjs
```

See `docs/VALIDATION-REPORT.md` for what has and has not been checked.

## Structure

- `index.html`, `404.html`, `robots.txt`
- `assets/css/` — `tokens`, `base`, `components`, `sections`, `responsive`
- `assets/js/main.js` — mobile nav, request builder, footer year
- `assets/images/` — local `.webp` files (owned by the Architect; do not edit)
- `docs/` — creative direction, design system, content strategy, image manifest/prompts, validation report
- `FRONTEND_HANDOFF.md` — handoff notes

## Request builder

Generates a plain-text summary in the browser and copies it with `navigator.clipboard.writeText`. It makes no network requests and never claims anything was sent. There is no commercial channel connected yet.

## Honesty rules

No invented contacts, testimonials, ratings, client counts, years, partners, certifications, prices, guarantees or fixed times. Images are illustrative AI-generated concept imagery. No `sitemap.xml` or `canonical` because no production URL is known.