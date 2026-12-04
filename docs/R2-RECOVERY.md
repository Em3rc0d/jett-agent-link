# R2 Failure, Retry and Recovery Policy

Status: DESIGN

## Goal

R2 must recover from process crashes and provider failures without duplicating side effects, losing evidence or silently skipping gates.

## Failure classes

### semantic block

The agent completed its job but the result is insufficient.

Example: Reviewer returns BLOCKED.

Action: follow declared remediation path.

No infrastructure retry.

### clean infrastructure failure

The provider failed before any workspace mutation or committed result.

Examples:

- executable not found;
- provider authentication failure;
- process launch failure;
- timeout before writes;
- network failure before provider turn begins.

Action: one automatic retry may be allowed by policy.

### ambiguous failure

The provider process ended abnormally after it may have changed artifacts.

Examples:

- timeout after index.html changed;
- stdout lost after provider wrote files;
- coordinator crash while provider was finishing.

Action: never blindly retry.

Run enters RECOVERING.

### protocol failure

Provider returned but control-plane result is invalid.

Action:

- audit artifacts first;
- if artifact policy is valid, allow at most one structured-result repair request;
- otherwise ERROR.

### policy violation

A role changed a file it was not authorized to change.

Action:

- record exact before/after hashes;
- GATE_ERROR;
- no automatic retry;
- require recovery decision or terminal fail.

## Turn commit point

A turn is committed only after:

1. provider process has completed;
2. structured result is valid;
3. artifact diff audit passes;
4. required output artifacts exist;
5. their hashes are journaled;
6. TURN_COMMITTED event is durably appended.

Anything before step 6 is uncommitted.

## Retry safety

Automatic retry is allowed only when all are true:

- no TURN_COMMITTED exists for the idempotency key;
- workspace hash set equals the pre-turn baseline;
- provider session state is known to be safe to retry or the adapter starts a fresh attempt;
- retry count is below scenario limit.

If workspace differs from baseline, recovery is required.

## Crash recovery

On `jett resume <run>`:

1. acquire run lock;
2. replay journal;
3. reconstruct expected state;
4. verify state snapshot hash if present;
5. verify current artifact hashes against manifest;
6. inspect last incomplete turn;
7. classify as safe retry, reconciled completion or ambiguous;
8. append RECOVERY_* event;
9. continue only after invariants pass.

## Reconciliation cases

### case A: TURN_STARTED, no artifact changes

Safe to retry using the same logical turn and a new attempt number.

### case B: TURN_STARTED, expected output artifacts exist and only authorized files changed

Runtime does not assume success.

It may:

- query/resume the same provider session if the adapter supports it;
- request a control-plane result repair;
- or require operator/host reconciliation.

Only after a valid result is obtained can the turn commit.

### case C: unauthorized files changed

Recovery is BLOCKED.

Runtime records the policy violation and refuses forward progress.

### case D: TURN_COMMITTED exists, state transition missing

Replay is deterministic.

The coordinator evaluates the already committed result and writes the missing transition.

It must not invoke the provider again.

## Review-cycle recovery

Reviewer BLOCKED is not a failure.

Cycle counter increments only when a BLOCKED review commits.

If `max_review_cycles` is exceeded, the run becomes FAILED with reason `REVIEW_LIMIT_EXCEEDED`.

## Timeout policy

Timeout is defined per step.

When timeout occurs:

1. request adapter cancellation;
2. wait a short bounded cancellation grace period;
3. snapshot artifact changes;
4. classify clean vs ambiguous;
5. journal the outcome.

Timeout never means automatic safe retry.

## External-host recovery

When waiting for an external host:

- run status is WAITING_EXTERNAL;
- no provider process remains active;
- host request has an immutable request ID;
- duplicate submissions for the same request ID are rejected after the first commit;
- a host may inspect and resume later.

## Lock recovery

Run lock metadata records:

- process ID;
- host identifier;
- acquisition timestamp;
- runtime version.

A lock is considered stale only after the runtime proves the owning local process no longer exists.

No time-only stale-lock takeover.

## State snapshot corruption

`state.json` is disposable.

If unreadable or inconsistent:

- ignore it;
- replay `journal.jsonl`;
- regenerate snapshot;
- record a recovery event.

Journal corruption is not automatically repaired.

## Journal integrity

Each event contains sequence and may additionally contain a hash chain:

```text
event_hash = SHA256(previous_event_hash + canonical_event_json)
```

R2 implementation SHOULD include this hash chain because evidence integrity is a core project property.

If implemented, a mismatch fails closed.

## Provider session loss

If a step requires `session: resume` and the provider session no longer exists:

- do not silently start a fresh session;
- emit SESSION_ERROR;
- enter RECOVERING.

Scenario policy may permit a deliberate `fresh_reconstruction` path in future versions, but v0.2 does not.

## Abort

`jett abort <run>`:

- cancels an active provider if possible;
- records RUN_ABORTED;
- does not delete evidence;
- prevents ordinary resume unless an explicit future reopen capability is designed.

## Evidence preservation

Recovery never rewrites prior events.

Corrections are new events and new artifact revisions.

Superseded artifacts remain identifiable by hash and revision metadata.
