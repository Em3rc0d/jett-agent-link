import { hashValue, jsonClone } from './canonical.mjs';
import { ScenarioValidationError } from './errors.mjs';

const STEP_KINDS = new Set(['agent_turn', 'command_gate', 'decision', 'accept', 'external_input']);
const OUTCOMES = new Set(['COMPLETED', 'PASS', 'BLOCKED', 'ERROR', 'AUTHORIZED', 'REJECTED']);
const TERMINALS = new Set(['$recover', '$failed']);

function fail(message, details) {
  throw new ScenarioValidationError('INVALID_SCENARIO', message, details);
}

function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(`${label} must be an object`);
}

function strings(value, label) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) fail(`${label} must be an array of strings`);
}

function deepFreeze(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value)) deepFreeze(child, seen);
  return Object.freeze(value);
}

function canonicalArtifactPath(value, id) {
  if (typeof value !== 'string' || !value || /[\u0000-\u001f:]/.test(value) || /^[\\/]/.test(value) || /^[A-Za-z]:/.test(value)) {
    fail(`artifact ${id} must have a portable workspace-relative path`);
  }
  const parts = value.replaceAll('\\', '/').split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) fail(`artifact ${id} must have a canonical workspace-relative path`);
  return parts.join('/');
}

function cyclicBackEdges(steps) {
  const byId = new Map(steps.map((step) => [step.id, step]));
  const visiting = new Set();
  const visited = new Set();
  const backEdges = [];
  function visit(id) {
    if (visited.has(id) || !byId.has(id)) return;
    visiting.add(id);
    for (const [outcome, target] of Object.entries(byId.get(id).on ?? {})) {
      if (target.startsWith('$')) continue;
      if (visiting.has(target)) backEdges.push({ from: id, outcome, to: target });
      else visit(target);
    }
    visiting.delete(id);
    visited.add(id);
  }
  for (const step of steps) visit(step.id);
  return backEdges;
}

