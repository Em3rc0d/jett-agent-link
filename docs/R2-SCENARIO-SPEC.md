# R2 Scenario Specification v0.2 — Design

Status: DESIGN

## Canonical format

R2 scenarios use JSON.

Reasons:

- built into the Node.js runtime;
- deterministic parser behavior;
- no YAML loader dependency;
- straightforward hashing;
- straightforward schema validation;
- easier public evidence reproduction.

A future YAML syntax may compile into the same JSON model but is not canonical in v0.2.

## Top-level shape

```json
{
  "schema_version": "0.2",
  "id": "four-agent-001",
  "description": "...",
  "mode": "hosted",
  "limits": {},
  "roles": {},
  "artifacts": {},
  "steps": [],
  "acceptance": {}
}
```

## Mode

Allowed:

```text
hosted
autonomous
```

`hosted` permits one or more external-host roles.

`autonomous` is rejected at compile time if any required role uses external-host.

## Roles

Example:

```json
{
  "architect": {
    "adapter": "external-host",
    "fresh": true,
    "capabilities": ["decision", "acceptance"]
  },
  "developer": {
    "adapter": "codex-cli",
    "fresh": true,
    "capabilities": ["filesystem-write"]
  },
  "frontend": {
    "adapter": "claude-code",
    "fresh": true,
    "capabilities": ["filesystem-write"]
  },
  "reviewer": {
    "adapter": "claude-code",
    "fresh": true,
    "isolated_from": ["frontend"],
    "capabilities": ["filesystem-read", "command-exec"]
  }
}
```

## Artifact declarations

```json
{
  "brief": {
    "path": "BRIEF.md",
    "owner": "architect",
    "seed": true
  },
  "codex_handoff": {
    "path": "CODEX_HANDOFF.md",
    "owner": "developer"
  },
  "validator": {
    "path": "validate.mjs",
    "owner": "developer"
  },
  "html": {
    "path": "index.html",
    "owner": "frontend"
  },
  "frontend_handoff": {
    "path": "FRONTEND_HANDOFF.md",
    "owner": "frontend"
  },
  "review": {
    "path": "REVIEW_REPORT.md",
    "owner": "reviewer"
  },
  "architect_decision": {
    "path": "ARCHITECT_DECISION.md",
    "owner": "architect",
    "optional": true
  }
}
```

One canonical owner per artifact in v0.2.

A different role may consume an artifact but may not mutate it unless the scenario declares a revision step owned by the original owner.

## Step types

R2 v0.2 supports only typed step kinds.

### agent_turn

Invokes a role adapter.

```json
{
  "id": "developer_handoff",
  "kind": "agent_turn",
  "role": "developer",
  "reads": ["brief"],
  "writes": ["codex_handoff", "validator"],
  "result_schema": "handoff",
  "on": {
    "COMPLETED": "frontend_implementation",
    "ERROR": "$recover"
  }
}
```

### command_gate

Runs a declared command without an agent.

```json
{
  "id": "validate",
  "kind": "command_gate",
  "command": {
    "argv": ["node", "validate.mjs"],
    "cwd": "$workspace"
  },
  "expect": {
    "exit_code": 0,
    "stdout_contains": "VALIDATION PASS"
  },
  "on": {
    "PASS": "review",
    "ERROR": "$recover"
  }
}
```

Shell command strings are not allowed in the canonical scenario model. Commands are argv arrays.

### decision

Invokes a decision-owning role.

Used after BLOCKED.

### accept

Final runtime gate that verifies required prior gates and artifacts.

### external_input

Explicit hosted-mode pause point.

It cannot exist in autonomous mode.

## Transition tokens

Step transition keys are typed:

```text
COMPLETED
PASS
BLOCKED
ERROR
AUTHORIZED
REJECTED
```

Transitions cannot be generated dynamically by agent text.

## Limits

Example:

```json
{
  "max_review_cycles": 3,
  "max_infrastructure_retries": 1,
  "turn_timeout_ms": 180000
}
```

All loops must be bounded.

## Tool policies

A role may declare adapter-specific policy separately from semantic workflow.

Example:

```json
{
  "tool_policy": {
    "filesystem": "workspace",
    "network": "deny",
    "allowed_tools": ["Read", "Write", "Edit"]
  }
}
```

Scenario compiler verifies that the adapter can enforce or at least audibly inspect the requested policy.

If a policy requirement cannot be enforced by the selected adapter, preflight fails unless the scenario explicitly marks that control as post-audit only.

## FOUR-AGENT-001 draft scenario

