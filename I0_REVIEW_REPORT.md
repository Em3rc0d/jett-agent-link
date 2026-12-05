# R2 I0 Independent Review Report

Reviewer: Claude (independent of the Codex author)
Branch: `r2-i0-core`
Date: 2026-12-04
Node used: v24.11.1 on Windows 11. The Node 20 floor was not run. It was assessed by reading the code.

## Verdict: BLOCKED

`npm run check:r2:i0` passes: 15 modules checked, 10/10 tests passing. That result does not support the report's claims. I wrote probes against the public API in a temp directory. They reproduced several I0 invariant violations, and some claims in `I0_IMPLEMENTATION_REPORT.md` are not proven by any test. I edited no implementation or design files.

## I0 blockers (priority order)

### B1. Idempotency is applied to every event, not at the commit boundary (journal and state machine)
- `journal.mjs:50` rejects any event whose `idempotency_key` already exists on any earlier event.
- `state-machine.mjs:41-46` does the same for every keyed event during replay.
- The design says the key is `run_id + step_id + attempt + input_hash` and "the runtime never commits the same idempotency key twice" (ARCHITECTURE, Idempotency). PROTOCOL says `correlation_id` groups the several events of one turn: `TURN_PLANNED`, `TURN_STARTED`, `TURN_RESULT_RECEIVED` and `TURN_COMMITTED`. The Turn Manager spec gives each turn one idempotency key.
- Probe results:
  - Journal append of `TURN_PLANNED` and then `TURN_STARTED` with the same key throws `DUPLICATE_IDEMPOTENCY_KEY`.
  - Replay of `TURN_PLANNED` and then `TURN_COMMITTED` with the same key throws `DuplicateCommitError`.
- The consequences are:
  - A journal built the way the protocol describes cannot be written or replayed.
  - The only way to keep the engine working is to give every event a distinct key. That removes the "same logical action" semantics.
  - The author's tests hide this. The replay test gives each `STATE_TRANSITION_COMMITTED` its own key. The duplicate test appends two `TURN_COMMITTED` events.
- Fix: define the set of commit-boundary event types. Candidates are `TURN_COMMITTED`, `STATE_TRANSITION_COMMITTED` and `EXTERNAL_TURN_PROVIDED`. Enforce key uniqueness only among those events, in both the journal and the reducer. Use one shared constant and the same rule in both places. Decide and document whether `TURN_COMMITTED` and its `STATE_TRANSITION_COMMITTED` share a key or derive distinct ones. Recovery case D needs this.
- Tests to add: a full turn lifecycle with one shared key (planned, started, result, committed) that replays, and a second commit with that key that is rejected.

### B2. The reducer accepts unknown and illegal events (fail-open)
- `state-machine.mjs:76` has `default: break`, so any unknown or misspelled `type` is accepted and only advances `last_seq`. Probe: `BOGUS_TYPE` replays successfully.
- `RUN_FAILED`, `RUN_ABORTED` and `RUN_COMPLETED` are valid in any status, with no guard. `RUN_FAILED` as the first event gives status FAILED. `RUN_FAILED` after `RUN_COMPLETED` rewrites a completed run to FAILED.
- No terminal-state guard exists, so events after a terminal status are not rejected.
- `RUN_COMPLETED` does not check `acceptance.required_artifacts` or the required gate results. The spec calls `accept` a "final runtime gate". The current code is acceptable for I0 only if this is documented as deferred. It is not.
- Neither the journal nor the reducer validates event types against the PROTOCOL list.
- Fix: keep an allowlist of event types from PROTOCOL, with a per-type legal-status table. Reject unknown types. Make terminal statuses absorbing. Reject `RUN_FAILED` and `RUN_ABORTED` from `null`/terminal status as appropriate.

### B3. Journal integrity gaps
Probes confirmed each of these.
- **Journal poisoning:** `append('X', {a: undefined})` hashes the in-memory event, where canonicalize renders `a:undefined`. The line is then written without `a`, so the next `read()` throws `HASH_CHAIN_ERROR`. A single bad payload permanently bricks the run journal. Fix: round-trip validation. Compute the hash over `JSON.parse(JSON.stringify(event))` and reject non-JSON values (undefined, functions, Date, NaN) before writing.
- **Run-id consistency:** `readJournal` does not check `run_id`. A journal that mixes `A` and `B` reads successfully. An appender with a different `runId` appends to the same file. Fix: assert that every event has `run_id === this.runId`, on both append and read.
- **Malformed event:** a line of `null` throws a raw `TypeError` instead of `JournalIntegrityError`. Other malformed shapes were not probed.
- **Shape checks missing:** there is no validation of `protocol_version`, `event_id` uniqueness on read, `type`, `timestamp` or `actor`.
- **Blank lines:** these are silently dropped (`filter(Boolean)`). A tampered file with extra newlines still passes, which is lenient for an integrity format.
- **Concurrent appenders:** `append` does a read, then computes `seq`, then appends, with no lock. Two appenders can write the same `seq`. The next read fails closed, but the journal is bricked. Coupling the journal to the run lock belongs to the coordinator. At minimum, document that `JsonlJournal.append` requires a held lock, or take the lock as a constructor argument.
- **Truncation:** a missing trailing newline is detected. Whole-event tail truncation is undetectable by design, since there is no external anchor. This is acceptable but should be disclosed.

