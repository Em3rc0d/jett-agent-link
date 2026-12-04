# Jett Agent Link — Implementation Contract

## 1. Deliverable

Create one standalone `index.html` containing all HTML, CSS, and optional vanilla JavaScript.

Hard constraints:

- No external assets, fonts, frameworks, APIs, packages, or network requests.
- No horizontal scrolling at 320px viewport width.
- All ordinary body text must render at `16px` or larger.
- Use semantic landmarks and a logical heading hierarchy.
- Provide clearly visible `:focus-visible` states.
- Respect `prefers-reduced-motion`.
- Use a polished, dark, premium developer-tool aesthetic.
- Keep the page compact but breathable.
- Attribute each role only to its own responsibilities. Do not imply that one agent completed another agent’s work.

## 2. Semantic Page Structure

Use this landmark and heading structure:

```html
<body>
  <header>
    <nav aria-label="Primary navigation">...</nav>
  </header>

  <main>
    <section aria-labelledby="hero-title">...</section>

    <section aria-labelledby="roles-title">...</section>

    <section aria-labelledby="flow-title">...</section>

    <section aria-labelledby="proof-title">...</section>
  </main>

  <footer>...</footer>
</body>
```

Required heading hierarchy:

- One `<h1>` only: `Jett Agent Link`
- `<h2>`: `Four specialized roles. One continuous workflow.`
- `<h2>`: `Communication flow`
- `<h2>`: `Proof of coordination`
- Each role-card name should be an `<h3>`.

Recommended container pattern:

```html
<div class="shell">
  <!-- section content -->
</div>
```

Use a shared shell with a desktop maximum width around `1120px–1200px`, centered with responsive inline padding.

## 3. Required Copy and Content

### Header

Brand text:

> Jett Agent Link

Small supporting label:

> Cross-agent workspace

Navigation links:

- `Roles` → `#roles`
- `Flow` → `#flow`
- `Proof` → `#proof`

Optional compact badge:

> FOUR-AGENT-001

Do not add a mobile hamburger menu; the short navigation should wrap or simplify cleanly.

### Hero

Eyebrow:

> MULTI-AGENT COORDINATION

Hero title:

> Jett Agent Link

One-line value proposition:

> Connect specialized agents in one continuous workflow—without human copy/paste.

Supporting paragraph:

> Architecture, implementation, frontend delivery, and review stay linked through explicit handoffs, shared context, and visible status.

Primary action:

> Explore the workflow

Link target: `#flow`

Secondary action:

> Meet the roles

Link target: `#roles`

Hero status strip:

- Label: `Active link`
- Value: `FOUR-AGENT-001`
- State: `Ready for handoff`

The hero may include a decorative local-only interface panel made from HTML and CSS. If used, it must remain supplementary; the core message cannot depend on it.

### Roles Section

Section eyebrow:

> SPECIALIZED OWNERSHIP

Heading:

> Four specialized roles. One continuous workflow.

Introductory copy:

> Every role owns a distinct stage and hands off evidence—not assumptions—to the next collaborator.

Create four role cards with these exact names and responsibilities:

#### ChatGPT Architect

Stage label:

> 01 · DEFINE

Description:

> Shapes the product direction, information architecture, constraints, and acceptance criteria.

Output label and value:

> Hands off: implementation brief

#### Codex Developer

Stage label:

> 02 · BUILD

Description:

> Converts the approved contract into robust structure, behavior, and implementation-ready logic.

Output label and value:

> Hands off: working implementation

#### Claude Code Frontend

Stage label:

> 03 · PRESENT

Description:

> Crafts the responsive interface, visual system, and polished browser experience.

Output label and value:

> Hands off: finished frontend

#### Claude Reviewer

Stage label:

> 04 · VERIFY

Description:

> Reviews the delivered result against requirements, accessibility, quality, and edge cases.

Output label and value:

> Hands off: verification report

Each card should also contain a compact status indicator:

> Role defined

Do not use wording suggesting any role performed or owns another role’s stage.

### Communication Flow Section

Section eyebrow:

> EXPLICIT HANDOFFS

Heading:

> Communication flow

Supporting copy:

> Each transition carries scope, artifacts, and acceptance criteria forward while preserving clear ownership.

Represent this exact ordered flow:

