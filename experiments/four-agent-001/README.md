# FOUR-AGENT-001

A minimal end-to-end proof that four logical agent roles can collaborate on one real deliverable.

## Deliverable

`index.html` — a standalone, polished landing page for Jett Agent Link.

## Agent chain

```text
ChatGPT Architect
      |
      v
Codex Developer
      |
      v
Claude Code Frontend
      |
      v
Claude Reviewer
      |
   BLOCKED
      |
      v
ChatGPT Architect
      |
      v
Claude Code Frontend
      |
      v
Codex Validator
      |
      v
same Claude Reviewer
      |
     PASS
      |
      v
ChatGPT Architect
FINAL ACCEPTANCE
```

## Evidence

- `BRIEF.md` — ChatGPT Architect's requirements and authority model.
- `CODEX_HANDOFF.md` — Codex Developer's implementation contract.
- `validate.mjs` — Codex Developer's deterministic validator.
- `index.html` — Claude Code Frontend's artifact.
- `FRONTEND_HANDOFF.md` — frontend handoff and revision notes.
- `REVIEW_REPORT.md` — Claude Reviewer's initial BLOCKED verdict and final re-review.
- `ARCHITECT_DECISION.md` — ChatGPT Architect's response to the review gate.
- `FINAL_ACCEPTANCE.md` — final ChatGPT Architect acceptance.

## Final result

- Codex validator: 14/14 PASS.
- Claude Reviewer: FINAL_REVIEW_PASS.
- ChatGPT Architect: FINAL_ACCEPTANCE_PASS.