# R2 Design Gate

Status: CLOSED / PASS
Date: 2026-12-04
Implementation: NOT STARTED

## Gate purpose

R2 implementation may begin only when every material architecture decision required for a deterministic local runtime is closed.

## Closed decisions

| Node | Status | Decision |
|---|---|---|
| Runtime ownership | CLOSED | Runtime owns orchestration and transitions |
| ChatGPT UI boundary | CLOSED | external-host adapter; CLI cannot wake ChatGPT UI |
| Autonomous definition | CLOSED | No external-host roles |
| Intra-run concurrency | CLOSED | Sequential single-owner turns |
| Coordinator writers | CLOSED | One authoritative writer per run |
| Persistence | CLOSED | Append-only JSONL authoritative journal |
| State snapshot | CLOSED | Derived atomic cache |
| Scenario format | CLOSED | Canonical JSON |
| Workflow DSL | CLOSED | Typed declarative steps, no executable scenario code |
| Provider integration | CLOSED | Adapter interface |
| Session isolation | CLOSED | Registry + isolated_from invariant |
| Turn ownership | CLOSED | Derived from active state |
| Agent result control | CLOSED | Strict structured result schema |
| Artifact ownership | CLOSED | Declared owner + pre/post diff audit |
| Artifact history | CLOSED | Hashes + revisions + superseded status |
| Validation | CLOSED | Dedicated command gates |
| Gate semantics | CLOSED | PASS / BLOCKED / ERROR |
| Semantic review block | CLOSED | Explicit bounded remediation loop |
| Infrastructure retry | CLOSED | Only provably side-effect-free automatic retry |
| Ambiguous failure | CLOSED | RECOVERING, never blind retry |
| Crash recovery | CLOSED | Journal replay + artifact reconciliation |
| Idempotency | CLOSED | Logical action idempotency keys |
| Timeouts | CLOSED | Bounded timeout + cancel + side-effect classification |
| Run locks | CLOSED | Process-backed single-run lock |
| Provider permissions | CLOSED | Least privilege; unrestricted forbidden by default |
| Public evidence | CLOSED | Sanitized export excludes session/auth secrets |
| CLI minimum | CLOSED | doctor/validate/run/status/inspect/resume/provide/abort/export |
| Distributed agents | CLOSED | Deferred beyond v0.2 |
| Parallel agents | CLOSED | Deferred beyond v0.2 |

## R2 definition of done

R2 is not PASS because the CLI exists.

The milestone closes only when all implementation gates pass:

### I0 — Core deterministic engine — PASS

- scenario compiler;
- state machine;
- append-only journal;
- run lock;
- artifact manifest;
- fake deterministic adapter;
- zero real provider calls.

Proof: `docs/R2-I0-EVIDENCE.md`. Deterministic replay produces identical derived state. Closed 2026-12-04.

### I1 — Failure semantics — PASS

- idempotency;
- timeout handling;
- safe retry classification;
- crash replay;
- ambiguous-turn recovery;
- unauthorized artifact mutation gate.

Proof: `docs/R2-I1-EVIDENCE.md`. Fault-injection suite 9/9 PASS; I0 regression 6/6 PASS. Closed 2026-12-04.

### I2 — Provider adapters

- codex-cli adapter;
- claude-code adapter;
- external-host adapter;
- capability probes;
- fresh/resume lifecycle;
- restricted execution policies.

Required proof: adapter contract suite.

### I3 — Scenario runtime

- four-agent-001 encoded as canonical scenario JSON;
- command validator gate;
- bounded BLOCKED remediation loop;
- session isolation enforcement.

Required proof: fake-adapter FOUR-AGENT scenario end-to-end.

### I4 — Real FOUR-AGENT migration

Run the existing HTML proof through the runtime.

Required proof:

```text
jett run four-agent-001
```

must produce equivalent role separation and gate behavior without ChatGPT manually interpreting the workflow.

Hosted mode may pause only at declared external-host states.

### I5 — Runtime clean-room

Fresh clone and authenticated providers.

Required proof:

- doctor PASS;
- scenario validate PASS;
- new run;
- no prior session/artifact reuse;
- final evidence export;
- clean resume after an intentionally interrupted run.

### I6 — Independent reproduction

A second environment reproduces the documented runtime path.

This is the final external reproducibility gate for R2.

## Implementation order

Implementation MUST follow:

```text
I0 core
 -> I1 recovery
 -> I2 adapters
 -> I3 scenario runtime
 -> I4 real migration
 -> I5 clean-room
 -> I6 independent reproduction
```

Do not start by wiring real Claude/Codex calls directly into a large CLI.

The fake adapter and deterministic state engine come first.

## Explicitly deferred

The following are not blockers for R2:

- parallel role execution;
- distributed queues;
- web dashboard;
- cloud-hosted coordinator;
- plugin marketplace;
- automatic model selection;
- cost optimization;
- voice/image agent workflows;
- generic DAG scheduling;
- autonomous normal-ChatGPT-UI invocation.

## Verdict

All material R2 architecture nodes are closed.

R2 DESIGN = PASS.

Next authorized milestone: I0 — Core deterministic engine.

No provider integration should be implemented before I0 and I1 invariants are proven.