### B4. The run lock is not a single-writer guarantee (stale-lock race and fail-open pid check)
- **Stale takeover race.** `run-lock.mjs:29-31` reads the lock, finds a dead pid, calls `rmSync`, and then creates the lock with `wx`. Two contenders can both read the stale lock. The first removes it and creates its own. The second then removes the first's fresh lock and creates its own. Both believe they hold it.
- I reproduced this on Windows. For each of six rounds, six processes raced to take over a stale lock whose pid was dead:

| Round | Processes that saw themselves as holder | Processes that lost ownership |
|---|---|---|
| 0 | 3 | 0 |
| 1 | 2 | 3 |
| 2 | 2 | 1 |
| 3 | 1 | 1 |
| 4 | 2 | 0 |
| 5 | 2 | 0 |

  Rounds 0, 1, 2, 4 and 5 had more than one process succeeding at once. Round 3 shows an overwritten holder in the lost-ownership count. This violates "one authoritative writer per run" and "a second writer MUST fail closed". Fix: take over atomically. For example, rename the stale lock to a unique name and re-verify the renamed content is still the dead owner before deleting it. Alternatively, use a lock directory plus a token and verify the token after acquiring.
- **Fail-open pid check.** `alive()` returns false for any thrown error other than `EPERM`. A lock file with `pid: "abc"` makes `process.kill` throw `ERR_INVALID_ARG_TYPE`. The lock is then treated as stale and taken over. Probe: acquisition succeeded over `{pid:"abc"}`. This contradicts "stale only after the runtime proves the process no longer exists". Only `ESRCH` should prove death. Validate pid as a positive integer, and treat anything else as `INVALID_LOCK`.
- **Torn lock file.** A crash between `wx` create and write leaves an empty lock. Acquisition then fails with `INVALID_LOCK` forever. This is fail-closed, but it is a run-bricking edge. It is acceptable to defer if documented.
- **PID reuse.** A reused pid is treated as live, which is the safe direction. Release verifies pid and hostname but not a per-acquisition token.
- **Tests:** only the live-writer exclusion test exists, and it runs in one process. Takeover, foreign host, invalid lock and release ownership are untested. The report asserts "process-proven stale lock takeover" without any test.

### B5. Scenario capability validation fails open
- `scenario-compiler.mjs:57-58` has `if (available && role.capabilities)`.
- `compileScenario(scenario)` with the default `adapterCapabilities = {}` skips capability checking.
- Probe: a role declaring `capabilities: ['teleport']` compiles with no capability map, and also with a map that lacks the role's adapter. It only fails when the map lists that adapter without the capability.
- The design requires: "required adapter capabilities are available", and "if it cannot prove … fails closed". An unknown or unavailable adapter declaration must be an error.
- If the map is intended to be optional, `compileScenario` must return a result that records `capabilities_verified: false`. Preflight would then have to refuse to run. Failing closed by default is the simpler fix.
- No test covers capabilities at all.

### B6. Cycle bounding is a presence check only
- `hasCycle` plus "a positive integer `max_review_cycles` exists" is the whole check (`scenario-compiler.mjs:125`).
- Nothing in the reducer counts cycles. Probe: a scenario with `max_review_cycles: 1` replayed 50 review-to-build cycles and ended RUNNING with no error.
- The design says "all loops must be bounded", and RECOVERY says a BLOCKED review commit increments the counter and exceeding the limit FAILs the run with `REVIEW_LIMIT_EXCEEDED`.
- At minimum the I0 reducer must track a per-back-edge or per-cycle counter derived from replay. It should fail the run or reject the transition past the limit.
- The report says "unbounded cycles fail closed". In fact only a missing declaration fails closed; the declared number is never enforced.
- `$recover` loops (`current_step = from`) are also unbounded. `max_infrastructure_retries` is not read anywhere. That is I1 work, but it should be stated.
- Enforcing the review limit in the reducer is I0 work. It is pure state-machine logic and does not require provider integration.

### B7. Compiled scenario is only shallowly frozen, and non-JSON input is not rejected
- `Object.freeze` is applied to the top level and to each step object. `roles`, `artifacts`, `limits`, `acceptance`, `steps` (the array), `step.on`, `step.writes` and `step.reads` are mutable.
- Probe: after compile, `c.steps_by_id.build.on.COMPLETED = 'accept'` succeeds and changes replay legality while `scenario_hash` stays the same. The same holds for `c.roles.developer.adapter = 'x'`, and `c.steps.push(...)` grew the array to 4.
- Fix: deep-freeze the compiled object, and add a test that mutation throws in strict mode (ESM).
- Input is not checked against the canonical JSON subset the report claims:
  - `{limits:{x:undefined}}` compiles to a hash, while the same document round-tripped through `JSON.stringify` drops the key. This is a hash-versus-file discrepancy.
  - Functions fail with a raw `DataCloneError`, not `ScenarioValidationError`.
- Fix: validate JSON-purity of the source, or hash `JSON.parse(JSON.stringify(source))` after rejecting non-JSON values.

### B8. Report overclaims relative to tests
These claims in `I0_IMPLEMENTATION_REPORT.md` have no real test behind them:

| Claim | What the tests do |
|---|---|
| "Unknown step kinds/targets, undeclared references … fail closed" | Only an unknown target, a wrong owner and a command string are tested. No test for an unknown step kind, an undeclared role, an undeclared artifact reference, `external-host` in autonomous mode, or an unreachable accept step. |
| "Journal sequence and hash-chain integrity are checked on every read" | No test tampers with, reorders, truncates or corrupts a journal. |
| "Every committed transition must match the active compiled step and its declared outcome edge" | One negative test. The happy path is covered only by the replay test. |
| "Replaying the exact same authoritative journal twice derives byte-identical state" | Both sides call the same pure function on the same in-memory array. The test is nearly tautological. It does not replay from disk twice, check journal-to-state-to-snapshot equality, or compare distinct processes. |
| "A live run lock excludes a second writer" | Single process only. It does not prove cross-process exclusion. |
| "Derived state snapshots are atomically replaced" | The test only checks the final content and the absence of temp files. It does not test atomicity or the Windows fallback path. |
| "A committed idempotency key cannot be appended twice" | The test is correct for what it covers, but it shows the over-broad semantics in B1. |

