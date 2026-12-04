# REPRO-002 — Full Regression

Status: PASS

## Scope

Regression after adding causal metadata:
- message_id
- seq
- in_reply_to
- next_speaker
- lastMessageId
- closed state

## Result

Conversation id: `repro-002`

A fresh Claude Code session was created and then resumed from separate wrapper invocations.

Verification sequence:
1. ChatGPT Architect sent turn 1.
2. Claude Reviewer replied `GAMMA-002` and asked whether `next_speaker` should be authoritative.
3. ChatGPT Architect sent turn 2 in a separate process.
4. Claude Reviewer replied `DELTA-002`, correctly recalled its previous question, and emitted `END_CONVERSATION`.
5. ChatGPT Architect sent an explicit ACK.
6. Claude Reviewer replied only `CLOSED`.
7. The wrapper marked the conversation `closed: true`.
8. A later send attempt was rejected with `Conversation is closed.`.

## Metadata invariants verified

- seq is contiguous from 1 through 6.
- every response has a unique message_id.
- every message after seq 1 has in_reply_to pointing to the immediately prior message.
- next_speaker alternates correctly between chatgpt-architect and claude-reviewer.
- the same Claude session id was used for all three agent turns.
- lastMessageId matches seq 6.
- closed becomes true only after the explicit close operation.
- sending after close fails closed unless --force is explicitly used.

## Verdict

REPRO-002 = PASS

This regression demonstrates reproducible multi-turn ChatGPT <-> Claude Code communication with durable local state, causal message metadata, context retention, explicit termination, and fail-closed post-termination behavior.
