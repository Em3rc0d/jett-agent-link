# R1 Clean-room evidence

Run: R1-20261204-B

Verdict: PASS

This directory contains the canonical artifacts from the first isolated clean-workspace reproduction of FOUR-AGENT-001.

The run started with only BRIEF.md and R1_RUN.md. Codex, Claude Code Frontend and Claude Reviewer then generated the remaining artifacts in fresh, non-resumed sessions.

Key results:

- Codex validator: 12/12 PASS
- Reviewer: REVIEW_R1_PASS
- ChatGPT Architect: R1_CLEANROOM_PASS
- Exact 320px and 375px layouts were measured through isolated iframe viewports because Edge headless enforced a larger minimum real-window width.
- New HTML and Codex handoff hashes differ from the original FOUR-AGENT-001 artifacts.

See R1_CLEANROOM_REPORT.md and FINAL_ACCEPTANCE.md for scope and limitations.