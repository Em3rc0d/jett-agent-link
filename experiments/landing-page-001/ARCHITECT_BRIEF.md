# ARCHITECT BRIEF — LANDING-PAGE-001

Run date: 2026-12-04
Architect: ChatGPT
Project type: static commercial landing page
Language: Spanish
Market: Peru
Status: authorized for implementation

## 1. Demo business assumptions

This is a fictional demonstration brand. Do not present invented claims as real-world facts.

- Brand: AUREUM DETAIL
- Industry: premium automotive detailing
- Market: Lima, Peru
- Audience: vehicle owners who value appearance, paint protection, interior care and a professional process
- Primary objective: turn interest into a qualified service request
- Primary CTA: "Solicitar evaluación"
- Secondary CTA: "Ver servicios"
- Contact limitation: no real phone, email, address, testimonial, certification, partner logo or operating metric has been supplied.
- Therefore do NOT invent any of those.

The site must be commercially credible while remaining honest about being a demo. Conversion must work without backend by using an on-page request builder that:
1. lets the visitor choose a service;
2. enter vehicle details and optional notes;
3. generates a plain-text request summary;
4. provides a "Copiar solicitud" action using the Clipboard API;
5. never claims the request was sent.

## 2. Required stack

- HTML5
- CSS3
- Vanilla JavaScript ES6+
- Native browser APIs
- SVG icons or inline accessible SVG
- No React / Vue / Angular / Next / Tailwind / Bootstrap
- No backend or database
- No mandatory build process
- No unnecessary external dependencies
- Must run from a simple static HTTP server

## 3. Visual direction

Reference intent from the provided visual board:
- Automotive & Services: cinematic photography, strong commercial character
- Product/E-commerce: product protagonist, minimalist composition
- Corporate/Architecture: editorial composition and visual authority
- Industrial/Engineering: technical realism and professional communication

For this demo, synthesize them into:
- dark charcoal / near-black surfaces
- warm metallic gold accent
- high-contrast off-white typography
- cinematic automotive imagery
- editorial, compact composition rather than oversized empty cards
- restrained radii
- sharp grids and thin dividers
- no generic purple AI aesthetic
- no excessive glassmorphism
- no decorative gradients without purpose

## 4. AI-generated local assets

The Architect already generated source imagery. Frontend must reference these final local filenames:

- assets/images/hero/hero-detailing.webp
- assets/images/services/service-polish.webp
- assets/images/services/service-ceramic.webp
- assets/images/services/service-interior.webp

Do not use remote image URLs.
Do not embed images as Base64.
Do not fabricate missing image files.
Use responsive <picture> or img markup with explicit width/height, alt, loading strategy and object-position.

## 5. Information architecture

Required sections:

S01 Navigation
- AUREUM DETAIL wordmark using text + simple abstract mark, not a copied logo
- Inicio, Servicios, Proceso, Beneficios, FAQ, Solicitud
- sticky only if it helps
- mobile menu
- keyboard accessible

S02 Hero
- clear value proposition in under five seconds
- premium detailing for vehicle appearance/protection
- primary CTA "Solicitar evaluación"
- secondary CTA "Ver servicios"
- AI-generated hero image
- no fabricated metrics

S03 Trust / factual credibility
Since no verified external credentials exist, do NOT show fake partners/certifications/reviews.
Use process-based trust signals only:
- evaluación visual
- servicio por etapas
- entrega con revisión
Clearly word these as service-process commitments, not certifications.

S04 Problem
Real customer problems such as:
- paint loses gloss / micro-scratches
- contamination and water spotting
- interior wear / dirt buildup
- poor maintenance choices can damage finishes

Avoid fearmongering and unverifiable claims.

S05 Solution
Explain professional detailing as inspection + correction + protection + maintenance.

S06 Services
At least:
- Corrección de pintura
- Protección cerámica
- Detallado interior
- Detallado exterior / mantenimiento
Each: title, concise description, benefit, visual when available, CTA to request builder.

S07 Benefits / differentiation
Use factual process differentiators:
- evaluation before recommending service
- surface-specific treatment logic
- documented service scope
- maintenance guidance after service
Do not claim "best", "number one", years of experience, clients served, 5-star ratings, etc.

