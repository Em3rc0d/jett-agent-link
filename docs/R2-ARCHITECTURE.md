# R2 — Multi-Agent Runtime Architecture

Status: DESIGN
Target release: v0.2
Implementation status: NOT STARTED

## Purpose

R2 turns Jett Agent Link from a reproducible orchestration pattern into a local multi-agent runtime.

The runtime, not ChatGPT prompt interpretation, becomes responsible for:

- run lifecycle;
- state transitions;
- role authority;
- provider sessions;
- turn ownership;
- artifact ownership;
- validation gates;
- retries and timeouts;
- crash recovery;
- evidence journaling;
- final acceptance conditions.

The intended user experience is:

```text
jett run four-agent-001
```

or, during the transition:

```text
npm run jett -- run four-agent-001
```

## Scope

R2 v0.2 MUST provide:

1. A deterministic single-process coordinator.
2. Declarative scenario definitions.
3. Provider-neutral role adapters.
4. Fresh-session creation and session resume.
5. Typed control-plane results.
6. Enforced turn ownership.
7. Per-role artifact policies.
8. Deterministic command gates.
9. PASS / BLOCKED / ERROR semantics.
10. Append-only evidence journal.
11. Crash-safe run resume.
12. Idempotency protection.
13. Least-privilege provider execution.
14. CLI commands for run, status, inspect, resume and abort.

## Non-goals

R2 v0.2 does NOT attempt:

- distributed agents across multiple hosts;
- parallel turns inside one run;
- a graphical UI;
- arbitrary user-authored code execution inside scenario definitions;
- a general-purpose workflow engine;
- automatic cloud deployment;
- autonomous invocation of a normal ChatGPT web conversation from a local CLI;
- replacement of Claude Code or Codex;
- silent escalation to unrestricted permissions.

## Critical boundary: ChatGPT UI

A normal ChatGPT conversation can control a local runtime through Desktop Commander, but a local CLI cannot independently wake or invoke that existing ChatGPT UI conversation.

R2 therefore separates the role from its provider.

```text
role: architect
provider: external-host
```

is valid for the current ChatGPT Architect workflow.

Two runtime modes are defined:

### hosted mode

The runtime owns state and protocol, while an external host agent supplies selected turns.

Current example:

```text
ChatGPT UI
   |
   | Desktop Commander
   v
Jett Runtime
   |
   +-- Codex CLI
   +-- Claude Code CLI
```

When the state machine reaches an external role, the run becomes `WAITING_EXTERNAL`. The host reads the structured turn request and supplies a structured result through the runtime.

This preserves the current ChatGPT Architect model without pretending the CLI can invoke ChatGPT UI itself.

### autonomous mode

Every role uses an invokable adapter.

Examples may later include:

- Codex CLI;
- Claude Code CLI;
- OpenAI API;
- Anthropic API;
- another local or remote agent provider.

A run is only called autonomous if no state requires an external host.

## Architectural principles

### 1. Runtime owns orchestration

Agents propose work. They do not decide what state the overall run enters.

Only the coordinator may commit a state transition.

### 2. Single writer

One coordinator process is authoritative for one run.

No two processes may append authoritative events to the same run simultaneously.

### 3. Sequential intra-run execution

Only one role owns the active turn at a time in v0.2.

Parallel agent execution is explicitly deferred.

### 4. Event journal is authoritative

Run state is derived from an append-only event journal.

A cached state snapshot may exist for speed but is never the canonical source.

### 5. Artifacts are evidence

Artifacts have ownership, hashes, revisions and provenance.

The runtime audits filesystem changes after every agent turn.

### 6. Least privilege

Each role receives the smallest tool, filesystem and network surface needed for its task.

Unrestricted provider modes are forbidden by default.

### 7. Fail closed

An invalid provider response, unauthorized file change, ambiguous state, missing artifact, failed validator or unreconciled crash prevents forward progress.

## Component model

```text
CLI
 |
 v
Run Coordinator
 |
 +--> Scenario Compiler
 |
 +--> State Machine
 |
 +--> Turn Manager
 |      |
 |      +--> Adapter Registry
 |              |
 |              +--> codex-cli
 |              +--> claude-code
 |              +--> external-host
 |              +--> future adapters
 |
 +--> Gate Engine
 |
 +--> Artifact Auditor
 |
 +--> Session Registry
 |
 +--> Evidence Journal
 |
 +--> Run Snapshot
```

