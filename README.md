# Jett Agent Link

Minimal reproducible proof-of-concept for direct multi-turn communication between a ChatGPT session and Claude Code through a user's local computer.

## What it demonstrates

ChatGPT can use Desktop Commander to invoke a locally authenticated Claude Code session, read Claude's response, reason over it, send a follow-up, resume the same Claude session, and maintain an append-only local transcript without human copy/paste between agents.

## Requirements

- Node.js 20+
- Claude Code installed
- Claude Code authenticated
- Desktop Commander available to ChatGPT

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

## Non-claim

This project does not claim to be the first multi-agent communication system. It documents a practical reproducible pattern for connecting existing authenticated assistant sessions through local tooling.
