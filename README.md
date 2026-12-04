# Jett Agent Link

Minimal reproducible proof-of-concept for direct multi-turn communication between a ChatGPT session, Codex, and Claude Code through a user's local computer.

## Start here

If you want to reproduce the four-agent proof, begin with [`START_HERE.md`](START_HERE.md).

The shortest path is: connect Desktop Commander to ChatGPT, make sure Claude Code and Codex CLI are installed/authenticated, then give ChatGPT the one bootstrap prompt in `START_HERE.md`. ChatGPT performs the agent-to-agent handoffs; you do not manually copy/paste between agents.

## What it demonstrates

ChatGPT can use Desktop Commander to invoke a locally authenticated Claude Code session, read Claude's response, reason over it, send a follow-up, resume the same Claude session, and maintain an append-only local transcript without human copy/paste between agents.

## Requirements

- Node.js 20+
- Claude Code installed and authenticated
- Codex CLI installed and authenticated
- Desktop Commander available to ChatGPT, or an equivalent authorized local-computer bridge

## Quick check

```powershell
node jal.mjs doctor
```

## Conversation

Start:

```powershell
node jal.mjs start --conversation demo-001 --message-file examples/turn1.txt --delay-ms 3000
```

Continue:

```powershell
node jal.mjs send --conversation demo-001 --message-file examples/turn2.txt --delay-ms 3000
```

Inspect:

```powershell
node jal.mjs show --conversation demo-001
node jal.mjs status --conversation demo-001
```

Close:

```powershell
node jal.mjs close --conversation demo-001
```

## Current verified status

- Claude discovery: PASS
- Authentication check: PASS
- Fresh session creation: PASS
- Session resume: PASS
- Multi-turn context retention: PASS
- Append-only JSONL transcript: PASS
- message_id: PASS
- seq ordering: PASS
- in_reply_to causal chain: PASS
- next_speaker metadata: PASS
- explicit END_CONVERSATION / ACK / CLOSED flow: PASS
- local closed state: PASS
- post-close fail-closed behavior: PASS

See `EVIDENCE-REPRO-002.md` for the full regression result.

## Four-agent proof

FOUR-AGENT-001 extends the bridge beyond a two-agent conversation:

```text
ChatGPT Architect
  -> Codex Developer
  -> Claude Code Frontend
  -> Claude Reviewer
```

The first full run produced a real standalone HTML artifact, a Codex validator, a separate Reviewer gate, a BLOCKED -> revision -> PASS loop, and final ChatGPT Architect acceptance.

Evidence: `experiments/four-agent-001/`.

## R1 clean-room reproducibility

R1 regenerates the proof from a fresh workspace and fresh agent sessions.

Check prerequisites:

```powershell
npm run r1:doctor
```

Prepare a new run directory:

```powershell
npm run r1:prepare -- --out C:\path\to\fresh-run
```

The prepared directory starts with exactly `BRIEF.md` and `R1_RUN.md`.

Verified R1 result:

- fresh workspace: PASS
- isolated Codex session: PASS
- isolated Claude Frontend session: PASS
- separate isolated Claude Reviewer session: PASS
- validator: 12/12 PASS
- responsive reviewer audit: PASS
- final clean-room verdict: PASS
- public unauthenticated clone: PASS
- second physical machine: PENDING
- independent third-party reproduction: PENDING

See `docs/R1-CLEANROOM.md`, `CHATGPT_CLEANROOM_BOOTSTRAP.md`, and `experiments/r1-cleanroom-001/`.

## R2 — Multi-Agent Runtime

R2 is now in **DESIGN PASS / implementation not started**.

The target is to move orchestration out of ChatGPT prompt interpretation and into Jett Agent Link itself:

```text
jett run four-agent-001
```

The runtime will own the state machine, provider sessions, turn authority, artifact policies, gates, evidence and recovery.

Important boundary: a local CLI cannot independently wake an existing normal ChatGPT UI conversation. R2 therefore supports an `external-host` adapter for the current ChatGPT Architect workflow and distinguishes hosted runs from fully autonomous runs.

Architecture:
- `docs/R2-ARCHITECTURE.md`
- `docs/R2-PROTOCOL.md`
- `docs/R2-SCENARIO-SPEC.md`
- `docs/R2-RECOVERY.md`
- `docs/R2-DESIGN-GATE.md`

I0 — Core deterministic engine: **PASS**. Evidence: `docs/R2-I0-EVIDENCE.md`.

I1 — Failure semantics: **PASS**. Evidence: `docs/R2-I1-EVIDENCE.md`.

Next implementation gate: **I2 — Provider adapters**. Real Claude/Codex integration is now authorized only through the adapter contracts and restricted policies defined by R2.

## Non-claim

This project does not claim to be the first multi-agent communication system. It documents a practical reproducible pattern for connecting existing authenticated assistant sessions through local tooling.
