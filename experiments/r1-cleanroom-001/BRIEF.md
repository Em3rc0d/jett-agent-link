# FOUR-AGENT-001 — Shared brief

Goal: prove that four distinct agent roles can collaborate on one small deliverable.

Final artifact: a polished, responsive, single-file `index.html` landing page for "Jett Agent Link".

## Roles and authority

1. ChatGPT Architect
   - owns this brief, orchestration, acceptance criteria and final decision.
2. Codex Developer
   - must NOT build the final HTML.
   - derives a semantic UI/content contract and an automated validator for the final HTML.
3. Claude Code Frontend
   - consumes this brief + Codex handoff and implements the final `index.html`.
4. Claude Reviewer
   - separate Claude session from the frontend author.
   - audits the implementation against the brief and Codex contract.
   - returns PASS or BLOCKED with concrete findings.

## Visual direction

Dark, premium developer-tool aesthetic. Compact but breathable. No external assets, packages, fonts, images, APIs, or build step.
Use only HTML + CSS + optional vanilla JS in one file.

The page should include:
- Hero: "Jett Agent Link"
- One-line value proposition about cross-agent collaboration without human copy/paste.
- Four role cards: ChatGPT Architect, Codex Developer, Claude Code Frontend, Claude Reviewer.
- A visual communication flow connecting the four roles.
- A proof section showing FOUR-AGENT-001 status.
- A compact footer.

## Acceptance criteria

- valid standalone HTML file
- responsive down to 320px with no horizontal scrolling
- readable typography; body text >= 16px
- visible keyboard focus for interactive controls
- no external network dependencies
- no frameworks
- tasteful motion only if reduced-motion is respected
- semantic headings and landmarks
- visually polished enough for a public GitHub demo
- validator supplied by Codex must pass
- Claude Reviewer must independently audit the final HTML
- no agent may claim another agent's work

## Communication rule

Each agent receives artifacts/messages created by previous agents, leaves a durable handoff, and does not rely on human copy/paste.