## Run Coordinator

Responsibilities:

- acquires the run lock;
- loads and validates the scenario;
- replays the journal;
- derives current state;
- checks invariants;
- dispatches one legal next action;
- records the result;
- evaluates gates;
- commits the next state;
- releases the lock on clean shutdown.

The coordinator does not contain provider-specific command construction.

## Scenario Compiler

The compiler converts a declarative scenario into a validated internal state graph.

It MUST reject:

- unknown step types;
- references to undeclared roles or artifacts;
- transitions to nonexistent states;
- unreachable required acceptance states;
- missing recovery paths for BLOCKED when a scenario declares remediation;
- duplicate artifact ownership;
- provider capability requirements that the selected adapter cannot satisfy.

Scenario definitions are data, not executable JavaScript.

JSON is the canonical v0.2 scenario format. YAML may be added later as a loader that compiles to the same internal representation.

## State Machine

Canonical run statuses:

```text
CREATED
PREFLIGHT
RUNNING
WAITING_EXTERNAL
BLOCKED
RECOVERING
COMPLETED
FAILED
ABORTED
```

A scenario also defines logical step states such as:

```text
ARCHITECT_BRIEF
CODEX_HANDOFF
FRONTEND_IMPLEMENTATION
VALIDATION
REVIEW
ARCHITECT_DECISION
FRONTEND_REVISION
REVALIDATION
REREVIEW
FINAL_ACCEPTANCE
```

The runtime validates every transition against the compiled graph.

Agents cannot set `next_speaker` authoritatively. Turn ownership is derived from the active state.

## Turn Manager

Every agent turn has:

- turn_id;
- run_id;
- role_id;
- step_id;
- attempt;
- adapter;
- session policy;
- allowed inputs;
- allowed output artifacts;
- tool policy;
- timeout;
- idempotency key;
- structured result schema.

Lifecycle:

```text
TURN_PLANNED
  -> TURN_STARTED
  -> provider execution
  -> TURN_RESULT_RECEIVED
  -> artifact audit
  -> protocol validation
  -> TURN_COMMITTED
```

If execution becomes ambiguous, it enters recovery rather than being blindly retried.

## Adapter contract

Every adapter implements the conceptual interface:

```text
probe()
capabilities()
startSession(turn)
resumeSession(sessionId, turn)
cancel(sessionId)
normalizeResult(raw)
```

Adapters MUST NOT own scenario transitions.

### codex-cli

Responsibilities:

- discover a safe executable;
- create a fresh session or resume a known session;
- apply sandbox and MCP/plugin isolation policy;
- capture provider session ID;
- normalize stdout/stderr;
- report exit metadata.

### claude-code

Responsibilities:

- create/resume Claude sessions;
- use restricted mode where required;
- apply strict MCP configuration and explicit tool allowlists;
- normalize JSON output;
- capture session ID and permission denials.

### external-host

Used when a role is supplied by the controlling environment, such as the current ChatGPT Architect.

The runtime emits a structured `EXTERNAL_TURN_REQUESTED` event and pauses in `WAITING_EXTERNAL`.

The host responds through a runtime command such as:

```text
jett provide <run> --role architect --input result.json
```

This is control-plane communication, not manual relay between downstream agents.

## Session Registry

The registry stores:

- role_id;
- adapter_id;
- provider session ID;
- creation event;
- last successful turn;
- closed state;
- adapter metadata needed for safe resume.

Rules:

- roles marked `fresh: true` cannot inherit a session from another run;
- roles marked `isolated_from` cannot share a provider session ID;
- a resume operation must match the same run, role and adapter;
- session IDs are treated as sensitive runtime metadata and excluded from public evidence by default.

## Artifact model

Each declared artifact has:

```text
artifact_id
path
owner_role
revision
sha256
content_type
produced_by_turn
status
```

Statuses:

```text
candidate
accepted
superseded
rejected
```

The runtime snapshots the workspace before and after each turn.

After a turn it verifies:

1. only allowed paths changed;
2. required output artifacts exist;
3. forbidden artifacts did not change;
4. hashes are recorded;
5. ownership rules are respected.

An unauthorized change causes a gate ERROR and prevents the next step.

## Gate Engine

Gate outcomes are intentionally distinct:

### PASS

The gate criteria are satisfied.

### BLOCKED

The work is semantically insufficient but has a defined remediation path.

