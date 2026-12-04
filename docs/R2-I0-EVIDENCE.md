# R2 I0 — Core Deterministic Engine Evidence

Status: CLOSED / PASS
Date: 2026-12-04
Provider calls: ZERO

## Scope implemented

I0 implements the provider-independent deterministic core only:

- scenario compiler for protocol 0.2;
- typed scenario reference and ownership validation;
- append-only JSONL event journal;
- contiguous event sequence validation;
- SHA-256 event hash chain;
- deterministic event replay into derived run state;
- atomic derived state cache;
- single-writer run lock;
- workspace snapshot and artifact diff audit;
- artifact manifest with hashes and revisions;
- deterministic fake adapter with start/resume semantics;
- minimal sequential runtime for agent_turn / decision / accept;
- fail-closed unauthorized artifact mutation handling.

No Claude, Codex, Desktop Commander, network, API or real provider adapter is invoked by I0.

## Test command

```text
npm run test:r2:i0
```

## Result

```text
tests 6
pass 6
fail 0
```

Verified cases:

1. scenario compiler accepts valid references and rejects invalid artifact ownership;
2. autonomous scenarios reject external-host roles;
3. run lock rejects a second concurrent writer and releases cleanly;
4. fake end-to-end run reaches COMPLETED / PASS;
5. journal replay twice produces identical derived state and matches state.json;
6. corrupting state.json does not affect replay because journal.jsonl is authoritative;
7. unauthorized workspace mutation fails closed with ARTIFACT_POLICY_ERROR and no TURN_COMMITTED;
8. tampering with journal content breaks the hash chain and is rejected.

## Deterministic replay proof

The test executes a complete fake scenario, reads the authoritative journal, derives state multiple times, and asserts:

```text
replayA == replayB == cachedState == runtimeResult.state
```

Then it intentionally corrupts `state.json` and proves replay from `journal.jsonl` still reconstructs the accepted state.

## Isolation proof

A static scan of `src/r2` found no:

- claude.exe
- codex.exe
- child_process
- spawnSync
- execFile
- Desktop Commander

I0 therefore has zero real provider integration by construction.

## Explicitly not implemented in I0

Deferred to later gates:

- timeout/cancellation classification;
- infrastructure retry;
- ambiguous crash reconciliation;
- idempotent retry commit protection beyond key generation;
- real provider adapters;
- external-host adapter;
- command_gate execution;
- FOUR-AGENT-001 runtime migration;
- CLI surface.

These are not I0 regressions; they belong to I1+ according to `R2-DESIGN-GATE.md`.

## Verdict

I0 — Core deterministic engine = PASS.

Next authorized milestone: I1 — Failure semantics.
