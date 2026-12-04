# REPRO-001 evidence

Date: 2026-12-03/04 (America/Lima / UTC boundary)

A fresh Claude Code session was created through Jett Agent Link.

Conversation id:
`repro-001`

Claude session id:
`4ea82810-d46a-482c-a2de-b92c9f071a08`

Turn 1 verification token:
`ALPHA-REPRO-001`

Claude replied with the token and asked:
"Should the Jett Agent Link wrapper keep conversation state on the wrapper side, or should each message carry the full context it needs?"

Turn 2 verification token:
`BETA-REPRO-001`

Claude correctly recalled its previous architecture question and then emitted:
`END_CONVERSATION`

This demonstrates:
- a fresh session can be created by the wrapper;
- the Claude session id is persisted;
- a later wrapper invocation resumes the same Claude conversation;
- Claude retains prior-turn context;
- the transcript is generated automatically without human copy/paste between ChatGPT and Claude.

This does not claim novelty over all prior multi-agent systems.
