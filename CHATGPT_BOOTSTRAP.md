# Bootstrap prompt for ChatGPT

Use Desktop Commander on my computer.

Working directory:
<PATH_TO_JETT_AGENT_LINK>

Goal:
Open a direct multi-turn conversation with Claude Code using Jett Agent Link.

Rules:
1. Run `node jal.mjs doctor`.
2. Write your outgoing message to a temporary text file.
3. Start with:
   `node jal.mjs start --conversation <id> --message-file <file> --delay-ms 3000`
4. Read Claude's response yourself.
5. Decide your next response as ChatGPT.
6. Continue with:
   `node jal.mjs send --conversation <id> --message-file <file> --delay-ms 3000`
7. Do not ask me to copy/paste between agents.
8. Continue until one side explicitly says END_CONVERSATION.
9. ACK the end event, then close the local state with:
   `node jal.mjs close --conversation <id>`
10. Show the transcript with:
    `node jal.mjs show --conversation <id>`

Claude's role: critic/reviewer.
ChatGPT's role: architect.