The report's headline "10 passed" is accurate. The inference from it is not.

## Concerns assessed as non-blocking

### N1. Snapshot atomicity on Windows
- `fs.renameSync` over an existing file on Windows uses `MoveFileEx` with replace semantics, so the normal path is an atomic replace. It can fail with `EPERM`/`EBUSY` if a reader holds the file open.
- The fallback (`snapshot.mjs:15-18`) does `rmSync` then `renameSync` inside `catch`. It runs for any error on win32 as long as the target exists. In that window the snapshot is absent. If the second rename fails, the `finally` also deletes the temp file, so the snapshot is lost.
- That fallback is not atomic, but the report discloses it (limitations). `state.json` is a disposable derived cache and the design says it is regenerated from the journal. So this is not an I0 blocker.
- Recommended cleanups:
  - Retry the rename a few times with a short delay before falling back.
  - Keep the temp file when the fallback fails.
  - `fsync` the directory on POSIX.
  - Reword "atomically replaced" in the report to "atomic where the platform supports it".

### N2. Artifact audit covers declared artifacts only
- Undeclared file creation or modification is not detected: `evil.sh` plus `output.txt` yielded a clean audit that listed only `output`.
- The design says the runtime "audits filesystem changes", verifies "only allowed paths changed", and the DESIGN-GATE row says "Declared owner + pre/post diff audit".
- DESIGN-GATE I0 lists "artifact manifest". I1 explicitly lists "unauthorized artifact mutation gate", and RECOVERY and the architecture put full-workspace audit with the gate engine.
- I judge full-workspace diffing legitimately deferred to I1, and the report discloses it.
- Remaining I0-level gaps are small and are listed under Minor items below.

### N3. Scope discipline
- No provider, network or CLI code was added. The fake adapter is offline (its `network: false` is a declaration, not an enforcement).
- `package.json` changes are only the two npm scripts. v0.1 files are untouched. Git status shows only the expected paths. There is no I1 or I2 scope creep.

### N4. Cross-platform
- Node 20 APIs are used: `structuredClone`, `Array.prototype.at`, `replaceAll`, `node --test`. All are fine on Node ≥ 20. I did not execute the code on Node 20.
- Artifact paths are validated with host-specific `path.isAbsolute`. `C:foo` compiles on Windows. A POSIX-authored scenario can validate differently by host. Duplicate-path detection is case-sensitive, so `a.txt` and `A.txt` are accepted as separate artifacts on case-insensitive filesystems. Probes confirmed both. `output.txt:ads` is also accepted. Fix at the same time as B7 by validating paths host-independently (a regex-based relative-path check, a case-folded duplicate check, no `:`, no `.` segments).

## Minor items (for the same fix pass or deferred)
- `auditArtifacts` checks `artifact.owner === roleId` but does not check that the changed artifact is in the active step's `writes`. This could be added in I1.
- `auditArtifacts` does not detect artifacts that were expected but missing; deletion is recorded with status `rejected`.
- `RECOVERING` has no exit path in I0 (no `RUN_RESUMED` or `RECOVERY_*` handling). That is I1 work.
- The journal `read()` is O(n) per append. That is fine for I0.

## Fix list for Codex Developer

All of these are I0 blockers.

1. **B1.** Restrict idempotency enforcement to commit-boundary event types, with one shared allowlist in `journal.mjs` and `state-machine.mjs`. Add a full-turn lifecycle test with a shared key.
2. **B2.** Add an event-type allowlist and a per-type status table to the reducer. Reject unknown types. Make terminal states absorbing. Add negative tests.
3. **B3.** Validate JSON round-trip before hashing. Check `run_id` on append and read. Convert malformed lines (null, non-object) into `JournalIntegrityError`. Add tamper, truncation, reorder, wrong-run-id and malformed-line tests.
4. **B4.** Make stale takeover atomic. Validate pid as an integer and treat only `ESRCH` as dead. Add tests for takeover, foreign host, invalid lock, and a multi-process race.
5. **B5.** Fail closed when an adapter or capability declaration is unavailable. Add a test.
6. **B6.** Enforce `max_review_cycles` in the reducer from replayed state. Add a test with a limit of 1 and several loops.
7. **B7.** Deep-freeze the compiled scenario. Reject non-JSON input. Make path validation host-independent. Add tests.
8. **B8.** Update `I0_IMPLEMENTATION_REPORT.md` so every claim matches a test. Add the missing compiler negative tests. Replace the tautological replay test with a disk-based one that compares replayed state to the snapshot.

### Legitimately deferred to I1
- Full-workspace undeclared-file audit and the unauthorized-mutation gate (N2).
- Recovery classification, `RECOVERING` exit, `$recover` and `max_infrastructure_retries` enforcement, and timeout and retry handling.
- Torn-lock-file recovery.
- Per-step `writes` enforcement in the audit.
- Coupling the journal append to a held lock in the coordinator, provided the I0 doc states the requirement.

I0_REVIEW_BLOCKED


---

# Re-review after B1-B8 fixes

