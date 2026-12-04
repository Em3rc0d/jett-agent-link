# VISUAL ACCEPTANCE CONTRACT — LANDING-PAGE-001

Status: MANDATORY
Owner: ChatGPT Architect
Date: 2026-12-04
Source: the three PrimeDetail/ProDetail visual references supplied by the user.

This contract supersedes the prior generic "editorial dark/gold" interpretation wherever they conflict.

## 1. Core visual thesis

The target is a high-conversion premium automotive detailing landing page, not an editorial luxury magazine page.

Mandatory character:
- commercial;
- photographic;
- automotive-first;
- dense but readable;
- premium black/gold;
- modern sans-serif;
- immediate visual impact.

The car/detailing photography must be a protagonist, not a detached illustration after the copy.

## 2. Hero contract

Desktop 1024+:
- hero must behave visually like a 40/60 or 45/55 split: copy left, dominant automotive photography right;
- the image must visually merge with the hero background, not appear as a separate bordered gallery block beneath the copy;
- target hero viewport footprint: roughly 520–700 px tall, excluding header;
- H1 should occupy approximately 2–4 lines at desktop, not 5–7 editorial lines;
- use a bold geometric/system sans-serif stack; serif-led display typography is forbidden;
- one important phrase may use gold for emphasis;
- primary CTA: filled gold;
- secondary CTA: outlined/dark;
- CTAs sit directly under supporting copy;
- compact factual trust/process signals should sit within or immediately below the hero, similar in density to the references;
- no fake ratings, customer counts, years, guarantees, certifications, or partner logos.

Mobile:
- copy first, image immediately following or integrated;
- H1 remains bold sans, roughly 38–54 px depending width;
- no large empty gap between copy and image.

## 3. Navigation

- compact dark navigation;
- AUREUM DETAIL identity left;
- links centered/right;
- gold CTA or strong CTA treatment at desktop when layout permits;
- mobile menu remains accessible;
- nav should visually resemble a commercial service website rather than an editorial masthead.

## 4. Typography

Forbidden:
- serif as H1/H2 primary display language;
- book/magazine typography;
- overly elegant editorial spacing.

Required:
- system/geometric sans stack;
- H1: weight 750–900;
- section H2: weight 700–850;
- body 16–18 px;
- uppercase tracking only for small eyebrow labels;
- strong hierarchy through weight and scale rather than decorative typography.

## 5. Services section

Desktop:
- four service cards visible as a cohesive row/grid at large widths;
- every card must be photographic;
- use the available local assets:
  - polish;
  - ceramic;
  - interior;
  - hero image may be reused/cropped for exterior-maintenance if no fourth dedicated photo exists;
- photography should occupy roughly 45–60% of each card;
- copy remains compact;
- cards should feel commercial and clickable, not like long article panels;
- minimal radius, dark overlay/surface, gold icon/accent.

The previous blank fourth service card is a VISUAL FAIL.

## 6. Trust / benefits bar

Use a compact four-item bar inspired by the references, but only with truthful process-oriented statements:
- Evaluación previa;
- Criterio por superficie;
- Alcance claro;
- Orientación de mantenimiento.

Do not translate reference claims such as "Resultados garantizados", "500+", "4.9/5", "+3 años" into the demo.

## 7. Process section

- compact horizontal 3–4 step system on desktop;
- strong numeric markers 01/02/03/04;
- may pair one cinematic detailing image with the process;
- should not become a tall text-only editorial section.

## 8. Section density

The references are visually dense and commercially efficient.

Mandatory:
- avoid large unused vertical areas;
- normal desktop section padding generally 64–96 px, not 150–250 px;
- important content visible within each viewport;
- combine related content instead of creating many sparse full-width sections;
- use dividers/bands where they improve rhythm.

A page that looks like isolated text essays separated by empty black space is a VISUAL FAIL.

## 9. Color & surfaces

- near-black: #08090B to #111317;
- secondary charcoal: #15181D;
- warm gold: approximately #D5A84A to #F0C35A;
- white/off-white typography;
- dividers: subtle neutral/gold;
- no purple AI palette;
- no excessive gradients/glassmorphism;
- photography provides richness.

## 10. Image treatment

- real local files only;
- object-fit: cover;
- hero crop must preserve automotive subject;
- service cards use close-up detailing imagery;
- images may have subtle dark overlays for text legibility;
- no generic landscapes, roads, architecture or unrelated stock imagery in final acceptance.

FINAL MATERIALIZATION GATE:
Any placeholder or unrelated image in the delivered website is an automatic FAIL even if layout tests pass.

## 11. Copy density

Keep commercial copy shorter than the previous build:
- hero paragraph <= ~2 lines desktop;
- service descriptions usually <= 2–3 short lines;
- avoid repetitive disclaimer copy in every section;
- place demo/legal honesty where necessary without dominating the visual experience.

## 12. Required visual structure

Recommended desktop rhythm:

NAV
HERO [copy 40–45% | automotive image 55–60%]
TRUST BAR [4 compact items]
SERVICES [intro + 4 photographic cards]
WHY / DIFFERENTIATORS [compact]
PROCESS [image + steps or compact horizontal steps]
GALLERY / APPLICATIONS [3 strong images]
FAQ
REQUEST BUILDER
FOOTER

Problem/solution content from the brief may remain, but should be compressed into a commercially useful band/card system rather than two large editorial essays.

## 13. Visual rejection tests

Reviewer/Architect must BLOCK if any are true:
- primary H1/H2 language is serif;
- hero image is a separate full-width rectangle below the copy on desktop;
- automotive photography is visually secondary to typography;
- fourth service card lacks photography;
- large empty vertical regions dominate;
- page resembles a luxury editorial/article rather than an automotive service landing;
- unrelated placeholder imagery remains;
- design materially diverges from the supplied PrimeDetail references in composition and density.

## 14. Acceptance evidence

Final acceptance requires BOTH:
1. deterministic/functional gates;
2. visual evidence at 1440px desktop and 390px mobile.

The Architect must inspect the final rendered evidence against this contract before FINAL PASS.