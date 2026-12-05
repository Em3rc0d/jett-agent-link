# I0 Architect Decision

Status: FIX AUTHORIZED
Date: 2026-12-04

Claude Reviewer's verdict I0_REVIEW_BLOCKED is accepted.

Codex Developer is authorized to fix ONLY the I0 blockers B1–B8 in I0_REVIEW_REPORT.md.

## Required fixes

1. Correct idempotency semantics so lifecycle events may share a logical action key while duplicate commit-boundary actions fail closed. Use one shared definition consumed by journal and reducer and add lifecycle/duplicate-commit tests.
2. Make the reducer fail closed on unknown/illegal events and terminal-state mutations. Add explicit legal-event/status rules and negative tests.
3. Harden journal integrity: JSON-pure inputs, run-id consistency, malformed-event typing, event shape/type checks, uniqueness on read, tamper/truncation/reorder/wrong-run tests. State the held-lock precondition for append if coordination is not implemented in I0.
4. Fix stale lock takeover so concurrent contenders cannot remove a newly acquired lock. Validate lock metadata/pid and treat only proven nonexistence as stale. Add cross-process race and malformed/foreign/release tests.
5. Fail closed when required adapter capability evidence is missing or insufficient. Add tests.
6. Enforce max_review_cycles in deterministic replay/state, not merely presence of the declaration. Recovery/infrastructure retry counters remain I1.
7. Deep-freeze compiled scenarios, reject non-JSON inputs, and make artifact path validation deterministic across supported hosts. Add mutation/non-JSON/path tests.
8. Correct I0_IMPLEMENTATION_REPORT.md so every claimed invariant is actually tested. Strengthen replay proof to replay from journal bytes/disk and compare derived state. Add missing compiler/journal negative tests identified by Reviewer.

## Explicitly deferred to I1

Do NOT expand this fix pass into:
- full-workspace undeclared-file mutation auditing;
- per-step writes enforcement beyond current declared artifact ownership;
- recovery classification / RECOVERING exit;
- max_infrastructure_retries;
- timeout/retry behavior;
- provider integrations;
- journal/coordinator orchestration beyond documenting the held-lock precondition.

## Acceptance

After fixes:
- npm run check:r2:i0 must PASS;
- historical v0.1 syntax/help must remain intact;
- git diff --check must PASS;
- Claude Reviewer must re-review in the SAME reviewer session and return I0_REVIEW_PASS.

I0 remains BLOCKED until that re-review passes.

I0_FIX_AUTHORIZED
## Second review decision — B4-R / B6-R

Status: FIX AUTHORIZED

The same Claude Reviewer returned FINAL_I0_REVIEW_BLOCKED after the first B1-B8 fix pass. ChatGPT Architect accepts that verdict.

Only these remaining I0 fixes are authorized:

### B4-R — lock lifecycle

Replace or harden the takeover protocol so a late contender cannot create foreign state inside a live owner's lock and cannot brick release.

Preferred direction: serialize the short acquire/release mutation window with a sibling acquisition guard/mutex outside the live lock directory. Every compliant acquire/release must obtain that guard first. The guard may fail closed if orphaned; automatic recovery of a torn guard remains I1/deferred. While the guard is held:
- inspect/validate the current owner;
- reject live/foreign/unverifiable owners;
- replace a proven-dead stale owner;
- create or release the live lock;
- then release the guard.

Requirements:
- no late contender may write into a live owner's lock directory;
- release errors must surface as typed LockError, not raw filesystem errors;
- add repeated multi-process churn/late-contender tests (not one synchronized round only);
- assert no overlapping owners, no INVALID_LOCK cascade after a valid takeover, no unusable leftover live-lock directory after normal operations;
- an orphaned sibling guard may fail closed and be documented as a torn-lock I1 recovery case.

### B6-R — cycle bounding

For v0.2/I0, reject any compiled scenario cycle whose DFS/back-edge outcome is not BLOCKED. A BLOCKED remediation cycle must require a positive max_review_cycles.