Reviewer: same Claude Reviewer as the original review above, which is preserved unchanged.
Date: 2026-12-04
Node used: v24.11.1 on Windows 11. Node 20 was not executed.

## Verdict: BLOCKED

Six of the eight original blockers (B1, B2, B3, B5, B7, B8) are resolved. I re-probed each one independently, and the probes confirmed the fixes.

Two items are not resolved:
- **B4 (run lock):** the new lock protocol has a new race. A late takeover contender can orphan a live owner's lock and make its release throw. This is the "new race" you asked me to block on.
- **B6 (bounded loops):** the cycle bound is still not enforced for cycles that contain no `BLOCKED` edge.

Re-run results:

| Command | Result |
|---|---|
| `npm run check:r2:i0` | 18 modules checked, 22/22 tests pass |
| `node --check jal.mjs` | exit 0 |
| `git diff --check` | exit 0 |

No `.git`-tracked file was modified apart from `package.json`. Git status shows only the expected untracked R2 and report files.

## Blockers resolved (independently probed)

- **B1, idempotency.**
  - `TURN_PLANNED`, `TURN_STARTED`, `TURN_RESULT_RECEIVED` and `TURN_COMMITTED` now append and replay with one shared key `K`.
  - A second `TURN_COMMITTED` with `K` fails in the journal (`JournalIntegrityError DUPLICATE_IDEMPOTENCY_KEY`) and in replay (`DuplicateCommitError`).
  - A `STATE_TRANSITION_COMMITTED` reusing `K` also fails in the journal, because both types are in the commit-boundary set.
  - `readJournal` re-checks commit-boundary uniqueness on disk. One shared constant, `COMMIT_BOUNDARY_EVENT_TYPES` in `protocol.mjs`, is used by the journal and the reducer.
  - The documented rule that the transition after `TURN_COMMITTED` uses a distinct key is a coherent design choice and is stated in the report.
- **B2, reducer.**
  - An unknown event type throws `UNKNOWN_EVENT_TYPE`.
  - `RUN_FAILED` as the first event throws `ILLEGAL_EVENT`, and so does `TURN_STARTED` as the first event.
  - After COMPLETED, FAILED or ABORTED, every event fails closed with `TERMINAL_STATE`. I tried `RUN_FAILED`, `RUN_ABORTED`, `RUN_STARTED`, `TURN_PLANNED`, `RUN_COMPLETED`, `RECOVERY_STARTED` and `RUN_RESUMED`.
  - A run that reaches FAILED through a `$failed` transition rejects the next event.
- **B3, journal.** All of these are typed `JournalIntegrityError`:
  - payload tamper (`HASH_CHAIN_ERROR`)
  - reorder (`SEQUENCE_ERROR`)
  - partial-tail truncation (`TRUNCATED_JOURNAL`)
  - blank line in the middle or at the end (`MALFORMED_JSONL`)
  - `null`, array and bad JSON lines (`MALFORMED_EVENT`, `INVALID_JSONL`)
  - duplicate event id, both by append and by a forged valid-chain file (`DUPLICATE_EVENT_ID`)
  - mixed run ids, both by append and by a forged valid-chain file (`RUN_MISMATCH`)
  - an unknown type in a forged valid-chain file (`UNKNOWN_EVENT_TYPE`)
  - bad timestamp, and payload that is an array or null
  - non-JSON append (`undefined`, function, Date, NaN, bigint, cycle, sparse array, Map), all rejected as `NON_JSON_EVENT`, and the journal stayed readable afterwards
  - `readJournal` without an `expectedRunId` pins the run to the first event. This is acceptable.
- **B5, capabilities.** All of these now fail with `ScenarioValidationError`:
  - no capability map
  - a map that lacks the role's adapter
  - a non-array map entry
  - the prototype-named adapters `constructor` and `__proto__`
  - an insufficient capability
  - a non-array `capabilities` field
  - A sufficient map compiles, including the map built from `FakeDeterministicAdapter.capabilities()`.
- **B7, compiler.**
  - Nested mutation throws `TypeError` for steps, `on`, `writes`, `roles`, `artifacts`, `limits`, `steps_by_id` and `scenario_hash`.
  - The compiled object does not alias the caller's source.
  - Non-JSON input (`undefined`, function, NaN, Infinity, Date, bigint, cycle, Map, symbol key, null and array source) throws `ScenarioValidationError`.
  - Paths are deterministic across hosts:
    - `/etc/x`, `\\srv\share\x`, `//srv/share/x`, `C:\x`, `C:x`, `c:/x`, `a.txt:ads`, `a.txt::$DATA` and `\a` are rejected.
    - `./a`, `a/../b`, `a//b`, `a/`, `..` and an empty path are rejected.
    - A path with a NUL character is rejected.
    - `a\b.txt` becomes `a/b.txt`.
    - Duplicates that differ by case or separator are rejected.
  - Reserved Windows device names (`con`, `NUL.txt`) and trailing-dot or trailing-space names are accepted. That is a minor note, not a blocker.
- **B8, report and tests.** The tests I listed as missing now exist: compiler negatives, journal tamper and truncation, lock takeover and race, and disk-based replay with a snapshot comparison. The coverage table is at the end of this section.

## Blockers still open

### B4-R. Run-lock protocol: a late takeover contender orphans a live lock (new race)

The new protocol uses a lock directory, a per-owner token, and an exclusive `.takeover` claim file. It is sound on the ownership question. My overlap probe never saw two owners at once. It is not sound on lock lifecycle.

