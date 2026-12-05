# Jett Agent Link — Client Overview

## Executive summary

Jett Agent Link is an experimental architecture for coordinating multiple AI development agents as a governed software-delivery team.

Instead of giving one AI assistant a broad instruction and trusting it to design, implement and approve its own work, the workflow separates responsibilities between specialized roles and introduces explicit validation and review gates.

A typical flow can look like:

~~~text
Human objective
   ↓
AI Architect
   ↓
Technical Implementer
   ↓
Frontend / Specialist Implementer
   ↓
Automated validation
   ↓
Independent AI Reviewer
   ↓
PASS or BLOCKED
   ↓
Human-governed acceptance
~~~

The agents interact with an authorized local workspace through MCP-compatible tooling. In the tested implementation, ChatGPT used Desktop Commander to work with local Codex and Claude Code sessions.

---

## What business problem does this address?

Organizations adopting AI-assisted development quickly encounter a governance problem:

**How do we delegate more work to AI without also delegating uncontrolled authority?**

A single assistant can produce code quickly, but speed alone does not answer:

- Who reviews the implementation?
- Which agent is allowed to change which files?
- How do we know what changed?
- What happens when tests pass but the product is still wrong?
- How are retries bounded?
- Can the workflow recover safely after interrupted execution?
- Who decides that a result is acceptable?
- Can we reproduce the process later?

Jett Agent Link treats these as system-design questions rather than prompt-writing questions.

---

## Why multiple roles?

Multiple agents are not inherently superior.

The advantage appears when responsibilities genuinely conflict.

For example:

- the Implementer is optimized to complete the requested work;
- the Reviewer is optimized to find reasons the work should not be accepted;
- the Architect owns requirements and final scope;
- deterministic validators test properties that should not depend on model judgment.

This creates a stronger decision process than asking the same context to build and approve its own output.

---

## Why MCP?

MCP provides a structured way for an AI host to access external tools and authorized resources.

In this architecture it can serve as the bridge between:

- the controlling AI workspace;
- local files;
- development CLIs;
- test commands;
- browsers or visual inspection tools;
- future internal systems.

MCP is not the product by itself.

The value comes from combining tool access with:

- role boundaries;
- permissions;
- state transitions;
- artifact ownership;
- validation gates;
- evidence;
- review authority.

---

## What was demonstrated?

A four-role proof was executed with:

1. **ChatGPT Architect**
2. **Codex Technical Implementer**
3. **Claude Code Frontend Implementer**
4. **Claude Independent Reviewer**

The workflow produced a real web artifact.

More importantly, the Reviewer blocked delivery multiple times despite deterministic tests passing.

The Architect authorized targeted remediation, the implementation was revised, tests were rerun, and the result was reviewed again before final acceptance.

That demonstrates a key design principle:

> A successful automated check is one source of evidence, not unconditional permission to ship.

---

## Where could this be useful?

### Software delivery
Separate architecture, implementation, validation and review.

### Legacy-system modernization
Give one agent migration responsibility while independent gates verify compatibility and another reviewer audits risk.

### Regulated or high-governance environments
Use explicit permissions, artifact histories and human approval boundaries around delegated execution.

### DevOps and infrastructure change
Separate planning, execution, deterministic infrastructure checks and post-change review.

### Large refactors
Allow an implementation agent to modify a controlled scope while another agent reviews architecture and regression evidence.

### Design-system implementation
Separate design interpretation, frontend production, automated accessibility checks and independent visual review.

---

## What are the expected benefits?

Potential benefits include:

- less manual coordination between AI tools;
- clearer ownership of tasks and artifacts;
- reproducible handoffs;
- reduced self-review bias;
- automatic evidence collection;
- controlled remediation loops;
- bounded retries;
- more granular permissions;
- stronger auditability;
- the ability to mix AI providers according to their strengths.

These are architectural benefits. They do not guarantee that every multi-agent workflow will be cheaper, faster or more accurate.

---

## When should this NOT be used?

The architecture adds coordination cost.

It is usually unnecessary for:

- trivial edits;
- short questions;
- tasks with no meaningful review boundary;
- workflows where one deterministic script already solves the problem;
- situations where the orchestration overhead exceeds the value of delegation.

A useful principle is:

> **Use the smallest system that can safely complete the job.**

---

## Human role

The intended model is not “AI replaces the engineering team”.

The human remains responsible for:

- business objectives;
- acceptable risk;
- authority boundaries;
- production decisions;
- escalation;
- accountability.

The system is designed to let humans delegate more execution without giving up governance.

---

## Current maturity

Jett Agent Link is an engineering project and proof platform, not a finished enterprise product.

Current evidence includes:

- reproducible four-agent workflow;
- independent reviewer sessions;
- deterministic validation;
- clean-room reproduction;
- accepted R2 I0 deterministic core;
- 27/27 final I0 tests;
- append-only hash-chained evidence journal;
- fail-closed state and locking behavior under the tested model.

Still under development:

- full runtime coordinator;
- production provider adapters;
- complete recovery semantics;
- broader external reproduction;
- operational observability;
- enterprise deployment controls.

---

## The product thesis

> **AI-assisted engineering becomes more trustworthy when agents operate inside a governed system with explicit roles, tool boundaries, evidence and independent review.**

Jett Agent Link is an exploration of that system.
