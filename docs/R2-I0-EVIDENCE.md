# R2 I0 â€” Core Deterministic Engine Evidence

Status: **CLOSED / PASS**
Date: 2026-12-04
Provider calls from the I0 runtime: **ZERO**

## Canonical evidence

The final accepted I0 implementation is documented by:

- I0_FINAL_ACCEPTANCE.md
- I0_IMPLEMENTATION_REPORT.md
- I0_REVIEW_REPORT.md

This file is the public summary. The acceptance file is authoritative if any historical I0 note conflicts with it.

## What I0 proves

The final I0 core provides:

- canonical JSON scenario compilation for the accepted I0 subset;
- deterministic state replay;
- append-only JSONL journal;
- SHA-256 event hash chaining;
- typed journal-integrity failures;
- derived state snapshots;
- single-writer run locking;
- bounded sibling guard acquisition;
- artifact ownership, hashes and revision basics;
- deterministic fake adapter with no provider/network calls;
- commit-boundary idempotency;
- absorbing terminal states;
- illegal-event and illegal-transition rejection;
- bounded BLOCKED review cycles;
- fail-closed adapter capability validation;
- deeply frozen compiled scenario objects;
- portable path validation and normalization.

## Final verification

Command:

~~~text
npm run check:r2:i0
~~~

Result:

~~~text
Syntax checked 19 R2 I0 modules.
tests 27
pass 27
fail 0
~~~

The final suite includes deterministic, integrity and contention cases rather than only a happy-path runtime check.

## Reviewer history matters

I0 was not accepted on author tests alone.

The implementation went through repeated independent Claude Reviewer blocks.

Examples of issues found during review included:

- idempotency scope;
- fail-open reducer behavior;
- incomplete journal integrity checks;
- lock lifecycle races;
- capability validation;
- unbounded cycles;
- shallow immutability;
- cross-platform path behavior;
- Windows EPERM / EBUSY / EACCES contention behavior.

The final acceptance was issued only after the same independent Reviewer stress-tested the last lock implementation and returned:

~~~text
FINAL_I0_REVIEW_PASS
~~~

See I0_FINAL_ACCEPTANCE.md for the complete candidate-by-candidate history.

## Locking evidence

The final accepted locking model includes:

- single authoritative writer per run;
- sibling guard mutex;
- ownership tokens;
- bounded acquisition;
- fail-closed unknown or unverifiable owners;
- proven-dead stale takeover only;
- bounded retry for transient Windows filesystem errors;
- typed persistent filesystem failures.

Final Reviewer stress evidence recorded in the acceptance report included:

- 14 stress rounds with 9â€“12 contenders;
- 12 stress rounds with 10â€“13 contenders;
- 1149 acquisitions in the second batch;
- zero overlapping owners;
- zero release failures;
- zero INVALID_LOCK cascades;
- no canonical lock / guard / critical leftovers after normal completion.

## Isolation proof

The I0 implementation intentionally does not contain real Claude, Codex, Desktop Commander or network provider integration.

Claude and Codex were used as development and review agents outside the runtime itself.

Real provider adapters remain a later milestone.

## Explicit I1+ debt

The following are intentionally not claimed as completed by I0:

- orphan/torn guard recovery;
- retired-directory cleanup recovery;
- RECOVERING transition semantics;
- infrastructure retry policy;
- timeout/cancel reconciliation;
- full-workspace undeclared-file mutation auditing;
- per-step write enforcement beyond current artifact ownership;
- coordinator ownership coupling around journal append;
- real provider session adapters;
- real Claude/Codex runtime integration;
- command-gate execution;
- formal external JSON Schema.

## Verdict

**I0_CORE_DETERMINISTIC_ENGINE_PASS**

Next authorized milestone:

**I1 â€” Failure semantics**
