# R2 I0 Implementation Report

## Scope delivered

R2 I0 is a dependency-free ESM core under `src/r2/`. The B1-B8 fixes and both authorized B4-R follow-up passes are included; B6-R remains unchanged from the second pass. Historical v0.1 files and all R2 design documents remain unchanged. No real provider, network, Desktop Commander, Claude, Codex, or API integration was added or invoked.

## Core implementation

- Canonical JSON scenario compiler with portable artifact paths, required adapter-capability evidence, graph/reference/ownership validation, reachability checks, deterministic hashing, and a deeply frozen compiled result. DFS back-edges may close a cycle only on `BLOCKED`, and require a positive `max_review_cycles`.
- Deterministic event reducer with explicit protocol event/status rules, absorbing terminal states, compiled-edge enforcement, commit-boundary idempotency, and replay-enforced `max_review_cycles`.
- Append-only JSONL journal with JSON-pure input validation, strict event envelopes, one-run enforcement, unique event IDs, contiguous sequences, SHA-256 chaining, and typed integrity errors.
- Process-backed lock-directory protocol with acquisition tokens and a bounded sibling guard mutex. The guard serializes every compliant acquire/release mutation outside the live lock directory. Normal acquire and release use a conservative 5000 ms bound; tests may explicitly select a shorter bound. Guard creation retries Windows `EPERM`, `EBUSY`, and `EACCES` transients, plus `EEXIST`, only until that deadline. Persistent transient filesystem failures remain typed and preserve `fs_code`. Only `ESRCH` proves a local PID dead; malformed, foreign-host, live, or unverifiable owners fail closed.
- Derived state snapshot replacement, artifact hash/revision/ownership manifest, and an explicitly offline deterministic fake adapter.
- Cross-platform built-in-only syntax and `node:test` runners in `scripts/r2-i0-check.mjs` and `scripts/r2-i0-test.mjs`.

## B1-B8 review fixes and evidence

1. Lifecycle events can share one logical idempotency key. The shared `COMMIT_BOUNDARY_EVENT_TYPES` definition is consumed by both journal and reducer. A second commit-boundary use fails closed. `TURN_COMMITTED` and its following `STATE_TRANSITION_COMMITTED` are documented as distinct authoritative actions and use distinct keys.
2. The reducer rejects unknown types, events illegal in the current status, a first-event `RUN_FAILED`, and every mutation after `COMPLETED`, `FAILED`, or `ABORTED`.
3. Journal tests cover payload tampering, record reorder, missing trailing newline, blank records, mixed runs, duplicate event IDs, malformed JSON, `null` records, unknown types, non-JSON values, and an appender configured for the wrong run. These failures are typed `JournalIntegrityError` instances.
4. Lock tests cover a live second writer, proven-dead takeover, invalid PID metadata, foreign hosts, release-token mismatch, orphaned guards, and an eight-process synchronized stale-takeover race. Ten additional churn rounds each use ten processes, delayed contenders, and repeated acquire/release attempts. Every round asserts zero overlapping owners, zero `INVALID_LOCK` cascades, zero raw/release errors, and no canonical lock, guard, or critical-section marker left after normal completion. The complete lock suite, including all ten churn rounds, passed three consecutive author runs with the final 5000 ms normal bound. Direct probes use explicit short overrides to simulate successful retry across `EPERM`, `EBUSY`, and `EACCES`, then verify each persistent code produces a bounded typed `LockError` retaining `details.fs_code`. Simulated cleanup failure is typed and does not leave the canonical lock path unusable.
5. Compilation fails when adapter capability evidence is absent or when a declared required capability is unavailable.
6. Compilation rejects `ERROR` and `REJECTED` cyclic back-edges while retaining legal acyclic transitions with those outcomes. A `BLOCKED` cycle requires a positive bound. Replay counts committed `BLOCKED` outcomes and enters `FAILED` with `REVIEW_LIMIT_EXCEEDED` after that bound is exceeded; an acyclic `BLOCKED` transition with no `limits` object replays without a raw exception.
7. Tests prove nested compiled graph/role/array mutation throws, non-JSON inputs fail with `ScenarioValidationError`, Windows/POSIX absolute or ambiguous paths are rejected, separator normalization is deterministic, and duplicate paths are compared case-insensitively.
8. Compiler negative tests cover unknown kinds, targets, roles, artifacts, wrong-owner writes, autonomous external-host roles, command strings, unreachable acceptance, and cycles without a declared bound. Replay proof uses two independent reads from journal bytes on disk and compares both derived states with a written/read state snapshot.

Additional tests cover legal/illegal compiled transitions, artifact ownership violations and valid revision metadata, deterministic fake-adapter output, and final snapshot content with no leftover temporary file.

## Verification

Final verification on 2026-12-04:

```text
npm run check:r2:i0
Syntax checked 19 R2 I0 modules.
tests: 27 passed, 0 failed

node --check jal.mjs
git diff --check
```

No real-provider command was run.

## I0 limits and explicit I1 deferrals

- `JsonlJournal.append` requires the future coordinator to hold the run lock. Coupling journal writes to coordinator ownership remains deferred; concurrent unlocked appenders fail integrity checking but are outside the supported I0 write contract.
- Full-workspace undeclared-file mutation auditing and per-step `writes` enforcement are deferred to I1. I0 audits ownership and revisions for declared artifacts only.
- Recovery classification and `RECOVERING` exit, `$recover`/`max_infrastructure_retries` enforcement, timeouts, and retry behavior remain I1 work.
- An orphaned/torn sibling guard remains an I1 recovery case and fails closed after a bounded wait. `EEXIST` at the deadline reports `LOCK_GUARD_HELD`; persistent Windows transient errors report typed `LOCK_GUARD_ERROR` with the filesystem code. PID reuse fails in the safe direction by treating the PID as live. A filesystem cleanup failure can leave a uniquely named retired sibling for later operator/I1 cleanup, but the canonical lock path remains usable.
- Whole-event tail deletion cannot be detected without an external journal anchor; partial-tail truncation is rejected.
- Snapshot replacement uses atomic rename where supported. The disclosed Windows fallback may briefly remove the disposable cache before rename; authoritative state remains the journal.
- Command-gate execution, provider sessions, real adapters, the R2 CLI/coordinator, and a formal external JSON Schema are outside I0.
