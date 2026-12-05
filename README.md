<div align="center">

# Jett Agent Link

### Governed multi-agent software delivery from one AI workspace

**ChatGPT Architect · Codex Implementer · Claude Code Frontend · Claude Reviewer**

MCP orchestration · local tool access · deterministic gates · independent review · human governance

</div>

---

## What is Jett Agent Link?

Jett Agent Link is an experimental multi-agent engineering system that lets one controlling AI workspace coordinate specialized development agents through an authorized local computer.

Instead of opening several assistants and manually copying messages between them, the system gives each agent a defined role, controlled access to tools, explicit artifacts to produce, and gates that decide whether work may continue.

The goal is not “more agents for the sake of more agents”.

The goal is **better software delivery through separation of responsibilities, traceable handoffs, deterministic checks and independent review**.

---

## The idea in one picture

~~~mermaid
flowchart LR
    U[Human] --> A[ChatGPT Architect]
    A -->|MCP / Desktop Commander| PC[Authorized local workspace]
    PC --> C[Codex Technical Implementer]
    PC --> F[Claude Code Frontend]
    PC --> R[Claude Independent Reviewer]
    C --> G[Deterministic gates]
    F --> G
    G --> R
    R -->|PASS| A
    R -->|BLOCKED| A
    A -->|authorized remediation| F
    A -->|final acceptance| O[Accepted artifact]
~~~

### Tested four-role workflow

| Role | Responsibility | Authority |
|---|---|---|
| **ChatGPT Architect** | Requirements, architecture, contracts, orchestration and final acceptance | Decides what is allowed to proceed |
| **Codex Implementer** | Technical implementation, validators and engineering artifacts | Produces implementation evidence |
| **Claude Code Frontend** | Frontend implementation and authorized revisions | Owns the UI implementation |
| **Claude Reviewer** | Independent adversarial review | Can block delivery even when tests pass |

The Frontend and Reviewer use separate Claude sessions so the author does not review its own work.

---

## Why would a team use this?

A single AI agent is useful for many tasks. It becomes less reliable when the same context is expected to understand requirements, design the solution, implement it, validate it, review its own mistakes and decide that the work is complete.

Jett Agent Link explores a different model:

> **Treat AI agents as governed participants in a software delivery process, not as one unrestricted assistant.**

Potential benefits:

### Separation of responsibilities
Implementation and review can be assigned to different agents with different instructions and permissions.

### Independent quality gates
A deterministic validator may pass while an independent reviewer still finds a real defect. The workflow can remain BLOCKED until both forms of evidence agree.

### Less manual coordination
The human does not need to relay every message between tools. The controlling agent can invoke local CLIs, read their outputs and continue the workflow through MCP.

### Traceability
Important decisions, artifacts, hashes, review cycles and acceptance states can be persisted instead of disappearing inside chat history.

### Tool and permission boundaries
Different roles can receive different filesystem, command and network capabilities instead of giving every agent unrestricted access.

### Human governance
The system is not presented as a replacement for engineering judgment. The human defines objectives and constraints; the workflow makes delegated execution more structured.

---

## A real experiment: FOUR-AGENT-001

The first complete scenario asked the four roles to produce and audit a standalone web experience.

The interesting part was not the webpage itself.

The interesting part was the delivery loop:

~~~text
Architect
   ↓
Codex implementation / validator
   ↓
Claude Code frontend
   ↓
Deterministic validation
   ↓
Independent Claude review
   ↓
BLOCKED
   ↓
Architect-authorized remediation
   ↓
Revalidation + re-review
   ↓
FINAL PASS
~~~

At different stages, deterministic checks were green while the Reviewer still rejected the result for defects the structural tests did not cover.

That is the behavior this project is designed to make possible:

> **A green test suite is evidence, not automatic permission to ship.**

Evidence:

- experiments/four-agent-001/
- START_HERE.md
- docs/R1-CLEANROOM.md

---

## How MCP fits into the architecture

There is no hidden direct network connection between ChatGPT and Claude.

The tested path is:

~~~text
ChatGPT web session
      │
      │ MCP
      ▼
Desktop Commander
      │
      ├── local workspace
      ├── Codex CLI
      └── Claude Code CLI
~~~

Desktop Commander acts as an authorized bridge to the local computer.

ChatGPT can use that bridge to inspect files, invoke authenticated local development agents, read their outputs, resume the correct session, run checks and decide the next legal action.

MCP is the integration layer. The engineering value comes from the **workflow, contracts, permissions, state and evidence built around those integrations**.

---

## Client-oriented use cases