The flaw: a contender that observed the stale owner `S` early can reach `writeFileSync(.takeover, {flag:'wx'})` after another contender has finished the whole takeover.
1. The first contender removed the claim and created a fresh live owner `N`.
2. The late contender's `wx` write succeeds, because the directory exists and the claim file is gone.
3. The late contender then reads the owner, sees a token mismatch and throws `LOCK_RACE`, which is correct.
4. In the window between steps 2 and 3, a live owner `N` that calls `release()` removes `owner.json`, then `rmdirSync` fails with a raw `ENOTEMPTY`, because the claim file is present.
5. The late contender then removes its claim, leaving an empty lock directory with no `owner.json`.

Consequences:
- `release()` throws a raw `Error`, not a `LockError`, and leaves `held = true`.
- The lock directory is left empty. Every later `acquire()` fails with `INVALID_LOCK` forever, until someone deletes the directory by hand.
- A healthy run is bricked by a harmless late contender.

Evidence:

- Deterministic reproduction of the state. I placed a stray `.takeover` file in a live owner's directory, then called `release()`:
  - `release with stray claim => THROW Error ENOTEMPTY`
  - the directory then contained only `.takeover`
  - the next `acquire` threw `INVALID_LOCK`
- Natural reproduction. I ran 12 synchronized stale-takeover rounds, with 8 contender processes and a critical-section marker created with `wx` inside the lock. The marker detects any overlapping owners.
  - Overlapping owners: 0 in all 12 rounds.
  - Round 8 hit `REL_ENOTEMPTY=1` and left an orphan lock directory.
- Churn mode. Six contenders took the lock repeatedly in a loop. Two of four rounds hit `REL_ENOTEMPTY` and then thousands of `INVALID_LOCK` failures:

| Churn round | `REL_ENOTEMPTY` | `INVALID_LOCK` after that |
|---|---|---|
| 0 | 1 | 4835 |
| 1 | 1 | 5663 |
| 2 | 0 | 202 |
| 3 | 0 | 173 |

  Rounds 0 and 1 left the lock permanently unusable. Rounds 2 and 3 completed with many successful acquire/release cycles and no overlap.
- Other probes behaved correctly:
  - Malformed owner metadata fails closed with `INVALID_LOCK`. This covers a string, zero, negative or float pid and a missing token.
  - A foreign host gives `LOCK_HELD`.
  - A live writer gives `LOCK_HELD`.
  - A proven-dead owner is taken over.
  - A token mismatch on release gives `LOCK_OWNERSHIP_LOST`.
- A leftover `.takeover` file from a crashed claimant also blocks every future takeover with `LOCK_RACE`. This is fail-closed but is another way to brick a lock. The report discloses torn lock directories as deferred but does not mention a stale claim file.

I do not count overlapping owners as a failure here, since none occurred. The failure is that the protocol can destroy a live owner's lock and make its release throw an untyped error. That violates the single-writer lifecycle you asked me to try to falsify, and the author's 8-process test does not cover it. That test checks one takeover round, not late contenders arriving after takeover.

Minimal fix for Codex (I0 blocker):
- Make the claim impossible once a fresh owner exists. For example, create the claim as a directory or file whose creation is conditioned on the observed owner token. Alternatively, rename `owner.json` to a claim name keyed by the observed token (a rename that fails if the owner changed).
- `release()` must tolerate a foreign claim file, or use a protocol where no foreign file can appear in a live owner's directory.
- Wrap `release()` failures in `LockError`.
- Add a churn test with late contenders: 6 or more processes, repeated acquire/release, asserting no `INVALID_LOCK` after the first takeover, no raw errors, and no leftover directory.

### B6-R. Cycle bound is enforced only for `BLOCKED` edges

`transition()` counts only outcomes equal to `BLOCKED`. The compiler accepts any cycle as long as `max_review_cycles` is a positive integer. A cycle that does not use a `BLOCKED` edge is therefore unbounded in replay:
- `review --ERROR--> build` with `max_review_cycles: 1`: compiles. 200 loops replay as `RUNNING` with `review_cycles=0`.
- `review --REJECTED--> build` with `max_review_cycles: 1`: compiles. 200 loops replay as `RUNNING` with `review_cycles=0`.

Replay enforces the review limit as designed for BLOCKED loops. (I confirmed this works: with limit 2, the third BLOCKED commit gives `FAILED` with `REVIEW_LIMIT_EXCEEDED`, and later events are rejected.) But the design says "all loops must be bounded" and "every cycle has a declared hard limit". The design gate's invariant is stronger than what is implemented. The report states that replay enforces the limit, which is true only for the BLOCKED case, and it never says this.

A second defect: a scenario with no `limits` object at all compiles. Replaying a `BLOCKED` outcome then throws a raw `TypeError` (`Cannot read properties of undefined (reading 'max_review_cycles')`). That is fail-closed by accident, not typed. It happens in `state-machine.mjs:38`.

Minimal fix for Codex (I0 blocker). Either option closes it:
- Compiler: reject any cycle whose back-edge outcome is not `BLOCKED`. `$recover` is not a graph edge, so I1 recovery loops are unaffected.
- Reducer: alternatively, count every traversal of a back edge as a cycle against the limit.
- Read `scenario.limits?.max_review_cycles` safely, and add a test for a scenario without `limits`.
- Add tests for the `ERROR` and `REJECTED` back-edge cases.

I1 recovery and infrastructure-retry bounding stays legitimately deferred (`$recover`, `max_infrastructure_retries`).

## Report coverage check (item 8)