```json
{
  "schema_version": "0.2",
  "id": "four-agent-001",
  "mode": "hosted",
  "limits": {
    "max_review_cycles": 3,
    "max_infrastructure_retries": 1,
    "turn_timeout_ms": 180000
  },
  "roles": {
    "architect": {
      "adapter": "external-host",
      "fresh": true
    },
    "developer": {
      "adapter": "codex-cli",
      "fresh": true
    },
    "frontend": {
      "adapter": "claude-code",
      "fresh": true
    },
    "reviewer": {
      "adapter": "claude-code",
      "fresh": true,
      "isolated_from": ["frontend"]
    }
  },
  "artifacts": {
    "brief": {
      "path": "BRIEF.md",
      "owner": "architect",
      "seed": true
    },
    "codex_handoff": {
      "path": "CODEX_HANDOFF.md",
      "owner": "developer"
    },
    "validator": {
      "path": "validate.mjs",
      "owner": "developer"
    },
    "html": {
      "path": "index.html",
      "owner": "frontend"
    },
    "frontend_handoff": {
      "path": "FRONTEND_HANDOFF.md",
      "owner": "frontend"
    },
    "review": {
      "path": "REVIEW_REPORT.md",
      "owner": "reviewer"
    },
    "decision": {
      "path": "ARCHITECT_DECISION.md",
      "owner": "architect",
      "optional": true
    }
  },
  "steps": [
    {
      "id": "developer_handoff",
      "kind": "agent_turn",
      "role": "developer",
      "reads": ["brief"],
      "writes": ["codex_handoff", "validator"],
      "on": {
        "COMPLETED": "frontend_implementation",
        "ERROR": "$recover"
      }
    },
    {
      "id": "frontend_implementation",
      "kind": "agent_turn",
      "role": "frontend",
      "reads": ["brief", "codex_handoff"],
      "writes": ["html", "frontend_handoff"],
      "on": {
        "COMPLETED": "validate",
        "ERROR": "$recover"
      }
    },
    {
      "id": "validate",
      "kind": "command_gate",
      "command": {
        "argv": ["node", "validate.mjs"],
        "cwd": "$workspace"
      },
      "expect": {
        "exit_code": 0,
        "stdout_contains": "VALIDATION PASS"
      },
      "on": {
        "PASS": "review",
        "ERROR": "$recover"
      }
    },
    {
      "id": "review",
      "kind": "agent_turn",
      "role": "reviewer",
      "reads": [
        "brief",
        "codex_handoff",
        "validator",
        "html",
        "frontend_handoff"
      ],
      "writes": ["review"],
      "result_schema": "review",
      "on": {
        "PASS": "accept",
        "BLOCKED": "architect_decision",
        "ERROR": "$recover"
      }
    },
    {
      "id": "architect_decision",
      "kind": "decision",
      "role": "architect",
      "reads": ["review"],
      "writes": ["decision"],
      "on": {
        "AUTHORIZED": "frontend_revision",
        "REJECTED": "$failed",
        "ERROR": "$recover"
      }
    },
    {
      "id": "frontend_revision",
      "kind": "agent_turn",
      "role": "frontend",
      "session": "resume",
      "reads": ["review", "decision", "html", "frontend_handoff"],
      "writes": ["html", "frontend_handoff"],
      "on": {
        "COMPLETED": "revalidate",
        "ERROR": "$recover"
      }
    },
    {
      "id": "revalidate",
      "kind": "command_gate",
      "command": {
        "argv": ["node", "validate.mjs"],
        "cwd": "$workspace"
      },
      "expect": {
        "exit_code": 0,
        "stdout_contains": "VALIDATION PASS"
      },
      "on": {
        "PASS": "rereview",
        "ERROR": "$recover"
      }
    },
    {
      "id": "rereview",
      "kind": "agent_turn",
      "role": "reviewer",
      "session": "resume",
      "reads": ["review", "decision", "html", "frontend_handoff"],
      "writes": ["review"],
      "result_schema": "review",
      "on": {
        "PASS": "accept",
        "BLOCKED": "architect_decision",
        "ERROR": "$recover"
      }
    },
    {
      "id": "accept",
      "kind": "accept"
    }
  ],
  "acceptance": {
    "required_artifacts": [
      "brief",
      "codex_handoff",
      "validator",
      "html",
      "frontend_handoff",
      "review"
    ],
    "required_gate_states": {
      "validate": "PASS",
      "review_or_rereview": "PASS"
    }
  }
}
```

The example is design documentation, not yet an executable schema.

## Compiler invariants

The compiler MUST prove before run start:

- every step ID is unique;
- every transition target resolves;
- every role exists;
- every artifact exists;
- every write is permitted for the role;
- isolated roles cannot share a session;
- every cycle has a declared hard limit;
- acceptance is reachable;
- autonomous mode contains no external-host role;
- command gates use argv arrays;
- required adapter capabilities are available.
