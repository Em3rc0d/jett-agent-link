import { deepClone, sha256, stableStringify } from './canonical.mjs';

const STEP_KINDS = new Set(['agent_turn', 'command_gate', 'decision', 'accept', 'external_input']);
const SPECIAL_TARGETS = new Set(['$recover', '$failed']);

function assert(condition, message) {
  if (!condition) throw new Error('Scenario invalid: ' + message);
}

function detectCycle(start, stepById) {
  const visiting = new Set();
  const visited = new Set();
  let found = false;

  function walk(id) {
    if (!id || SPECIAL_TARGETS.has(id) || found) return;
    if (visiting.has(id)) {
      found = true;
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const step = stepById[id];
    for (const target of Object.values(step?.on ?? {})) walk(target);
    visiting.delete(id);
    visited.add(id);
  }

  walk(start);
  return found;
}

function acceptanceReachable(start, stepById) {
  const seen = new Set();
  const queue = [start];
  while (queue.length) {
    const id = queue.shift();
    if (!id || seen.has(id) || SPECIAL_TARGETS.has(id)) continue;
    seen.add(id);
    const step = stepById[id];
    if (!step) continue;
    if (step.kind === 'accept') return true;
    for (const target of Object.values(step.on ?? {})) queue.push(target);
  }
  return false;
}

export function compileScenario(input) {
  const scenario = deepClone(input);
  assert(scenario.schema_version === '0.2', 'schema_version must be "0.2"');
  assert(typeof scenario.id === 'string' && scenario.id.length > 0, 'id is required');
  assert(['hosted', 'autonomous'].includes(scenario.mode), 'mode must be hosted or autonomous');
  assert(scenario.roles && typeof scenario.roles === 'object', 'roles are required');
  assert(scenario.artifacts && typeof scenario.artifacts === 'object', 'artifacts are required');
  assert(Array.isArray(scenario.steps) && scenario.steps.length > 0, 'steps are required');

  const roleIds = new Set(Object.keys(scenario.roles));
  const artifactIds = new Set(Object.keys(scenario.artifacts));
  assert(roleIds.size > 0, 'at least one role is required');

  if (scenario.mode === 'autonomous') {
    for (const [roleId, role] of Object.entries(scenario.roles)) {
      assert(role.adapter !== 'external-host', 'autonomous mode cannot use external-host role ' + roleId);
    }
  }

  const paths = new Set();
  for (const [artifactId, artifact] of Object.entries(scenario.artifacts)) {
    assert(typeof artifact.path === 'string' && artifact.path.length > 0, 'artifact ' + artifactId + ' needs path');
    assert(roleIds.has(artifact.owner), 'artifact ' + artifactId + ' has unknown owner');
    assert(!paths.has(artifact.path), 'duplicate artifact path ' + artifact.path);
    paths.add(artifact.path);
  }

  const stepById = {};
  for (const step of scenario.steps) {
    assert(typeof step.id === 'string' && step.id.length > 0, 'step id is required');
    assert(!stepById[step.id], 'duplicate step id ' + step.id);
    assert(STEP_KINDS.has(step.kind), 'unknown step kind ' + step.kind);

    if (['agent_turn', 'decision'].includes(step.kind)) {
      assert(roleIds.has(step.role), 'step ' + step.id + ' has unknown role');
    }

    for (const artifactId of [...(step.reads ?? []), ...(step.writes ?? [])]) {
      assert(artifactIds.has(artifactId), 'step ' + step.id + ' references unknown artifact ' + artifactId);
    }

    for (const artifactId of step.writes ?? []) {
      const owner = scenario.artifacts[artifactId].owner;
      assert(owner === step.role, 'step ' + step.id + ' cannot write artifact owned by ' + owner);
    }

    if (step.kind === 'command_gate') {
      assert(Array.isArray(step.command?.argv) && step.command.argv.length > 0, 'command_gate ' + step.id + ' needs argv');
      assert(step.command.argv.every((x) => typeof x === 'string'), 'command argv must contain strings');
    }

    stepById[step.id] = step;
  }

  for (const step of scenario.steps) {
    for (const target of Object.values(step.on ?? {})) {
      assert(SPECIAL_TARGETS.has(target) || Boolean(stepById[target]), 'step ' + step.id + ' targets missing step ' + target);
    }
  }

  const startStep = scenario.steps[0].id;
  assert(acceptanceReachable(startStep, stepById), 'accept state is unreachable');

  if (detectCycle(startStep, stepById)) {
    assert(Number.isInteger(scenario.limits?.max_review_cycles) && scenario.limits.max_review_cycles > 0,
      'cyclic scenarios require positive limits.max_review_cycles');
  }

  const compiled = {
    ...scenario,
    start_step: startStep,
    scenario_hash: sha256(stableStringify(scenario)),
    step_by_id: stepById,
  };
  return compiled;
}