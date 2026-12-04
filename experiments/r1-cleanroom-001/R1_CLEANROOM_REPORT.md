# R1 CLEAN-ROOM REPORT

## Verdict

PASS — R1-20261204-B

## Source

Repository: Em3rc0d/jett-agent-link
Commit: c0b0b4b4709240c457ab61a254763c04952a274c
Seed: experiments/four-agent-001/BRIEF.md

The seed was retrieved from GitHub, not copied from the previous local experiment directory.

## Clean start

The canonical run directory began with exactly two files:
- BRIEF.md
- R1_RUN.md

All subsequent canonical files were generated during this run.

Final canonical files:
- BRIEF.md
- R1_RUN.md
- CODEX_HANDOFF.md
- validate.mjs
- index.html
- FRONTEND_HANDOFF.md
- REVIEW_REPORT.md
- FINAL_ACCEPTANCE.md
- R1_CLEANROOM_REPORT.md

Control prompts and launch scripts were kept in a separate control directory and are not agent artifacts.

## Runtime isolation

### Codex
- Codex CLI: 0.172.0
- model: gpt-5.6-sol
- new non-resumed session
- sandbox: workspace-write
- native vendor binary used so Windows sandbox resources resolve correctly
- plugins disabled
- browser/computer-use/apps/hooks disabled
- configured external MCP servers disabled for the invocation

### Claude Code Frontend
- Claude Code: 2.1.332
- model: claude-sonnet-5-5
- new non-resumed session
- --restricted
- --strict-mcp-config
- user/project/local settings ignored by restricted mode
- plugin language servers not started
- tools: Read, Write, Edit only

### Claude Reviewer
- separate new Claude session
- --restricted
- --strict-mcp-config
- tools: Read, Write, PowerShell
- only REVIEW_REPORT.md was written in the canonical workspace
- browser test artifacts remained under the OS temp directory

## Validation

Validator result: 12/12 PASS and VALIDATION PASS.

Reviewer result: REVIEW_R1_PASS.

Reviewer measured:
- exact 320px iframe viewport: no overflow, minimum text 16px
- exact 375px iframe viewport: no overflow, minimum text 16px
- additional real/headless viewports through desktop: no overflow
- no external dependencies
- required role names, run ID and protocol token present
- semantic landmarks, focus-visible and reduced-motion behavior present

## Freshness

The R1 HTML and Codex contract have different SHA-256 hashes from the earlier FOUR-AGENT-001 artifacts.

## Remaining reproducibility gates

- PUBLIC-CLONE: pending while repository remains private.
- SECOND-MACHINE: pending.
- INDEPENDENT-THIRD-PARTY: pending.

R1_CLEANROOM_PASS