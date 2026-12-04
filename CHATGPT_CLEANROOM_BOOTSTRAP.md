# ChatGPT Clean-room Bootstrap

Use Desktop Commander on my computer and reproduce Jett Agent Link FOUR-AGENT-001 from a fresh workspace.

Repository: Em3rc0d/jett-agent-link

Rules:

1. Work from a fresh checkout or other repository-backed copy. Do not use artifacts from a previous run as generation inputs.
2. Run npm run r1:doctor -- --json. Stop with a clear BLOCKED result if Node, Git, authenticated Claude Code, or authenticated Codex are unavailable.
3. Run npm run r1:prepare -- --out <fresh sibling directory>. The prepared directory must initially contain only BRIEF.md and R1_RUN.md.
4. Treat yourself as ChatGPT Architect. Own orchestration, gates, decisions and final acceptance.
5. Start Codex Developer in a NEW non-resumed session. Use the Codex executable reported by doctor, workspace-write sandbox, disable plugins/browser/computer-use/apps/hooks, and disable configured external MCP servers for that invocation. Codex may read only the prepared workspace inputs and must create only CODEX_HANDOFF.md and validate.mjs. It must not create index.html.
6. Start Claude Code Frontend in a NEW non-resumed session with --restricted --strict-mcp-config --disable-slash-commands --permission-mode acceptEdits --tools Read,Write,Edit. It may read only the prepared workspace artifacts and must create only index.html and FRONTEND_HANDOFF.md.
7. Run node validate.mjs yourself. Require exit code 0 and VALIDATION PASS.
8. Start Claude Reviewer in a SEPARATE NEW session with --restricted --strict-mcp-config --disable-slash-commands --permission-mode auto --tools Read,Write,PowerShell. It must independently read the canonical artifacts, run the validator, perform local responsive/browser checks when available, and create only REVIEW_REPORT.md.
9. If Reviewer returns BLOCKED, write ARCHITECT_DECISION.md containing only the authorized fixes. Resume the SAME Frontend session for the revision, rerun the validator, then resume the SAME Reviewer session for re-review.
10. If Reviewer returns PASS, write FINAL_ACCEPTANCE.md and a concise R1_CLEANROOM_REPORT.md.
11. Keep control prompts, cmd/ps1 launchers, screenshots and raw session metadata OUTSIDE the canonical run directory.
12. Do not ask me to copy/paste between agents.
13. Do not claim independent/public reproducibility unless the repository is accessible to the reproducer and a separate environment has actually completed the run.

Use docs/R1-CLEANROOM.md as the normative procedure.

At the end report the run ID, source commit, validator result, Reviewer verdict, canonical artifact list, residual limitations, and the status of clean-workspace, public-clone, second-machine and independent-third-party gates.