# R1 — Clean-room reproducibility

R1 verifies that FOUR-AGENT-001 can be regenerated from a fresh workspace without reusing previous agent sessions or generated artifacts.

## Verified status

- Clean workspace reproduction: PASS
- Codex isolated from external MCPs/plugins: PASS
- Claude Frontend isolated with restricted mode: PASS
- Claude Reviewer isolated in a separate session: PASS
- Deterministic validator: PASS
- Responsive reviewer audit: PASS
- Public unauthenticated clone: PENDING while this repository is private
- Second physical machine: PENDING
- Independent third-party reproduction: PENDING

Canonical evidence: experiments/r1-cleanroom-001/.

## Requirements

Required: Node.js 20+, Git, authenticated Codex CLI, authenticated Claude Code, and ChatGPT with Desktop Commander or an equivalent authorized local-computer bridge.

Optional but recommended: Microsoft Edge for the same headless responsive checks used in R1.

Run:

    npm run r1:doctor

A valid environment ends with:

    R1 DOCTOR PASS

Use npm run r1:doctor -- --json when an orchestrator needs detected executable paths.

## Prepare a clean workspace

Never reproduce inside an existing evidence directory.

Run:

    npm run r1:prepare -- --out C:\path\to\fresh-run

The command must create a new directory containing exactly BRIEF.md and R1_RUN.md. It fails closed if the target directory already exists.

The seed comes from scenarios/four-agent-001/BRIEF.md, not from an earlier generated HTML or handoff.

## Role sequence

    ChatGPT Architect
          ↓
    Codex Developer
          ↓
    Claude Code Frontend
          ↓
    Codex validator
          ↓
    Claude Reviewer
          ↓
         PASS

If Reviewer returns BLOCKED, ChatGPT Architect writes an explicit decision, resumes the SAME Frontend session for fixes, reruns the validator, then resumes the SAME Reviewer session.

## Codex isolation contract

Start a new Codex session. Do not resume a previous one.

Use the native Codex executable reported by r1:doctor. On the verified Windows environment this matters because the npm-level shim did not resolve the Windows sandbox helper correctly.

Required properties:
- exec
- --skip-git-repo-check for a prepared non-Git run directory
- -s workspace-write
- --disable plugins
- --disable browser_use
- --disable computer_use
- --disable apps
- --disable hooks
- disable configured external MCP servers for that invocation

The verified Windows run disabled serena, context7, playwright, chrome-devtools, mobile-mcp, maestro and node_repl.

Codex may retain its internal code-mode host and Windows sandbox runtime because those are required for controlled workspace file access.

Codex must create only CODEX_HANDOFF.md and validate.mjs. It must not create index.html.

## Claude Code Frontend isolation contract

Start a new Claude session. Do not resume on the first frontend turn.

Required flags:

    --restricted
    --strict-mcp-config
    --disable-slash-commands
    --permission-mode acceptEdits
    --tools Read,Write,Edit

Frontend creates only index.html and FRONTEND_HANDOFF.md and must not claim validator or reviewer PASS.

## Validator gate

After Frontend completes:

    node validate.mjs

Do not continue to final acceptance unless the process exits 0 and prints VALIDATION PASS.

## Claude Reviewer isolation contract

Reviewer must be a new Claude session, distinct from Frontend.

Recommended flags:

    --restricted
    --strict-mcp-config
    --disable-slash-commands
    --permission-mode auto
    --tools Read,Write,PowerShell

Reviewer may run node validate.mjs and local headless-browser checks. Temporary browser artifacts must stay outside the canonical run directory.

Reviewer creates only REVIEW_REPORT.md and returns PASS or BLOCKED.

## Canonical completion

A passing run should contain:

- BRIEF.md
- R1_RUN.md
- CODEX_HANDOFF.md
- validate.mjs
- index.html
- FRONTEND_HANDOFF.md
- REVIEW_REPORT.md
- FINAL_ACCEPTANCE.md
- R1_CLEANROOM_REPORT.md

Control prompts, launch scripts, screenshots, session metadata and temporary browser files are not canonical artifacts.

## What R1 proves

R1 proves regeneration from a fresh workspace, fresh agent sessions and isolated runtime configuration on an authorized machine.

R1 does not by itself prove that an arbitrary third party can reproduce the project. That stronger claim requires an accessible repository plus an independent reproduction on another environment.