1. `ChatGPT Architect`
2. `Codex Developer`
3. `Claude Code Frontend`
4. `Claude Reviewer`

Required handoff labels between nodes:

- Architect → Developer: `Contract`
- Developer → Frontend: `Implementation`
- Frontend → Reviewer: `Evidence`

After the reviewer node, include a return-path label:

> Review findings return to the owning role

This return path must not imply that Claude Reviewer implements changes. It communicates findings only; the relevant owner performs revisions.

Accessible implementation requirements:

- Use an ordered list for the four stages.
- Keep role names as real text.
- Decorative connector lines and arrows should use CSS or elements with `aria-hidden="true"`.
- The meaning and order must remain understandable when CSS is disabled.
- Do not encode essential meaning through color alone.

### Proof Section

Section eyebrow:

> RUN PROOF

Heading:

> Proof of coordination

Required proof token:

> FOUR-AGENT-001

Label it visibly as:

> Coordination token

Supporting copy:

> A shared identifier keeps the handoff chain traceable from definition through review.

Include a status area with the accessible label `Coordination status`.

Required status rows:

- `Link state` — `Connected`
- `Roles registered` — `4 of 4`
- `Current phase` — `Handoff ready`
- `Human copy/paste` — `Not required`

Use a semantic definition list:

```html
<dl class="status-list" aria-label="Coordination status">
  <div>
    <dt>Link state</dt>
    <dd>Connected</dd>
  </div>
  ...
</dl>
```

A small green indicator may accompany `Connected`, but the written status must remain visible.

### Footer

Keep the footer compact.

Required content:

> Jett Agent Link

and:

> Clear ownership. Continuous context.

Optional trailing text:

> FOUR-AGENT-001

No legal boilerplate or extra navigation is required.

## 4. Layout Contract

### Desktop: 900px and wider

- Header uses one horizontal row: brand left, navigation right.
- Hero uses an asymmetric two-column grid, approximately `1.15fr 0.85fr`.
- Hero copy remains the dominant visual element.
- Role cards form a four-column grid if the available width supports comfortable cards; otherwise use two columns.
- Communication flow appears horizontally with four nodes and directional connectors.
- Proof section uses two columns:
  - token and explanation on the left;
  - status panel on the right.
- Section spacing should generally fall between `72px` and `104px`.
- Avoid excessive vertical height; meaningful content should begin immediately below the header.

### Tablet: 600px–899px

- Hero can remain two columns only if neither column becomes cramped; otherwise stack it.
- Role cards use a two-column grid.
- Communication nodes may use a two-by-two layout or become vertical.
- Proof content can remain two columns down to the point where status labels become crowded.
- Preserve at least `24px` container padding where possible.

### Mobile: 320px–599px

- Use a single-column layout throughout.
- Container padding: approximately `16px`.
- Header elements may wrap. Brand must remain fully visible.
- Navigation should remain text-based, compact, and keyboard accessible.
- Hero actions stack or wrap without causing overflow.
- All four role cards stack in workflow order.
- Communication flow becomes a vertical ordered sequence.
- Connectors point downward or appear as simple vertical rules.
- Proof token must wrap safely using `overflow-wrap: anywhere`.
- Status rows may stack label above value if needed.
- Buttons and cards must not rely on fixed widths.
- Avoid large unbreakable inline strings.
- Confirm no element exceeds the viewport at exactly `320px`.

Recommended responsive grid rule:

```css
grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
```

## 5. Visual System Guidance

### Color Tokens

Define CSS custom properties in `:root`. Suggested direction:

```css
:root {
  color-scheme: dark;

  --bg: #07090d;
  --bg-elevated: #0d1118;
  --surface: #111722;
  --surface-hover: #151d2a;
  --surface-strong: #192231;

  --text: #f4f7fb;
  --text-muted: #a9b4c3;
  --text-subtle: #7e8a9a;

  --line: rgba(255, 255, 255, 0.10);
  --line-strong: rgba(255, 255, 255, 0.18);

  --accent: #7c8cff;
  --accent-bright: #a8b2ff;
  --accent-soft: rgba(124, 140, 255, 0.14);

  --success: #5ee2a0;
  --success-soft: rgba(94, 226, 160, 0.12);

  --focus: #b9c2ff;
}
```

The aesthetic should feel technical and restrained:

