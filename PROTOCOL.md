# Jett Agent Link Protocol v0.1

## Roles
- chatgpt-architect: architecture, decisions, acceptance.
- claude-reviewer: critique, review, gates.

## Conversation fields
Each transcript entry records:
- message_id: immutable identity.
- seq: monotonic order inside the conversation.
- conversation_id: conversation identity.
- from / to: routing.
- type: semantic message type.
- timestamp: sender-side log time.
- body: message payload.

The target protocol also includes:
- in_reply_to: causal reference.
- next_speaker: owner of the next turn.

## Initial message types
QUESTION, ANSWER, ACK, DECISION, ERROR, END_CONVERSATION.

## Termination
END_CONVERSATION is explicit, never inferred.
The peer should ACK the end event before the session is considered closed.

## Transport
v0.1 uses Claude Code session persistence:
1. First turn: claude -p ...
2. Capture session_id.
3. Later turns: claude --resume <session_id> -p ...
4. Jett Agent Link stores a local append-only JSONL transcript.

Desktop Commander is the bridge used by ChatGPT to invoke the local wrapper.


## R2 note

Protocol v0.1 remains the historical protocol for the original bridge and REPRO evidence.

R2 does not mutate or reinterpret those records. The runtime redesign is specified separately in:

- `docs/R2-PROTOCOL.md`
- `docs/R2-ARCHITECTURE.md`

In R2, `next_speaker` is no longer authoritative. Turn ownership is derived from the compiled runtime state machine.
