# Creative direction — AUREUM DETAIL (rev. 2, visual rework)

Governed by `VISUAL_ACCEPTANCE_CONTRACT.md`. This revision replaces the earlier serif-led editorial direction, which the Architect rejected.

## Thesis
A high-conversion, photographic, automotive-first service landing: dense but readable, premium black and gold, bold modern sans. The photography is a protagonist, not an illustration placed after the copy.

## What changed
- **Type:** system sans only (no serif anywhere). H1 weight 850, H2 800, H3 700. Uppercase and wide tracking appear only on small eyebrow labels and the problem/solution sub-labels.
- **Hero:** on ≥1024px, copy takes the left 44% and the photo fills the right 60% of the same full-bleed section, edge to edge and top to bottom. A gradient from the hero background fades the photo's left edge so the two read as one surface. Min-height is 36–40rem (576–640px), inside the 520–700px target. On mobile, copy comes first, then the photo directly below, with a top fade so there is no gap or boxed gallery block.
- **H1:** "Detailing profesional para el *acabado* de tu vehículo", with one gold phrase. It is sized with `clamp(2.375rem, 1rem + 3vw, 3.5rem)` (38–56px). The 2–4 line target is by construction and has not been measured.
- **Nav:** compact, brand left, links and a filled gold "Solicitar evaluación" CTA right on ≥1024px. Below 1024px it is the same accessible disclosure menu, with the CTA as a full-width item.
- **Trust bar:** four compact items directly under the hero: Evaluación previa, Criterio por superficie, Alcance claro, Orientación de mantenimiento. It is the `#benefits` section. One short line states these are process commitments, not certifications or guarantees.
- **Services:** four photographic cards (2×2 from 640px, one row of four from 1200px). Photos: polish, ceramic, interior, and `hero-detailing.webp` cropped (`object-position: 30% 55%`) for exterior and maintenance. No blank card. The whole card is clickable through its CTA link.
- **Problem and solution:** one compact band: three problem rows beside four stage tiles.
- **Process:** one photo (hero image, different crop) beside four large numbered steps (01–04).
- **Gallery:** three photographic tiles with caption overlays. The only gradient is for caption legibility.
- **Density:** section padding is `clamp(2.75rem, 2rem + 3vw, 5rem)`, i.e. 44–80px. Copy is shorter than the previous build and repeated disclaimers were removed. The honesty notes remain in the trust bar, the hero image caption, the gallery, the request builder and the footer.

## Imagery
Four local `.webp` files at their canonical paths. The hero file is reused for the exterior service card and the process photo (lazy-loaded, cached). The page labels imagery as illustrative and AI-generated. Layout uses `object-fit: cover` plus per-image `object-position`, so it does not depend on the asset's exact ratio. `object-position` values are starting points to re-check on the final automotive assets. The current files are temporary bytes; their content was not assessed.

## Honesty
No invented contacts, testimonials, ratings, counts, years, partners, certifications, prices, guarantees or fixed times. Copy is drawn from `docs/CONTENT-STRATEGY.md`.