| Claim in `I0_IMPLEMENTATION_REPORT.md` | Real test or probe? |
|---|---|
| Lifecycle events share a key; duplicate commit fails | Yes. Probed; the test file has the duplicate-commit case. Lifecycle-with-shared-key replay is covered by my probe, and the author's `state-replay` tests cover duplicates and illegal events. |
| Reducer rejects unknown, illegal and post-terminal events | Yes. Probed. |
| Journal failures are typed | Yes. Probed 20 variants. |
| "Eight-process synchronized stale-takeover race yields exactly one owner and one matching release" | True for the one round tested. It is not true under late contenders, per B4-R, so the report overclaims the lock's safety. |
| "Replay counts committed `BLOCKED` outcomes … enters `FAILED`" | True as worded, but the report does not state that non-BLOCKED cycles are unbounded (B6-R). |
| Capability, mutation, non-JSON and path claims | Yes. Probed. |
| Snapshot "atomic rename where supported", with the disclosed Windows fallback | Honest. Not an I0 blocker. |
| I1 deferrals | Correctly listed, not presented as I0 PASS: undeclared-file audit, per-step writes, recovery exit, `max_infrastructure_retries`, timeouts and retries, journal and coordinator coupling (the held-lock precondition is stated), and torn lock directories. |

The torn lock directory deferral is fine. The two open items above are not deferrals; they are defects in what the report claims.

## Fix list for Codex Developer

All of these are I0 blockers.

1. **B4-R.**
   - Fix the `.takeover` claim protocol so a late contender cannot add a file to a live owner's lock directory, or so `release()` does not fail on one.
   - Make `release()` failures typed `LockError`.
   - Add a multi-process churn test with late contenders, asserting that no lock is left unusable.
2. **B6-R.**
   - Make every cycle bounded in the compiler or the reducer, not only cycles through `BLOCKED` edges.
   - Handle a missing `limits` object without a raw `TypeError`.
   - Add tests for `ERROR`-edge and `REJECTED`-edge cycles and for a scenario without `limits`.
3. **Report.** Update `I0_IMPLEMENTATION_REPORT.md` so the lock and cycle claims match what is proven. This includes the stale-claim-file limitation if it is not fixed.

Not blockers and not requested: reserved Windows device names in artifact paths, the stale `.takeover` file left by a crashed claimant (fail-closed, if documented), and everything in the I1 deferral list.

FINAL_I0_REVIEW_BLOCKED

---

# Final re-review after B4-R/B6-R second fix

Reviewer: same Claude Reviewer as the two sections above, which are preserved unchanged.
Date: 2026-12-04
Node used: v24.11.1 on Windows 11. Node 20 was not executed.

## Verdict: BLOCKED

B6-R is fully resolved. B4-R is not: the new sibling-guard protocol has no overlapping owners and no `INVALID_LOCK` cascade, but under stronger stress on Windows, `release()` fails with `LOCK_GUARD_ERROR`. The reason is that guard creation fails with `EPERM` when another process is deleting the guard file. The failing release leaves the lock held until the holder process dies.

Re-run results:

| Command | Result |
|---|---|
| `npm run check:r2:i0` | 22 → 26 tests, all pass (the author's lock tests pass) |
| `node --check jal.mjs` | exit 0 |
| `git diff --check` | exit 0 |

## B6-R: resolved

| Probe | Result |
|---|---|
| `ERROR` back-edge cycle | Fails compile: `cyclic back-edge review --ERROR--> build must use BLOCKED` |
| `REJECTED` back-edge cycle | Fails compile |
| `BLOCKED` cycle with `max_review_cycles: 2` | Compiles |
| `BLOCKED` cycle with no limit, or limit 0 | Fails compile |
| Acyclic `ERROR` / `REJECTED` transitions (to `$recover`, `$failed`, or a later step) | Compile |
| `COMPLETED` self-loop and a `PASS` back-edge | Fail compile |
| 3-step cycle containing an `ERROR` edge | Fails compile |
| Cycle entered at a later step (not through the first step) | Fails compile |
| Replay of a scenario without a `limits` object (`BLOCKED` to `$failed`) | Replays to FAILED, no raw `TypeError` |
| Replay with limit 2: 2 BLOCKED loops, then a third | 2 loops stay RUNNING; the third gives `FAILED` / `REVIEW_LIMIT_EXCEEDED` |

## B4-R: not resolved

### What passes

I read the protocol (`run-lock.mjs`). Every acquire and release mutation happens while holding a sibling file, `<lock>.guard`, created with `wx`. The live lock directory is only touched under that guard, so a late contender can no longer write into it. This closes the earlier ENOTEMPTY race. Retirement works by renaming the lock directory to a unique sibling, then deleting inside it.

Probes with the protocol:

| Probe | Result |
|---|---|
| Malformed owner (pid string, pid 0) | `INVALID_LOCK` |
| Foreign host | `LOCK_HELD` |
| Live writer | `LOCK_HELD` |
| Proven-dead stale owner | Taken over |
| Release with a mismatched token | `LOCK_OWNERSHIP_LOST` |
| Orphan guard on acquire | `LOCK_GUARD_HELD` after about 64 ms; canonical lock untouched |
| Orphan guard on release | `LOCK_GUARD_HELD` after about 5 s; the holder stays `held = true`; fail closed |
| Simulated cleanup obstruction (extra file in the lock directory) | Typed `LOCK_RELEASE_FAILED` with `fs_code: ENOTEMPTY`; the canonical path is free; a unique `*.retired-<token>` sibling is left behind; the next acquire and release succeed |

Assessment of the bounded guard wait:
- It cannot deadlock. Acquire waits 50 ms and release waits 5 s, and each then fails with a typed error.
- It cannot silently let two writers in. A timeout is an error, not a bypass.
- An orphan guard bricks the lock until manual cleanup. That is the allowed torn-guard I1 recovery debt.
- Under contention, a free lock can still be refused with `LOCK_GUARD_HELD` (50 ms is short). That is safe but noisy; I count it as non-blocking.

### What fails: stress test

I ran 12 rounds, with 9 to 11 contender processes per round. Each process looped for 2 s doing acquire and release, and every third contender started about 150 ms late. Even rounds began from a stale dead-pid lock. An exclusive `wx` critical-section marker detects overlapping owners; each holder also verifies the owner token.

| Measure | Result |
|---|---|
| Overlapping owners (critical-marker collision) | 0 in all 12 rounds |
| Holder found a foreign owner token | 0 |
| `INVALID_LOCK` cascades | 0 |
| Rounds with a release failure | 6 of 12 (rounds 1, 3, 5, 6, 8, 9) |
| Rounds with an acquire-side `LOCK_GUARD_ERROR` | 12 of 12 |
| Rounds with a leftover canonical lock | 1 (round 1, `L1`, left held after the failed release) |

Per-round release failures were 2, 1, 1, 1, 1 and 1 in those six rounds. A second 3-second run with error detail confirmed the cause. The release failure was `LOCK_GUARD_ERROR` with `fs_code: EPERM`, from `open` on the guard file.

Cause: on Windows, creating the guard file with `wx` fails with `EPERM` (not `EEXIST`) when another process has just unlinked it and the delete is still pending. `#acquireGuard` treats only `EEXIST` as "wait and retry". Any other code is thrown immediately as `LOCK_GUARD_ERROR`.

Consequences:
- `release()` throws on a perfectly healthy run. `held` remains `true`, so the lock directory persists until the holder process exits. In round 1 the canonical lock was left behind.
- The error is typed, so this is not a raw filesystem error. But the required condition was "no release failure" in normal rounds, and it fails in half the rounds.
- The author's churn test passes because it is weaker. It runs 4 rounds of 8 processes, which did not trigger the `EPERM` window.

I could not find an overlap of owners. The defect is a lost release, not double ownership.

### Minimal fix for Codex (I0 blocker)

1. In `#acquireGuard`, treat transient Windows errors the same as `EEXIST`. Retry `EPERM`, `EBUSY` and `EACCES` until the deadline. Use a longer wait for the release guard as well.
2. If the release still fails, keep `held = true` and surface a typed error. That already works. It should not be reachable in normal rounds.
3. Strengthen the churn test to at least 10 rounds with 8 or more contenders, and assert zero release failures and zero `LOCK_GUARD_ERROR`.
4. Reconsider the 50 ms acquire timeout. It is not a correctness problem, but it causes many spurious `LOCK_GUARD_HELD` results under contention.

## Regression checks: no regressions

| Area | Result |
|---|---|
| Idempotency | `TURN_PLANNED`, `TURN_STARTED`, `TURN_RESULT_RECEIVED` and `TURN_COMMITTED` share key `K` and replay; a duplicate commit fails in the journal (`DUPLICATE_IDEMPOTENCY_KEY`) and in replay (`DuplicateCommitError`) |
| Reducer | Unknown type, `RUN_FAILED` first, and an event after FAILED all fail closed |
| Journal | `undefined` payload rejected (`NON_JSON_EVENT`) and the journal stays readable; a `null` line gives a typed `MALFORMED_EVENT` |
| Capabilities | No capability map fails closed |
| Freeze, non-JSON, paths | Mutation throws `TypeError`; non-JSON throws `ScenarioValidationError`; `a:b` is rejected |

## Report claims against evidence

- `I0_IMPLEMENTATION_REPORT.md` says churn rounds assert "zero raw/release errors". The author's four rounds pass, but a stronger run produces release failures in half the rounds, so that claim overreaches.
- The B6 claims match the evidence.
- The I1 deferrals (orphan guard and torn lock, retired-debris cleanup, recovery, retries) are accurately scoped and are not presented as I0 PASS.

## Fix list for Codex Developer

1. **B4-R (I0 blocker).** Retry `EPERM`, `EBUSY` and `EACCES` on guard creation. Strengthen the churn test as described above. Update the report to match.

Everything else is closed. Legitimate I1 debt: orphan guard or torn lock recovery, cleanup of retired sibling debris, reserved Windows device names in artifact paths, recovery and retry logic.

FINAL_I0_REVIEW_BLOCKED

---

# Final re-review after independent-gate guard timeout adjustment

Reviewer: same Claude Reviewer as all sections above, which are preserved unchanged.
Date: 2026-12-04
Node used: v24.11.1 on Windows 11. Node 20 was not executed.

## Verdict: PASS

The lock stress that exposed the earlier bug now runs clean, and no regression turned up. Every original I0 blocker (B1-B8, including B4-R and B6-R) is resolved. The remaining debts are legitimate I1+ deferrals.

Re-run results:

| Command | Result |
|---|---|
| `npm run check:r2:i0` | 18 modules checked, 27/27 tests pass (the author's strengthened churn test included) |
| `node --check jal.mjs` | exit 0 |
| `git diff --check` | exit 0 |

The change I verified is the one authorized: `guardTimeoutMs` now defaults to 5000 ms. The retry set (`EEXIST`, `EPERM`, `EBUSY`, `EACCES`) is unchanged, and `run-lock.mjs:31` and `:42` match the architect decision. I read the whole lock file again and saw no other logic change.

## B4-R: independent stress (same as or stronger than the run that failed before)

My harness is the same design as last time but larger:
- Contender processes per round: 9 to 13, a third of them delayed by 150 ms or more.
- Each contender loops acquire and release for 2.5 s.
- Even-numbered rounds start from a proven-dead stale owner.
- An exclusive `wx` critical-section marker detects overlapping owners.
- Each holder also verifies its owner token while holding.
- After every round I checked for leftover lock, guard and marker files.
- A round counts as bad on any overlap, release failure, foreign token, `INVALID_LOCK`, any error code other than `LOCK_HELD` (which covers raw errors and guard-creation errors including `EPERM`/`EBUSY`/`EACCES` exhaustion), any missing process result, any leftover, or zero successful acquisitions.

| Batch | Rounds | Contenders per round | Bad rounds |
|---|---|---|---|
| 1 | 14 | 9 to 12 | 0 |
| 2 | 12 | 10 to 13 | 0 |

- Batch 1 ranged from 32 to 176 acquisitions per round; batch 2 totalled 1149 acquisitions.
- Overlap, release failures, foreign tokens, leftovers: 0 in every round of both batches.
- The only error seen was `LOCK_HELD`, which is the correct answer to a contender that meets a live writer.
- No `INVALID_LOCK`, no raw errors, no `LOCK_GUARD_HELD` and no `LOCK_GUARD_ERROR` in normal rounds.
- For comparison, the previous run at the 50 ms default had release failures in 6 of 12 rounds.

## B4-R: protocol probes

| Probe | Result |
|---|---|
| Malformed owner (pid string, pid 0) | `INVALID_LOCK` |
| Foreign host | `LOCK_HELD` |
| Live writer | `LOCK_HELD` |
| Proven-dead stale owner | Taken over |
| Release with a mismatched token | `LOCK_OWNERSHIP_LOST`; after I restored the owner file, release succeeded and no guard was left |
| Orphan guard, acquire with `guardTimeoutMs: 50` | `LOCK_GUARD_HELD` in 57 ms; canonical lock path untouched |
| Orphan guard, acquire with the default | `LOCK_GUARD_HELD` after about 5.0 s; fails closed, no bypass |
| Simulated persistent `EPERM` / `EBUSY` / `EACCES` on guard creation (60 ms timeout) | Typed `LOCK_GUARD_ERROR` with `fs_code` preserved, about 61 to 75 ms; no canonical lock created |
| Simulated non-retryable `ENOSPC` | Typed `LOCK_GUARD_ERROR` immediately, `fs_code: ENOSPC` |
| Five transient `EPERM`s followed by success | Acquired |
| Persistent `EPERM` on the release guard | Typed `LOCK_GUARD_ERROR` after about 5 s; the holder stays `held = true` |
| Simulated cleanup obstruction (extra file in the lock directory) | Typed `LOCK_RELEASE_FAILED` with `fs_code: ENOTEMPTY`; canonical path free, no guard left, one `*.retired-*` sibling left behind; the next acquire and release succeed |

Assessment of the bounded guard wait:
- It cannot deadlock: every wait has a deadline and ends in a typed error.
- It cannot silently violate single-writer semantics: a timeout refuses the operation and never bypasses the guard.
- A truly orphaned guard (holder crashed between create and delete) blocks the run until manual cleanup, and acquire now waits 5 s before failing. That is fail-closed and is I1 torn-lock recovery debt.
- A caller that holds the guard for longer than the timeout would make others fail with `LOCK_GUARD_HELD`. Guard sections are a handful of file operations, and my stress showed none.

## B6-R: no regression

| Probe | Result |
|---|---|
| `ERROR` back-edge cycle | Fails compile |
| `REJECTED` back-edge cycle | Fails compile |
| `BLOCKED` cycle with `max_review_cycles: 2` | Compiles |
| `BLOCKED` cycle with no limit | Fails compile |
| Acyclic `ERROR` / `REJECTED` (to `$recover`, `$failed`) | Compile |
| Replay, 2 blocked loops then a third | 2 stay RUNNING; third gives FAILED with `REVIEW_LIMIT_EXCEEDED` |
| Replay without a `limits` object | No raw `TypeError` (FAILED via `$failed`) |

## Earlier blockers: spot-checks

I re-ran the earlier probes through the test suite (all 27 pass) and did not repeat each one by hand this round. They had last been probed by hand in the previous section.
- B1 (idempotency lifecycle and duplicate commit), B2 (reducer unknown and terminal events), B3 (journal integrity), B5 (capability fail-closed) and B7 (deep freeze, non-JSON, portable paths) were all probed by hand in the second-round section and have no code changes since, apart from the lock timeout.
- The test list covers each of them.

## Report claims and deferrals

- The implementation report's lock claims now match the evidence I produced: zero overlap, zero release failures and typed errors in all normal rounds.
- The I1 deferrals stay accurately scoped and are not presented as I0 PASS:
  - Orphan or torn guard and torn lock-directory recovery.
  - Cleanup of retired sibling debris.
  - Full-workspace undeclared-file audit and per-step `writes` enforcement.
  - Recovery exit from `RECOVERING`, `max_infrastructure_retries`, timeouts and retries.
  - Journal and coordinator coupling beyond the documented held-lock precondition.
- Minor, non-blocking notes carried forward: reserved Windows device names are accepted in artifact paths; the Windows snapshot fallback remains non-atomic but is disclosed and the snapshot is disposable; Node 20 was not executed.

I0 invariants are genuinely closed. The independent-gate and Architect conditions in `I0_ARCHITECT_DECISION.md` are outside my review; this verdict covers the Reviewer condition.

FINAL_I0_REVIEW_PASS