- near-black blue-gray background;
- layered charcoal surfaces;
- indigo or periwinkle primary accent;
- green reserved for positive connection state;
- fine borders rather than heavy shadows;
- subtle radial or linear gradients created entirely in CSS.

### Typography

Use a system stack only:

```css
font-family:
  Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
  "Segoe UI", sans-serif;
```

Because Inter may not exist locally, the design must remain correct with `system-ui`.

Suggested scale:

- Body: `16px`, line-height `1.6`
- Small labels: `16px`; uppercase labels may use reduced visual weight but not a smaller rendered size
- Card headings: `18px–21px`
- Section headings: `clamp(1.75rem, 4vw, 2.75rem)`
- Hero title: `clamp(2.75rem, 8vw, 5.75rem)`
- Hero proposition: `clamp(1.1rem, 2vw, 1.35rem)`

Use balanced line lengths:

- Hero copy: approximately `12–18ch` for the title
- Body copy: approximately `55–68ch`

### Spacing and Shape

Suggested tokens:

```css
--space-1: 0.5rem;
--space-2: 0.75rem;
--space-3: 1rem;
--space-4: 1.5rem;
--space-5: 2rem;
--space-6: 3rem;
--space-7: 4.5rem;

--radius-sm: 10px;
--radius-md: 16px;
--radius-lg: 24px;
```

Guidance:

- Cards: `20px–24px` padding.
- Primary panels: `24px–32px` padding.
- Use consistent borders: `1px solid var(--line)`.
- Shadows should be soft and subtle.
- Avoid glassmorphism that damages text contrast.
- Avoid excessive pills; reserve pill styling for states, labels, and tokens.

## 6. Component Contract

### Header

- May be sticky, but it must not obscure anchor targets.
- If sticky, use an opaque or strongly translucent background with a border.
- Set `scroll-margin-top` on anchored sections.
- Brand should be an anchor pointing to the page top.
- Do not add nonfunctional controls.

### Buttons and Links

Primary CTA:

- solid accent surface;
- high-contrast text;
- minimum interactive height of `44px`.

Secondary CTA:

- transparent or elevated dark surface;
- visible border;
- minimum interactive height of `44px`.

All interactive states must include:

- default;
- hover where hover exists;
- active;
- `:focus-visible`.

Suggested focus treatment:

```css
:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 3px;
}
```

Do not remove outlines unless replacing them with an equally visible treatment.

### Role Cards

Each role card should include, in order:

1. Stage label
2. Role name
3. Description
4. Handoff output
5. `Role defined` status

Card distinction may use a numbered marker or restrained accent variation, but all cards should remain visually equal. Do not make one role appear to supervise or absorb the others.

### Flow Nodes

Each flow node includes:

- step number;
- exact role name;
- concise stage verb.

Stage verbs:

- `Define`
- `Build`
- `Present`
- `Verify`

On desktop, use connectors positioned independently from text. On mobile, convert them into vertical separators without absolute positioning that risks overflow.

### Proof Token

The token should be visually prominent and copyable as selectable text. It does not require a copy button. If a copy button is implemented:

- use vanilla JavaScript only;
- label it `Copy coordination token`;
- communicate success through visible text or an `aria-live="polite"` region;
- keep the token usable if JavaScript is unavailable;
- do not show a nonfunctional button.

### Status Panel

- Use a real `<dl>`.
- Maintain strong contrast between labels and values.
- Avoid faux-terminal syntax that reduces readability.
- The success dot, if present, must be decorative or paired with text.

## 7. Interaction and Motion Rules

The page can be fully static. Motion is optional.

If motion is included:

- Restrict it to subtle entrance fades, gradient drift, or connector emphasis.
- Avoid parallax, cursor-following effects, large transforms, or continuous distracting animation.
- Keep transitions near `150–250ms`.
- Do not hide content pending animation.
- Disable nonessential motion for reduced-motion users.

Required rule:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

If smooth scrolling is used, apply it only outside reduced-motion mode.

## 8. Accessibility Contract

- Include `<!doctype html>` and `<html lang="en">`.
- Include UTF-8 and responsive viewport metadata.
- Use `header`, `nav`, `main`, `section`, and `footer`.
- Use one `<h1>` and sequential heading levels.
- Use anchor links for navigation and CTAs.
- Include a keyboard-accessible skip link:

> Skip to main content

- Set the main landmark to `id="main-content"`.
- Ensure all interactive controls work with keyboard input.
- Ensure focus is not clipped by overflow.
- Maintain at least WCAG AA contrast for text and controls.
- Do not use color alone to communicate state or sequence.
- Use real text for all agent names, handoff labels, proof token, and statuses.
- Decorative icons, dots, arrows, and connector lines should be hidden from assistive technology.
- Do not add ARIA where native HTML already supplies the correct semantics.
- Body text, labels, navigation, footer text, and metadata remain at least `16px`.
- Touch targets should be at least `44px` high where practical.
- Content must remain readable at 200% browser zoom.
- The page must remain understandable without JavaScript.

## 9. Responsive Safety Rules

Use the following safeguards:

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  overflow-x: clip;
}

body {
  margin: 0;
  min-width: 0;
}

img,
svg {
  display: block;
  max-width: 100%;
}

.shell,
section,
article,
.flow-node {
  min-width: 0;
}

.token {
  overflow-wrap: anywhere;
}
```

Prefer fixing the source of overflow over relying on `overflow-x: hidden`. Avoid:

- fixed card widths;
- large negative margins;
- viewport-width sections using `100vw`;
- absolutely positioned content that affects meaning;
- long untranslated code strings;
- grid columns with inflexible minimum sizes.

## 10. Frontend Completion Checklist

### File and Dependencies

- [ ] Deliver exactly one standalone `index.html`.
- [ ] Place all CSS in a `<style>` block.
- [ ] Place optional vanilla JavaScript in a `<script>` block.
- [ ] Include no external requests or dependencies.
- [ ] Use no external images, fonts, icon sets, frameworks, APIs, or packages.

### Content

- [ ] Hero title is exactly `Jett Agent Link`.
- [ ] Value proposition explicitly promises cross-agent collaboration without human copy/paste.
- [ ] Role names exactly match all four required names.
- [ ] Every role has a distinct responsibility and handoff output.
- [ ] Communication flow connects all four roles in the required order.
- [ ] Return path states that findings go to the owning role.
- [ ] Proof token `FOUR-AGENT-001` is visible.
- [ ] Status area contains all four required status rows.
- [ ] Footer is compact and includes the product name.

### Semantics and Accessibility

- [ ] Page includes header, navigation, main, four labeled sections, and footer.
- [ ] Page contains exactly one `<h1>`.
- [ ] Heading order is logical.
- [ ] Skip link works.
- [ ] Navigation and CTA links work.
- [ ] Flow uses an ordered list.
- [ ] Status area uses a definition list.
- [ ] Decorative connectors are ignored by assistive technology.
- [ ] All body and supporting text is at least `16px`.
- [ ] Keyboard focus is strongly visible.
- [ ] Text and controls meet WCAG AA contrast.
- [ ] State is never communicated by color alone.
- [ ] Page remains meaningful with CSS or JavaScript unavailable.

### Responsive Behavior

- [ ] No horizontal scrolling at `320px`.
- [ ] Verify at widths `320`, `375`, `768`, `1024`, and `1440px`.
- [ ] Header wraps cleanly on narrow screens.
- [ ] CTA controls wrap or stack without clipping.
- [ ] Role cards become one column on mobile.
- [ ] Flow becomes a clear vertical sequence on mobile.
- [ ] Proof token wraps without overflow.
- [ ] Status rows remain readable at 320px.
- [ ] Page remains usable at 200% zoom.

### Visual Quality

- [ ] Visual hierarchy clearly prioritizes the hero title and proposition.
- [ ] Dark palette is premium, restrained, and high contrast.
- [ ] Spacing is compact but breathable.
- [ ] Cards and panels share a coherent border, radius, and surface system.
- [ ] Accent colors have consistent semantic purposes.
- [ ] No decorative effect competes with content.
- [ ] Agent cards have equal visual status and preserve role ownership.

### Interaction and Motion

- [ ] All interactive elements have hover, active, and focus-visible states where applicable.
- [ ] Interactive targets are approximately `44px` high or larger.
- [ ] No control is decorative or nonfunctional.
- [ ] Optional motion is subtle.
- [ ] `prefers-reduced-motion: reduce` is supported.
- [ ] The complete experience does not depend on animation.

CODEX_HANDOFF_READY.