S08 How it works
Three or four steps:
1. Cuéntanos sobre tu vehículo
2. Evaluamos condición y objetivo
3. Definimos el servicio
4. Ejecutamos y revisamos acabado

S09 Applications / gallery
Use the AI-generated service imagery to demonstrate paint, hydrophobic finish and interior care.

S10 Social proof
Omit testimonials because none are verified.
Replace with "Qué puedes esperar del proceso" using factual workflow evidence.

S11 FAQ
Accessible native details/summary preferred, or Vanilla JS accordion.
Address objections:
- qué servicio elegir
- cuánto tiempo puede tomar (do not invent fixed hours; say depends on evaluation)
- ceramic coating limitations
- maintenance after treatment
- whether all defects can be removed (answer no, depends on paint condition)

S12 Conversion
Functional request builder:
- service select
- vehicle make/model text
- year optional
- condition/objective textarea
- generated summary panel
- Copy button
- useful success feedback via aria-live
No fake submit endpoint.

S13 Footer
- brand statement
- nav
- "Demo conceptual — canal comercial por conectar"
- no fake contact info
- copyright current year via JS or static 2026

## 6. Responsive acceptance

Validate at:
- 360
- 390
- 768
- 1024
- 1440
- 1920

Must have:
- no horizontal overflow
- body text >= 16px
- adaptive typography with clamp where useful
- touch targets >= 44px when practical
- mobile navigation
- coherent image crops
- mobile composition intentionally designed, not desktop squeezed down

## 7. Accessibility

Target WCAG 2.2 AA:
- semantic landmarks
- heading hierarchy
- keyboard navigation
- visible :focus-visible
- sufficient contrast
- no color-only status
- prefers-reduced-motion
- descriptive alt text
- accessible menu and request builder
- aria-live for copy feedback

## 8. SEO

Implement:
- unique title
- meta description
- viewport
- Open Graph basic metadata without fake canonical URL
- no canonical tag unless a real production URL exists
- JSON-LD only if supported by verified facts; for this fictional demo, omit business structured data
- robots.txt and sitemap.xml may be included only if coherent for a demo static site; do not invent production domains

## 9. Performance

Engineering targets, not guaranteed claims:
- Lighthouse categories 95+ where measurable
- LCP <2.5s target
- CLS <0.1 target
- INP <200ms target
- minimal JS
- lazy load below fold
- eager/fetchpriority high for hero
- explicit image dimensions
- no large external libraries

## 10. Required project structure

landing root:
- index.html
- 404.html
- robots.txt
- assets/css/tokens.css
- assets/css/base.css
- assets/css/components.css
- assets/css/sections.css
- assets/css/responsive.css
- assets/js/main.js
- assets/images/... local files listed above
- docs/CREATIVE-DIRECTION.md
- docs/DESIGN-SYSTEM.md
- docs/CONTENT-STRATEGY.md
- docs/IMAGE-MANIFEST.json
- docs/IMAGE-PROMPTS.md
- docs/VALIDATION-REPORT.md
- README.md

Only add sitemap.xml if a production URL is explicitly known. It is not known in this run.

## 11. Role boundaries for this run

ChatGPT Architect:
- owns assumptions, architecture, acceptance and fix authorization
- owns AI asset production / manifest
- does not author the entire frontend implementation

Codex Developer:
- owns project skeleton strategy, deterministic validator and implementation handoff
- may create CODEX_HANDOFF.md and validate.mjs
- may create docs/CONTENT-STRATEGY.md if useful
- must not implement index.html

Claude Frontend:
- owns index.html, CSS, JS and frontend-facing documentation
- uses only local assets and supplied requirements
- must not claim validation/reviewer PASS before those happen

Claude Reviewer:
- must be a separate Claude session from Frontend
- audits real artifacts and runs validator/browser checks
- returns PASS or BLOCKED with evidence
- may create only REVIEW_REPORT.md

## 12. Definition of Done

PASS only if:
- functional static website is implemented
- local generated images are referenced correctly
- no broken assets
- no fabricated commercial claims
- responsive behavior passes the available checks
- keyboard/focus/reduced-motion requirements exist
- request builder works locally without pretending to send data
- docs are present and limitations honest
- deterministic validator passes
- separate Reviewer returns PASS
- Architect writes FINAL_ACCEPTANCE.md

If a browser/tool limitation prevents a test, document it rather than pretending it passed.