export function compileScenario(source, adapterCapabilities = {}) {
  try { source = jsonClone(source, 'scenario'); }
  catch (error) { fail(`scenario must be JSON-pure: ${error.message}`); }
  object(source, 'scenario');
  if (source.schema_version !== '0.2') fail('schema_version must be 0.2');
  if (typeof source.id !== 'string' || !source.id) fail('id must be a non-empty string');
  if (!['hosted', 'autonomous'].includes(source.mode)) fail('mode must be hosted or autonomous');
  object(source.roles, 'roles');
  object(source.artifacts, 'artifacts');
  if (!Array.isArray(source.steps) || source.steps.length === 0) fail('steps must be a non-empty array');

  const roleIds = new Set(Object.keys(source.roles));
  for (const [id, role] of Object.entries(source.roles)) {
    object(role, `role ${id}`);
    if (typeof role.adapter !== 'string' || !role.adapter) fail(`role ${id} must declare an adapter`);
    if (source.mode === 'autonomous' && role.adapter === 'external-host') fail(`autonomous role ${id} cannot use external-host`);
    if (role.isolated_from !== undefined) {
      strings(role.isolated_from, `role ${id}.isolated_from`);
      for (const other of role.isolated_from) if (!roleIds.has(other)) fail(`role ${id} is isolated from unknown role ${other}`);
    }
    const available = adapterCapabilities[role.adapter];
    if (!Array.isArray(available)) fail(`capability evidence is unavailable for adapter ${role.adapter}`);
    if (role.capabilities) {
      strings(role.capabilities, `role ${id}.capabilities`);
      for (const capability of role.capabilities) {
        if (!available.includes(capability)) fail(`adapter ${role.adapter} lacks capability ${capability}`);
      }
    }
  }

  const artifactIds = new Set(Object.keys(source.artifacts));
  const paths = new Set();
  for (const [id, artifact] of Object.entries(source.artifacts)) {
    object(artifact, `artifact ${id}`);
    if (!roleIds.has(artifact.owner)) fail(`artifact ${id} has unknown owner ${artifact.owner}`);
    const normalized = canonicalArtifactPath(artifact.path, id);
    const comparisonKey = normalized.toLowerCase();
    if (paths.has(comparisonKey)) fail(`duplicate artifact path ${normalized}`);
    paths.add(comparisonKey);
    artifact.path = normalized;
  }

  const stepIds = new Set();
  for (const step of source.steps) {
    object(step, 'step');
    if (typeof step.id !== 'string' || !step.id || stepIds.has(step.id)) fail(`duplicate or invalid step id ${step.id}`);
    stepIds.add(step.id);
  }
  for (const step of source.steps) {
    if (!STEP_KINDS.has(step.kind)) fail(`unknown step kind ${step.kind}`);
    if (step.kind === 'external_input' && source.mode !== 'hosted') fail(`external_input step ${step.id} requires hosted mode`);
    if (['agent_turn', 'decision', 'external_input'].includes(step.kind) && !roleIds.has(step.role)) fail(`step ${step.id} has unknown role ${step.role}`);
    for (const field of ['reads', 'writes']) {
      if (step[field] === undefined) continue;
      strings(step[field], `step ${step.id}.${field}`);
      for (const artifactId of step[field]) if (!artifactIds.has(artifactId)) fail(`step ${step.id} references unknown artifact ${artifactId}`);
    }
    for (const artifactId of step.writes ?? []) {
      if (source.artifacts[artifactId].owner !== step.role) fail(`step ${step.id} cannot write artifact ${artifactId} owned by ${source.artifacts[artifactId].owner}`);
    }
    if (step.kind === 'command_gate') {
      if (!step.command || !Array.isArray(step.command.argv) || step.command.argv.length === 0 || step.command.argv.some((arg) => typeof arg !== 'string')) {
        fail(`command_gate ${step.id} must use a non-empty argv array`);
      }
    }
    object(step.on ?? {}, `step ${step.id}.on`);
    for (const [outcome, target] of Object.entries(step.on ?? {})) {
      if (!OUTCOMES.has(outcome)) fail(`step ${step.id} has invalid outcome ${outcome}`);
      if (typeof target !== 'string' || (!stepIds.has(target) && !TERMINALS.has(target))) fail(`step ${step.id} targets unknown state ${target}`);
    }
  }

  if (source.acceptance?.required_artifacts) {
    strings(source.acceptance.required_artifacts, 'acceptance.required_artifacts');
    for (const id of source.acceptance.required_artifacts) if (!artifactIds.has(id)) fail(`acceptance references unknown artifact ${id}`);
  }
  const firstStep = source.steps[0].id;
  const reachable = new Set();
  const queue = [firstStep];
  const byId = new Map(source.steps.map((step) => [step.id, step]));
  while (queue.length) {
    const id = queue.shift();
    if (reachable.has(id) || !byId.has(id)) continue;
    reachable.add(id);
    for (const target of Object.values(byId.get(id).on ?? {})) if (!target.startsWith('$')) queue.push(target);
  }
  const acceptanceSteps = source.steps.filter((step) => step.kind === 'accept');
  if (acceptanceSteps.length === 0 || !acceptanceSteps.some((step) => reachable.has(step.id))) fail('an accept step must be reachable from the first step');
  const backEdges = cyclicBackEdges(source.steps);
  const invalidBackEdge = backEdges.find((edge) => edge.outcome !== 'BLOCKED');
  if (invalidBackEdge) {
    fail(`cyclic back-edge ${invalidBackEdge.from} --${invalidBackEdge.outcome}--> ${invalidBackEdge.to} must use BLOCKED`);
  }
  if (backEdges.length && !(Number.isInteger(source.limits?.max_review_cycles) && source.limits.max_review_cycles > 0)) {
    fail('BLOCKED remediation cycles require a positive max_review_cycles limit');
  }

  const normalized = source;
  return deepFreeze({
    ...normalized,
    first_step: firstStep,
    scenario_hash: hashValue(normalized),
    steps_by_id: Object.fromEntries(normalized.steps.map((step) => [step.id, step])),
  });
}
