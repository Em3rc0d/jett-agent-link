import test from 'node:test';
import assert from 'node:assert/strict';
import { compileScenario, ScenarioValidationError } from '../../src/r2/index.mjs';
import { capabilityEvidence, scenario } from './helpers.mjs';

test('compiles the canonical I0 JSON subset deterministically', () => {
  const first = compileScenario(scenario(), capabilityEvidence);
  const second = compileScenario(scenario(), capabilityEvidence);
  assert.equal(first.scenario_hash, second.scenario_hash);
  assert.equal(first.first_step, 'build');
});

test('rejects unknown transitions, artifact owners, and command strings', () => {
  const unknown = scenario();
  unknown.steps[0].on.COMPLETED = 'missing';
  assert.throws(() => compileScenario(unknown, capabilityEvidence), ScenarioValidationError);
  const wrongOwner = scenario();
  wrongOwner.steps[0].writes = ['review'];
  assert.throws(() => compileScenario(wrongOwner, capabilityEvidence), /cannot write artifact/);
  const command = scenario({ steps: [{ id: 'gate', kind: 'command_gate', command: 'node x', on: { PASS: 'accept' } }, { id: 'accept', kind: 'accept', on: {} }] });
  assert.throws(() => compileScenario(command, capabilityEvidence), /argv array/);
});

test('rejects an unbounded cycle', () => {
  const cyclic = scenario();
  cyclic.steps[1].on.BLOCKED = 'build';
  assert.throws(() => compileScenario(cyclic, capabilityEvidence), /max_review_cycles/);
  cyclic.limits.max_review_cycles = 2;
  assert.doesNotThrow(() => compileScenario(cyclic, capabilityEvidence));
});

test('only bounded BLOCKED back-edges may form cycles', () => {
  for (const outcome of ['ERROR', 'REJECTED']) {
    const cyclic = scenario(); cyclic.limits.max_review_cycles = 2; cyclic.steps[1].on[outcome] = 'build';
    assert.throws(() => compileScenario(cyclic, capabilityEvidence), new RegExp(`--${outcome}-->.*must use BLOCKED`));
    const acyclic = scenario(); acyclic.steps[0].on[outcome] = '$failed';
    assert.doesNotThrow(() => compileScenario(acyclic, capabilityEvidence));
  }
  const bounded = scenario(); bounded.steps[1].on.BLOCKED = 'build'; bounded.limits.max_review_cycles = 1;
  assert.doesNotThrow(() => compileScenario(bounded, capabilityEvidence));
});

test('fails closed on missing or insufficient adapter capability evidence', () => {
  assert.throws(() => compileScenario(scenario()), /capability evidence is unavailable/);
  const required = scenario();
  required.roles.developer.capabilities = ['filesystem-write'];
  assert.throws(() => compileScenario(required, { fake: [] }), /lacks capability/);
  assert.doesNotThrow(() => compileScenario(required, capabilityEvidence));
});

test('rejects unknown kinds, roles, artifacts, autonomous external hosts, and unreachable acceptance', () => {
  const unknownKind = scenario(); unknownKind.steps[0].kind = 'script';
  assert.throws(() => compileScenario(unknownKind, capabilityEvidence), /unknown step kind/);
  const unknownRole = scenario(); unknownRole.steps[0].role = 'missing';
  assert.throws(() => compileScenario(unknownRole, capabilityEvidence), /unknown role/);
  const unknownArtifact = scenario(); unknownArtifact.steps[0].reads = ['missing'];
  assert.throws(() => compileScenario(unknownArtifact, capabilityEvidence), /unknown artifact/);
  const external = scenario(); external.roles.developer.adapter = 'external-host';
  assert.throws(() => compileScenario(external, { ...capabilityEvidence, 'external-host': [] }), /autonomous role/);
  const unreachable = scenario(); unreachable.steps[1].on = { BLOCKED: '$failed' };
  assert.throws(() => compileScenario(unreachable, capabilityEvidence), /accept step must be reachable/);
});

test('compiled scenarios are deeply frozen and reject non-JSON values', () => {
  const compiled = compileScenario(scenario(), capabilityEvidence);
  assert.throws(() => { compiled.steps_by_id.build.on.COMPLETED = 'accept'; }, TypeError);
  assert.throws(() => { compiled.roles.developer.adapter = 'other'; }, TypeError);
  assert.throws(() => { compiled.steps.push({}); }, TypeError);
  const undefinedValue = scenario(); undefinedValue.limits.extra = undefined;
  assert.throws(() => compileScenario(undefinedValue, capabilityEvidence), /JSON-pure/);
  const functionValue = scenario(); functionValue.limits.extra = () => true;
  assert.throws(() => compileScenario(functionValue, capabilityEvidence), ScenarioValidationError);
  const dateValue = scenario(); dateValue.limits.extra = new Date();
  assert.throws(() => compileScenario(dateValue, capabilityEvidence), /JSON-pure/);
});

test('artifact paths are canonical and host-independent', () => {
  for (const invalid of ['../x', './x', '/x', '\\server\\x', 'C:\\x', 'C:x', 'a//b', 'a/./b', 'x:ads']) {
    const input = scenario(); input.artifacts.output.path = invalid;
    assert.throws(() => compileScenario(input, capabilityEvidence), /workspace-relative path/);
  }
  const duplicate = scenario(); duplicate.artifacts.review.path = 'OUTPUT.TXT';
  assert.throws(() => compileScenario(duplicate, capabilityEvidence), /duplicate artifact path/);
  const normalized = scenario(); normalized.artifacts.output.path = 'dir\\output.txt';
  assert.equal(compileScenario(normalized, capabilityEvidence).artifacts.output.path, 'dir/output.txt');
});