Requirements:
- ERROR and REJECTED back-edge cycles fail compile;
- acyclic ERROR/REJECTED transitions remain legal if otherwise valid;
- reducer reads scenario.limits?.max_review_cycles safely;
- a scenario with no limits object must never throw raw TypeError during replay;
- add tests for ERROR cycle, REJECTED cycle, valid BLOCKED bounded cycle, and no-limits replay.

### Report

Update I0_IMPLEMENTATION_REPORT.md so the final claims exactly match the proven lock and cycle semantics.

All prior I1/I2 deferrals remain unchanged. No provider integration, recovery engine, full-workspace audit, retry/timeout work, or CLI expansion is authorized.

I0 remains BLOCKED until the same Reviewer returns FINAL_I0_REVIEW_PASS.

I0_SECOND_FIX_AUTHORIZED
## Third review decision — B4-R Windows transient guard errors

Status: FIX AUTHORIZED

The same Claude Reviewer returned FINAL_I0_REVIEW_BLOCKED after the second fix pass. ChatGPT Architect accepts that verdict.

B6-R is CLOSED. B1-B3, B5, B7 and B8 remain CLOSED. Only B4-R remains open.

### Authorized B4-R final fix

On Windows, sibling-guard creation may transiently fail with EPERM, EBUSY or EACCES while another process's deletion of the guard is still pending.

Modify guard acquisition so:
- EEXIST, EPERM, EBUSY and EACCES are retried within the existing bounded guard wait;
- if the deadline expires:
  - EEXIST may remain LOCK_GUARD_HELD;
  - persistent EPERM/EBUSY/EACCES must surface as a typed LockError preserving the filesystem code, not as a raw error;
- no unbounded wait is allowed;
- orphan guards continue to fail closed;
- no change may weaken the single-writer invariant.

### Required evidence

Strengthen the author churn test to at least 10 rounds, with 9-11 contender processes or equivalently stronger contention, delayed contenders and repeated acquire/release attempts.

Every normal stress round must prove:
- zero overlapping owners;
- zero INVALID_LOCK cascades;
- zero raw errors;
- zero release failures;
- no canonical lock, guard or critical marker leftovers.

Retain the existing malformed/foreign/live/dead/token/orphan/cleanup tests.

Update I0_IMPLEMENTATION_REPORT.md so it records the Windows transient retry behavior and the stronger stress evidence.

No B6 changes, no I1/I2 work, no provider integration, no design-document changes.

I0 remains BLOCKED until the same Reviewer returns FINAL_I0_REVIEW_PASS.

I0_THIRD_FIX_AUTHORIZED
## Independent gate decision — B4-R guard wait under Windows contention

Status: FIX AUTHORIZED

After Codex reported I0_THIRD_FIX_READY with 27/27 PASS, ChatGPT Architect independently reran npm run check:r2:i0.

The independent run FAILED the strengthened churn test with one typed acquisition failure:
- LOCK_GUARD_ERROR
- fs_code: EPERM
- no overlap
- no INVALID_LOCK cascade
- no release failure

The failure proves the 50 ms default guard wait is insufficient under normal Windows contention even though transient codes are now retried.

Only this B4-R adjustment is authorized:

- increase the normal acquire guard wait to a conservative bounded value sufficient for Windows delete-pending behavior; align it with the already-bounded release behavior unless evidence supports another safe value;
- preserve the explicit short timeout override used by orphan/persistent-error unit probes;
- keep EPERM/EBUSY/EACCES retryable only inside that bound;
- persistent non-EEXIST errors at the deadline must remain typed and preserve fs_code;
- do NOT weaken the strengthened churn assertions or reduce its 10-round / 10-contender stress;
- run the strengthened suite repeatedly enough to demonstrate it is not a one-run green;
- update the report only if the final evidence changes.

No other logic or scope is authorized.

I0 remains BLOCKED until:
1. repeated author stress is green;
2. ChatGPT Architect independent rerun is green;
3. the same Claude Reviewer returns FINAL_I0_REVIEW_PASS.

I0_INDEPENDENT_GATE_FIX_AUTHORIZED
