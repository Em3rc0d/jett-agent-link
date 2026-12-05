# R2 I0 Final Acceptance

Status: PASS
Date: 2026-12-04
Accepted by: ChatGPT Architect
Milestone: I0 — Core deterministic engine

## Verdict

R2 I0 is CLOSED / PASS.

Implementation may proceed to the next authorized milestone, I1 — Failure semantics.

No real provider adapter work is authorized by this acceptance; provider integration remains I2.

## What I0 now proves

The I0 implementation provides a dependency-free deterministic core with:

- canonical JSON scenario compilation for the I0 subset;
- deterministic state replay;
- append-only JSONL journal with SHA-256 hash chaining and typed integrity failures;
- derived state snapshot writing;
- single-writer run locking;
- artifact ownership/hash/revision basics;
- deterministic fake adapter with no network/provider calls;
- explicit commit-boundary idempotency;
- terminal-state and illegal-event rejection;
- bounded BLOCKED review cycles;
- fail-closed capability evidence;
- deep-frozen compiled scenarios;
- cross-platform path normalization constraints;
- built-in Node test/check runners.

## Gate history

I0 was not accepted on author tests alone.

### Candidate 1

Codex Developer produced the initial I0 implementation.

Author evidence:
- 10/10 tests PASS.

Independent Claude Reviewer verdict:
- BLOCKED.

Reviewer found B1-B8, including idempotency scope, fail-open reducer behavior, incomplete journal integrity, stale-lock race, capability validation, cycle bounding, shallow immutability/path issues and report/test overclaims.

### Candidate 2 — B1-B8 fix pass

Same Codex Developer session implemented the authorized B1-B8 fixes.

Author / Architect evidence:
- 22/22 tests PASS.

Same Claude Reviewer verdict:
- BLOCKED.

Resolved:
- B1, B2, B3, B5, B7, B8.

Still open:
- B4-R: live-lock lifecycle race caused by in-directory takeover state.
- B6-R: ERROR/REJECTED cycles were not actually bounded.

### Candidate 3 — sibling guard + cycle fix

Same Codex Developer session implemented:
- sibling guard mutex outside the live lock directory;
- typed release errors and canonical lock retirement;
- compile-time rejection of non-BLOCKED back-edge cycles;
- safe optional review-limit access.

Author / Architect evidence:
- 26/26 tests PASS.

Same Claude Reviewer stress verdict:
- BLOCKED.

B6-R was closed.

B4-R still failed under stronger Windows contention:
- release failures from LOCK_GUARD_ERROR;
- transient EPERM/EBUSY/EACCES during guard deletion/creation windows.

### Candidate 4 — transient Windows retry

Same Codex Developer session added bounded retry for:
- EEXIST;
- EPERM;
- EBUSY;
- EACCES.

Author evidence:
- 27/27 tests PASS.

ChatGPT Architect independently reran the full suite and reproduced one LOCK_GUARD_ERROR:EPERM during the 10-round / 10-contender churn.

Verdict remained BLOCKED.

### Candidate 5 — independent-gate timeout fix

Only the authorized B4-R adjustment was made:
- normal guard timeout increased from 50 ms to 5000 ms;
- explicit short timeout overrides retained for deterministic negative probes;
- retry semantics and fail-closed persistent errors preserved.

Codex Developer evidence:
- targeted lock suite passed 3 consecutive complete runs;
- full I0 suite 27/27 PASS;
- node --check jal.mjs PASS;
- git diff --check PASS.

ChatGPT Architect independent evidence:
- full I0 suite 27/27 PASS;
- syntax PASS;
- diff check PASS.

Same Claude Reviewer final adversarial evidence:
- npm run check:r2:i0: 27/27 PASS;
- Batch 1: 14 stress rounds, 9-12 contenders, 0 bad rounds;
- Batch 2: 12 stress rounds, 10-13 contenders, 1149 acquisitions, 0 bad rounds;
- zero overlapping owners;
- zero release failures;
- zero INVALID_LOCK cascades;
- zero guard-creation errors during normal contention;
- zero canonical lock / guard / critical leftovers;
- only LOCK_HELD appeared as the expected contention outcome.

Reviewer also re-probed:
- malformed owner;
- foreign host;
- live writer;
- proven-dead stale writer;
- release token mismatch;
- orphan guard bounded fail-closed;
- persistent EPERM/EBUSY/EACCES typed errors with fs_code;
- cleanup obstruction typed failure with reusable canonical lock path;
- B6-R compiler/replay invariants.

Final Reviewer verdict:
FINAL_I0_REVIEW_PASS

## Invariants accepted for I0

- single-writer exclusion under the tested Windows contention model;
- bounded sibling guard acquisition;
- no live-lock mutation by late contenders;
- deterministic journal replay;
- journal sequence/hash/run/event integrity checks;
- commit-boundary idempotency enforcement;
- absorbing terminal states;
- declared-artifact ownership enforcement;
- deterministic fake adapter;
- only bounded BLOCKED graph cycles;
- reviewer/frontend/provider concerns remain outside I0.

## Explicit I1+ debt

These remain open by design and are not hidden by this PASS:

- orphan/torn guard recovery;
- retired-directory cleanup recovery;
- recovery classification and RECOVERING transitions;
- infrastructure retry semantics;
- timeout/cancel reconciliation;
- full-workspace undeclared-file mutation auditing;
- per-step write enforcement beyond current declared artifact ownership;
- coordinator ownership coupling around journal append;
- provider session adapters;
- real Claude/Codex runtime integration;
- command-gate execution;
- external JSON Schema;
- Node 20 was not independently executed during final Reviewer re-review.

## Scope integrity

R2 design documents were not changed by the I0 implementation/fix loops.

No real Claude, Codex, API, Desktop Commander or network provider integration was added to src/r2/.

Claude and Codex were used only as development/review agents outside the runtime being implemented.

## Final gate

I0_CORE_DETERMINISTIC_ENGINE_PASS

Next authorized milestone:
I1 — Failure semantics.
