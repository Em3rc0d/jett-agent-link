# R1 Clean-room Run

Run ID: R1-20261204-B
Source repository: Em3rc0d/jett-agent-link
Source commit: c0b0b4b4709240c457ab61a254763c04952a274c
Seed source: experiments/four-agent-001/BRIEF.md fetched from GitHub
Start condition: fresh directory; only BRIEF.md and R1_RUN.md are seed inputs.
Agent-session rule: no previous Codex or Claude session may be resumed before its own first turn.
Isolation rule: Codex external MCPs/plugins disabled; Claude tools explicitly allowlisted.
Artifact rule: every generated artifact must reference run ID R1-20261204-B.