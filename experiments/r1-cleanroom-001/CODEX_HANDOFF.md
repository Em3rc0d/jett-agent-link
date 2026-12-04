# Codex Developer handoff to Claude Code Frontend

Run ID: `R1-20261204-B`  
Protocol token: `FOUR-AGENT-001`

This document is the implementation-ready semantic, content, and UI contract for the future single-file `index.html`. Claude Code Frontend owns the implementation; this handoff does not prescribe another agent's authorship or review result.

## Deliverable boundaries

- Create one valid, standalone `index.html` containing all HTML, CSS, and any optional vanilla JavaScript.
- Do not use external assets, packages, fonts, images, APIs, frameworks, build steps, or network references. Avoid all `http://` and `https://` strings, including comments.
- The page must remain usable at a 320px viewport without horizontal scrolling. Do not declare a fixed CSS `min-width` greater than `320px`.
- Use `lang="en"`, a responsive viewport meta tag, and a concise title containing `Jett Agent Link`.
- Include the exact run ID `R1-20261204-B` and protocol token `FOUR-AGENT-001` as visible proof content.

## Semantic and content contract

Use a logical document outline and these landmarks:

1. A compact `<header>` with a text brand and optional in-page navigation. If links or buttons are present, they must have meaningful accessible names and obvious keyboard focus.
2. One `<main>` containing, in order:
   - Hero section: an `<h1>` with the exact text `Jett Agent Link`; a one-line value proposition communicating cross-agent collaboration without human copy/paste; and an optional in-page call to action.
   - Roles section: a descriptive heading and four peer cards. Each exact role name must appear, spelled and cased exactly once as a card heading: `ChatGPT Architect`, `Codex Developer`, `Claude Code Frontend`, and `Claude Reviewer`. Describe each role without claiming its work: architect/orchestration, semantic contract/validation, frontend implementation, and independent audit respectively.
   - Communication-flow section: a clear ordered flow connecting all four roles in the same sequence. CSS connectors, arrows, or numbered steps may supply the visual treatment, but the underlying content must remain comprehensible as an ordered list or equivalent semantic structure.
   - Proof section: show `FOUR-AGENT-001`, `R1-20261204-B`, and an honest status such as “Implementation ready” or “Validation pending.” Do not claim reviewer PASS before independent review.
3. A compact `<footer>` identifying the demo and run ID.

Avoid duplicating exact role-name strings outside their card headings; the flow may use short labels such as “Architect,” “Developer,” “Frontend,” and “Reviewer.”

## UI contract

- Direction: dark, premium developer-tool aesthetic; compact but breathable. Use a restrained near-black palette, subtle borders or glows, high-contrast text, and one or two cool accent colors.
- Layout: constrain the main content with a fluid max-width and responsive inline padding. Present the cards as a responsive grid that collapses cleanly to one column. All children must be shrinkable (`min-width: 0` where appropriate), and long identifiers must wrap.
- Typography: use a system-font stack only. Body copy must be at least `16px`, with a clear scale and comfortable line height.
- Flow: visually connect steps on wide screens and convert to a vertical sequence on narrow screens. Do not rely on color alone to convey order.
- Interaction: define a clearly visible `:focus-visible` style for every interactive element. Hover treatment must not be the only feedback.
- Motion: optional and restrained. Include a `@media (prefers-reduced-motion: reduce)` rule that disables or substantially reduces animation and smooth scrolling, even if motion use is minimal.
- Accessibility: maintain readable contrast, semantic heading order, and visible focus. Decorative elements should be ignored by assistive technology; meaningful status text must remain actual text.

## Completion gate

From the workspace, run `node validate.mjs`. Claude Code Frontend should hand off only after every individual check reports `PASS` and the final line is `VALIDATION PASS`. A validator pass complements rather than replaces the independent Claude Reviewer audit and manual checks for polish, semantics, 320px overflow, and body text size.