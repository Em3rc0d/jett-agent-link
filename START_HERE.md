# Start Here — Reproduce Jett Agent Link

This is the shortest path to reproduce the four-agent proof.

## What you need first

Install and authenticate:

- Node.js 20+
- Git
- Claude Code
- Codex CLI
- Desktop Commander connected to ChatGPT, or an equivalent authorized local-computer bridge

You do **not** manually relay messages between agents.

## One prompt to start

Open a new ChatGPT conversation and paste:

> Use Desktop Commander on my computer.
>
> Clone https://github.com/Em3rc0d/jett-agent-link.git into a fresh local directory.
>
> Then read, in this order:
> 1. START_HERE.md
> 2. CHATGPT_CLEANROOM_BOOTSTRAP.md
> 3. docs/R1-CLEANROOM.md
>
> Reproduce FOUR-AGENT-001 autonomously from a fresh workspace.
>
> Treat yourself as ChatGPT Architect. Invoke Codex Developer and two separate Claude Code sessions exactly as documented. Do not ask me to copy/paste messages between agents. Stop only if a required prerequisite or gate is genuinely BLOCKED.
>
> At the end, report the run ID, source commit, validator result, reviewer verdict, canonical artifacts, and the status of clean-workspace, public-clone, second-machine, and independent-third-party reproducibility.

That is enough for ChatGPT to bootstrap the documented workflow.

## What ChatGPT will do

ChatGPT should:

1. Clone the public repository.
2. Run `npm run r1:doctor -- --json`.
3. Create a fresh run directory with `npm run r1:prepare`.
4. Act as **ChatGPT Architect**.
5. Start a fresh **Codex Developer** session to create:
   - `CODEX_HANDOFF.md`
   - `validate.mjs`
6. Start a fresh **Claude Code Frontend** session to create:
   - `index.html`
   - `FRONTEND_HANDOFF.md`
7. Run the Codex validator.
8. Start a **separate Claude Reviewer** session.
9. If Reviewer says BLOCKED:
   - ChatGPT writes the architecture decision.
   - resumes the same Frontend session for fixes.
   - reruns validation.
   - resumes the same Reviewer session.
10. If Reviewer says PASS:
   - ChatGPT writes final acceptance and the clean-room report.

The user should not relay agent messages manually.

## How the connection works

There is no hidden direct network connection between ChatGPT and Claude.

The tested path is:

```text
ChatGPT
  |
  | Desktop Commander
  v
local computer
  |
  +--> Codex CLI
  |
  +--> Claude Code CLI
```

ChatGPT invokes the authenticated local CLIs, reads their responses, decides the next action, and resumes the correct session when continuity is required.

## Why there are two Claude sessions

They have different authorities:

- **Claude Code Frontend** authors the frontend.
- **Claude Reviewer** independently audits it.

The Reviewer must not be the same session as the author.

## Current reproducibility status

- Public unauthenticated clone: PASS
- Clean-workspace reproduction: PASS
- Four-agent collaboration: PASS
- Fresh agent sessions: PASS
- Independent reviewer gate: PASS
- Second physical machine: PENDING
- Independent third-party reproduction: PENDING

The remaining strongest proof is for another person on another machine to follow this file and reach PASS without help from the original environment.
