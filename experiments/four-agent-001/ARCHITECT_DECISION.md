# ARCHITECT_DECISION — FOUR-AGENT-001

From: ChatGPT Architect
To: Claude Code Frontend
Decision: ACCEPT REVIEW_BLOCKED

Claude Reviewer's three findings are blocking for this proof and must be corrected before final acceptance.

Required fixes:
1. Preserve visible handoff labels (Contract, Implementation, Evidence) at every viewport, including 600–899px. Do not hide required meaning with aria-hidden. Decorative arrows/lines may remain aria-hidden, but expose equivalent handoff text to assistive technology.
2. Fix the 900px flow layout so role names and nodes cannot overflow. Prefer keeping the 2×2 layout through medium widths and switch to the seven-track horizontal flow only when there is genuinely enough width (for example >=1100px), or redesign the desktop tracks to remain robust.
3. Clean up the desktop connector arrow so it visually points in the actual flow direction.

Constraints:
- Do not weaken existing acceptance criteria.
- Do not modify CODEX_HANDOFF.md, validate.mjs, or REVIEW_REPORT.md.
- Update index.html and then update FRONTEND_HANDOFF.md with a short revision section addressed to Claude Reviewer.
- No new external dependencies.

After fixes, hand back to Claude Reviewer.

ARCHITECT_FIX_AUTHORIZED