# R2 Protocol v0.2 — Design

Status: DESIGN
Supersedes: protocol control semantics in v0.1 for R2 runs

## Separation of concerns

R2 distinguishes:

1. runtime events;
2. agent messages;
3. structured turn results;
4. artifacts.

They are not interchangeable.

## Runtime event envelope

Every authoritative event contains:

```json
{
  "protocol_version": "0.2",
  "run_id": "run-...",
  "event_id": "uuid",
  "seq": 42,
  "timestamp": "RFC3339",
  "type": "TURN_COMMITTED",
  "actor": "runtime",
  "correlation_id": "turn-...",
  "causation_id": "event-...",
  "idempotency_key": "...",
  "payload": {}
}
```

Rules:

- `seq` is contiguous within one run;
- `event_id` is globally unique;
- events are immutable after append;
- `causation_id` links an event to the event that caused it;
- `correlation_id` groups events belonging to one turn/gate;
- payloads containing secrets are rejected or redacted before append.

## Core event types

Run lifecycle:

```text
RUN_CREATED
PREFLIGHT_STARTED
PREFLIGHT_PASSED
PREFLIGHT_ERROR
RUN_STARTED
RUN_PAUSED
RUN_RESUMED
RUN_COMPLETED
RUN_FAILED
RUN_ABORTED
```

State:

```text
STATE_TRANSITION_REQUESTED
STATE_TRANSITION_COMMITTED
```

Sessions:

```text
SESSION_CREATED
SESSION_RESUMED
SESSION_CLOSED
SESSION_ERROR
```

Turns:

```text
TURN_PLANNED
TURN_STARTED
TURN_RESULT_RECEIVED
TURN_PROTOCOL_ERROR
TURN_COMMITTED
TURN_ERROR
```

Artifacts:

```text
ARTIFACT_BASELINE_RECORDED
ARTIFACT_CREATED
ARTIFACT_MODIFIED
ARTIFACT_SUPERSEDED
ARTIFACT_POLICY_ERROR
```

Gates:

```text
GATE_STARTED
GATE_PASSED
GATE_BLOCKED
GATE_ERROR
```

External host:

```text
EXTERNAL_TURN_REQUESTED
EXTERNAL_TURN_PROVIDED
```

Recovery:

```text
RECOVERY_STARTED
RECOVERY_RECONCILED
RECOVERY_BLOCKED
```

## Agent message envelope

Agent-to-agent semantic content is stored separately from runtime control.

```json
{
  "message_id": "uuid",
  "run_id": "run-...",
  "turn_id": "turn-...",
  "from_role": "reviewer",
  "to_role": "architect",
  "type": "DECISION",
  "in_reply_to": "uuid-or-null",
  "body": "..."
}
```

Allowed semantic message types:

```text
QUESTION
ANSWER
HANDOFF
REVIEW
DECISION
ACK
ERROR
END_CONVERSATION
```

The runtime may store these for evidence, but semantic message type never authorizes a state transition by itself.

## Turn ownership

v0.1 recorded `next_speaker` as metadata.

R2 removes it as an authority field.

The only authoritative owner is:

```text
compiledScenario.currentStep.role
```

If an adapter attempts to submit a result for a role that does not own the active turn, the runtime rejects it.

## Structured turn result

Every agent turn must return a control-plane result conforming to the step's schema.

Base shape:

```json
{
  "status": "COMPLETED",
  "summary": "short factual summary",
  "artifacts": [
    "CODEX_HANDOFF.md"
  ]
}
```

Reviewer result:

```json
{
  "status": "COMPLETED",
  "verdict": "PASS",
  "blocking_findings": [],
  "non_blocking_findings": []
}
```

Blocked reviewer:

```json
{
  "status": "COMPLETED",
  "verdict": "BLOCKED",
  "blocking_findings": [
    {
      "id": "RESPONSIVE-001",
      "description": "...",
      "evidence": "..."
    }
  ]
}
```

Architect decision:

```json
{
  "status": "COMPLETED",
  "decision": "AUTHORIZE_FIX",
  "authorized_findings": [
    "RESPONSIVE-001"
  ]
}
```

The runtime validates this result before committing the turn.

Free text may accompany the structured result for humans, but it cannot replace it.

## Protocol repair

If a provider returns invalid structured control data:

1. no state transition is committed;
2. artifact changes are audited;
3. if no artifact violation exists, one protocol-repair request MAY be sent in the same provider session;
4. if repair fails, the turn becomes ERROR.

Protocol repair does not allow the agent to redo semantic work silently.

## Artifact references

Structured results reference declared artifact IDs or paths.

The runtime independently verifies that the artifact exists and that the current role is allowed to produce it.

Agent claims are never sufficient evidence of file creation.

## Gate protocol

A gate consumes explicit inputs and returns exactly one:

```text
PASS
BLOCKED
ERROR
```

PASS can advance only along a declared PASS transition.

BLOCKED can advance only along a declared remediation transition.

ERROR enters recovery or terminal failure according to scenario policy.

## Termination

R2 separates conversation termination from run completion.

`END_CONVERSATION` may close one provider dialogue.

A run is COMPLETED only when the scenario reaches an acceptance state and every required acceptance gate passes.

## Session isolation

A scenario may declare:

```json
{
  "isolated_from": ["frontend"]
}
```

for a reviewer.

The runtime verifies provider session IDs are different.

If it cannot prove isolation, preflight or the turn fails closed.

## Public evidence view

Raw journal events may contain local-only metadata.

The exporter produces a public view by:

- removing session IDs;
- normalizing private paths;
- removing auth details;
- preserving sequence, types, role identities, hashes and gate outcomes.

## v0.1 compatibility

Existing `jal.mjs` conversations remain valid historical evidence.

R2 does not reinterpret their generic MESSAGE/RESPONSE records as fully typed v0.2 events.