| Use case | Possible role split |
|---|---|
| Web product delivery | Architect → implementation → frontend → independent QA |
| Legacy modernization | Analysis → migration implementer → test gate → reviewer |
| Refactoring | Architect → Codex refactor → static/test gates → reviewer |
| Documentation-heavy systems | Requirements → implementation → documentation reviewer |
| Secure automation | Planner → restricted executor → policy gate → auditor |
| Design-system implementation | Architect → frontend implementer → visual/accessibility reviewer |
| DevOps change | Planner → infrastructure implementer → deterministic checks → reviewer |

For a trivial one-file edit, this architecture would usually be unnecessary overhead.

---

## What this project does not claim

Jett Agent Link does not claim that:

- four agents are always better than one;
- the workflow is fully autonomous in its current hosted mode;
- AI review eliminates the need for human judgment;
- passing a validator proves correctness;
- the project is a production-ready enterprise orchestration platform today;
- it is the first multi-agent system.

The project demonstrates a reproducible engineering pattern and is evolving toward a deterministic local runtime.

---

## Current status

### R1 — Reproducible four-agent workflow

**PASS**

Verified:

- fresh workspace;
- isolated Codex session;
- isolated Claude Frontend session;
- separate Claude Reviewer session;
- deterministic validation;
- BLOCKED → remediation → PASS loop;
- public unauthenticated repository clone;
- clean-room reproduction.

Still valuable as future external evidence:

- second physical machine reproduction;
- independent third-party reproduction.

### R2 — Deterministic multi-agent runtime

R2 moves orchestration from prompt interpretation into an explicit local runtime.

#### I0 — Core deterministic engine

**PASS · CLOSED · 2026-12-04**

I0 includes:

- canonical scenario compilation;
- deterministic state replay;
- append-only SHA-256-chained journal;
- single-writer run locking;
- artifact ownership and revision basics;
- idempotency boundaries;
- bounded review cycles;
- fail-closed validation;
- deterministic fake adapter;
- **27/27 final tests PASS**;
- independent adversarial Claude review PASS.

Accepted milestone:

- I0_FINAL_ACCEPTANCE.md
- I0_IMPLEMENTATION_REPORT.md

Next authorized milestone: **I1 — Failure semantics**.

Real Claude/Codex provider adapters remain an **I2** concern.

---

## Reproduce the four-agent proof

Requirements:

- Node.js 20+
- Git
- Codex CLI installed and authenticated
- Claude Code installed and authenticated
- Desktop Commander connected to ChatGPT, or an equivalent authorized local-computer bridge

Quick check:

~~~powershell
node jal.mjs doctor
~~~

For the shortest clean-room reproduction path, start with:

**START_HERE.md**

The workflow is designed so the user does not manually copy and paste messages between agents.

---

## Technical architecture

The long-term runtime separates roles from providers.

~~~text
CLI / External Host
        │
        ▼
Run Coordinator
        │
        ├── Scenario Compiler
        ├── State Machine
        ├── Turn Manager
        ├── Gate Engine
        ├── Artifact Auditor
        ├── Session Registry
        └── Evidence Journal
                │
                ├── Codex CLI adapter
                ├── Claude Code adapter
                ├── external-host adapter
                └── future providers
~~~

Detailed design:

- docs/R2-ARCHITECTURE.md
- docs/R2-PROTOCOL.md
- docs/R2-SCENARIO-SPEC.md
- docs/R2-RECOVERY.md
- docs/R2-DESIGN-GATE.md

---

## For decision-makers

If you are evaluating this idea for a team, the important question is not:

> “How many AI agents can we run?”

It is:

> **“Which parts of our delivery process can be delegated while preserving control, evidence, permissions and an independent ability to reject bad work?”**

See docs/CLIENT-OVERVIEW.md for the non-implementation-focused explanation.

---

## Project principles

- **Governed autonomy over unrestricted autonomy**
- **Evidence over self-reported confidence**
- **Independent review over self-approval**
- **Least privilege over universal tool access**
- **Explicit state over hidden conversational state**
- **Fail closed over silent recovery**
- **Human authority over autonomous escalation**

---

## Repository map

~~~text
jett-agent-link/
├── jal.mjs
├── START_HERE.md
├── experiments/
├── scenarios/
├── src/r2/
├── test/r2/
├── docs/
│   ├── CLIENT-OVERVIEW.md
│   ├── CONTENT-KIT-ES.md
│   ├── R1-CLEANROOM.md
│   ├── R2-ARCHITECTURE.md
│   ├── R2-PROTOCOL.md
│   ├── R2-SCENARIO-SPEC.md
│   └── R2-RECOVERY.md
└── I0_FINAL_ACCEPTANCE.md
~~~

---

<div align="center">

### Jett Agent Link

**AI agents are more useful when they are given roles, boundaries, evidence and accountability.**

</div>
