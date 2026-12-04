# R2 I1 — Failure Semantics Evidence

Status: CLOSED / PASS
Date: 2026-12-04
Real provider calls: ZERO

## Scope implemented

I1 extends the deterministic I0 core with explicit failure semantics:

- committed idempotency-key enforcement;
- side-effect-aware infrastructure failure classification;
- bounded safe automatic retry for fresh-session failures;
- no blind retry for resume-session failures;
- per-turn timeout handling;
- adapter cancellation request plus bounded cancellation grace;
- timeout classification after filesystem audit;
- clean timeout -> RECOVERING, never automatic retry;
- authorized side effects before failure -> AMBIGUOUS / RECOVERING;
- unauthorized side effects -> policy failure / fail closed;
- TURN_STARTED workspace baselines for post-crash analysis;
- crash recovery analyzer;
- recovery BLOCKED on unauthorized mutation;
- deterministic reconciliation when TURN_COMMITTED exists but the state transition was not written;
- recovery run-status semantics in the state reducer.

No Claude, Codex, API, network, Desktop Commander or real provider adapter is used by these tests.

## Fault-injection suite

Command:

```text
npm run test:r2:i1
```

Result:

```text
tests 9
pass 9
fail 0
```

Faults proven:

1. duplicate committed idempotency key is rejected;
2. clean, explicitly safe fresh-session infrastructure failure retries once;
3. only the retry commits and receives a distinct idempotency key;
4. resume-session infrastructure failure is not blindly retried;
5. timeout with no side effects enters RECOVERING and is not retried;
6. timeout after an authorized file mutation is classified AMBIGUOUS and never commits;
7. provider crash after authorized mutation is AMBIGUOUS and never auto-retries;
8. crash with TURN_STARTED and unchanged workspace is classified as a safe-retry candidate;
9. crash recovery with unauthorized mutation becomes BLOCKED;
10. crash after TURN_COMMITTED but before STATE_TRANSITION_COMMITTED is reconciled deterministically without invoking a provider.

## Timeout rule

A timeout is never treated as an automatic retry signal.

The runtime:

1. requests adapter cancellation;
2. waits a bounded cancellation grace period;
3. snapshots the workspace;
4. classifies the result;
5. enters RECOVERING for both clean and ambiguous timeout cases.

This matches the R2 recovery design.

## Retry rule

Automatic infrastructure retry requires all of:

- no committed result for the failed attempt;
- workspace unchanged from TURN_STARTED baseline;
- adapter error explicitly marks the attempt safe to retry;
- step is not a provider-session resume;
- retry count is below scenario limit.

Retries increment attempt number and therefore produce a new idempotency key.

## Crash recovery proof

TURN_STARTED now records the workspace hash baseline.

On recovery the runtime compares the current workspace against that baseline and the step's declared write set.

Outcomes:

```text
no changes
  -> CLEAN_INFRASTRUCTURE / safe-retry candidate

authorized changes only
  -> AMBIGUOUS / RECOVERING

unauthorized changes
  -> POLICY_VIOLATION / BLOCKED

TURN_COMMITTED but transition missing
  -> deterministic transition replay / RECOVERY_RECONCILED
```

The committed-transition case requires no provider call.

## Idempotency proof

The journal tracks committed idempotency keys.

A second TURN_COMMITTED using a previously committed key is rejected before append.

Journal replay also validates that historical committed keys are unique.

## Regression gate

After the I1 suite, I0 was run again:

```text
npm run test:r2:i0

tests 6
pass 6
fail 0
```

Therefore I1 preserves:

- deterministic replay;
- journal authority;
- hash-chain integrity;
- single-writer locking;
- scenario compiler invariants;
- fail-closed artifact ownership.

## Explicitly deferred

Still outside I1:

- real Codex adapter;
- real Claude Code adapter;
- external-host adapter;
- adapter capability probing against real installations;
- command_gate execution;
- full FOUR-AGENT-001 scenario runtime;
- public CLI run/status/resume commands.

Those begin in I2+.

## Verdict

I1 — Failure semantics = PASS.

Next authorized milestone: I2 — Provider adapters.