Example: Reviewer finds responsive defects.

### ERROR

The protocol or infrastructure failed.

Examples:

- malformed structured result;
- provider crash;
- timeout;
- unauthorized artifact mutation;
- missing session;
- validator process could not execute.

### FAILED

Terminal run state after an unrecoverable ERROR, exceeded retry/review limits or explicit scenario rule.

A BLOCKED review is not an infrastructure failure.

## Persistence

R2 v0.2 uses a zero-dependency local persistence model:

```text
.jett-link/
  runs/
    <run-id>/
      scenario.json
      journal.jsonl
      state.json
      sessions.json
      artifacts.json
      workspace/
```

### journal.jsonl

Authoritative append-only event stream.

### state.json

Derived cache written atomically through temporary-file + rename.

It can always be regenerated from the journal.

### sessions.json

Sensitive local session metadata.

Not included in public evidence exports.

### artifacts.json

Artifact manifest with hashes, ownership and revision history.

## Run locking

Each run has one coordinator lock.

A second writer MUST fail closed.

Stale-lock recovery requires checking whether the recorded process is still alive before takeover.

## Idempotency

Every planned side-effecting action receives an idempotency key derived from:

```text
run_id + step_id + attempt + input_hash
```

The runtime never commits the same idempotency key twice.

Provider retries are allowed only when the runtime can prove the previous attempt did not commit ambiguous side effects.

## Timeout and retry policy

Defaults:

- provider turn timeout: scenario-configurable;
- infrastructure retry: maximum 1 automatic retry after a provably side-effect-free failure;
- semantic BLOCKED: never automatically retried;
- review cycles: scenario-configurable hard maximum;
- protocol parse failure: one repair attempt may be allowed if no artifact policy was violated.

No infinite loops.

## Security model

Default posture:

- no network unless role requires it;
- workspace-scoped file access;
- explicit tool allowlist;
- provider restricted/sandbox mode;
- no `danger-full-access` in normal runs;
- secrets never written into the journal;
- session IDs excluded from public evidence;
- environment variables passed through an allowlist;
- command gates use argv arrays rather than shell concatenation where possible.

## Evidence export

A completed run can export a sanitized evidence bundle containing:

- scenario definition;
- run manifest;
- public event journal;
- artifact manifest and hashes;
- accepted artifacts;
- gate results;
- provider/version metadata;
- final verdict;
- residual limitations.

It excludes:

- access tokens;
- auth files;
- raw session IDs;
- private user paths where unnecessary;
- unrelated environment configuration.

## CLI surface

Required v0.2 commands:

```text
jett doctor
jett scenario validate <scenario>
jett run <scenario>
jett status <run>
jett inspect <run>
jett resume <run>
jett provide <run> ...
jett abort <run>
jett export <run>
```

`jett run` must never silently resume an existing run.

## FOUR-AGENT-001 mapping

The existing proof maps to R2 as:

```text
ARCHITECT_BRIEF
  -> CODEX_HANDOFF
  -> FRONTEND_IMPLEMENTATION
  -> VALIDATION
  -> REVIEW
      PASS -> FINAL_ACCEPTANCE
      BLOCKED -> ARCHITECT_DECISION
                    -> FRONTEND_REVISION
                    -> REVALIDATION
                    -> REREVIEW
                         PASS -> FINAL_ACCEPTANCE
                         BLOCKED -> loop until limit
```

The runtime, not any agent, controls the branch.

## Design decisions closed in R2

| Topic | Decision |
|---|---|
| Orchestration owner | Runtime |
| Intra-run concurrency | Sequential only |
| Persistence authority | Append-only JSONL journal |
| State snapshot | Derived atomic cache |
| Scenario format | JSON |
| Scenario execution | Typed declarative steps only |
| Provider coupling | Adapter interface |
| ChatGPT UI | external-host adapter |
| Turn ownership | Derived from state machine |
| Artifact enforcement | Pre/post filesystem audit |
| Gate outcomes | PASS / BLOCKED / ERROR |
| Retry | Only safe infrastructure retry |
| Review loops | Explicit bounded loop |
| Default permissions | Least privilege |
| Public evidence | Sanitized export |
| Distributed runtime | Deferred |

## Implementation gate

No implementation work is authorized by this document alone.

R2 implementation begins only after the companion protocol, scenario specification, recovery policy and design gate all report CLOSED / PASS.
