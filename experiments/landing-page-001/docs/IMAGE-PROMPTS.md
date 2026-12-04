# Image prompts and usage

The generation prompts and source images belong to the Architect. The original prompts were not supplied to Frontend, so none are reproduced or invented here. This file records how each manifest asset is used on the page.

At the time of writing, the four `.webp` files are temporary local transport placeholders. Their visual content has not been assessed and no claim about it is made.

| Asset | Page use | Manifest objective | Alt text (from manifest) | Loading | Crop |
|---|---|---|---|---|---|
| `assets/images/hero/hero-detailing.webp` | Hero | Premium professional detailing in a cinematic workshop | Técnico realizando detailing sobre un vehículo negro en un taller de iluminación cinematográfica | eager, `fetchpriority="high"` | 4:3 mobile → 16:8 tablet → 1960:1000 desktop, `object-position` 62% → 55% |
| `assets/images/services/service-polish.webp` | Service card + gallery | Paint correction/polishing | Pulidora orbital trabajando sobre pintura automotriz negra | lazy | 3:2 card, 4:3 / 16:7 gallery |
| `assets/images/services/service-ceramic.webp` | Service card + gallery | Hydrophobic surface protection | Gotas de agua sobre una superficie automotriz oscura protegida | lazy | 3:2 card, 4:3 / 16:9 gallery |
| `assets/images/services/service-interior.webp` | Service card + gallery | Interior material care | Detalle de asiento automotriz oscuro con costuras visibles | lazy | 3:2 card, 4:3 / 16:9 gallery |

## Assumptions to confirm on final assets
- `width`/`height` attributes are 1960×1000 (hero, from the manifest's ≈1.96:1) and 1200×800 (services, assumed 3:2). CSS `aspect-ratio` + `object-fit: cover` keep layout stable if the real pixel size differs, but the attributes should be updated to the true dimensions.
- `object-position` values are starting points; re-check each crop and alt text against the real images.
- The three service images are reused in the gallery (cached by the browser).
- The page labels all imagery as illustrative and AI-generated.