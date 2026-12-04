import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { compileScenario } from '../../src/r2/scenario-compiler.mjs';
import { EventJournal } from '../../src/r2/journal.mjs';
import { RunLock } from '../../src/r2/run-lock.mjs';
import { DeterministicRuntime } from '../../src/r2/runtime.mjs';
import { FakeDeterministicAdapter } from '../../src/r2/adapters/fake.mjs';

function tempRoot(name) {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'jal-' + name + '-'));
}

function baseScenario() {
  return {
    schema_version: '0.2',
    id: 'i0-proof',
    mode: 'autonomous',
    limits: {
      max_review_cycles: 2,
      max_infrastructure_retries: 1,
      turn_timeout_ms: 1000,
    },
    roles: {
      developer: { adapter: 'fake', fresh: true },
      reviewer: { adapter: 'fake', fresh: true, isolated_from: ['developer'] },
    },
    artifacts: {
      brief: { path: 'BRIEF.md', owner: 'developer', seed: true },
      handoff: { path: 'HANDOFF.md', owner: 'developer' },
      review: { path: 'REVIEW.md', owner: 'reviewer' },
    },
    steps: [
      {
        id: 'develop',
        kind: 'agent_turn',
        role: 'developer',
        reads: ['brief'],
        writes: ['handoff'],
        on: { COMPLETED: 'review' },
      },
      {
        id: 'review',
        kind: 'agent_turn',
        role: 'reviewer',
        reads: ['brief', 'handoff'],
        writes: ['review'],
        on: { PASS: 'accept', BLOCKED: '$failed' },
      },
      {
        id: 'accept',
        kind: 'accept',
      },
    ],
    acceptance: {
      required_artifacts: ['brief', 'handoff', 'review'],
    },
  };
}

test('scenario compiler closes references and rejects invalid ownership', () => {
  const compiled = compileScenario(baseScenario());
  assert.equal(compiled.start_step, 'develop');
  assert.equal(compiled.step_by_id.review.role, 'reviewer');
  assert.match(compiled.scenario_hash, /^[a-f0-9]{64}$/);

  const invalid = baseScenario();
  invalid.steps[0].writes = ['review'];
  assert.throws(() => compileScenario(invalid), /cannot write artifact owned by reviewer/);
});

test('autonomous scenario rejects external-host roles', () => {
  const scenario = baseScenario();
  scenario.roles.developer.adapter = 'external-host';
  assert.throws(() => compileScenario(scenario), /autonomous mode cannot use external-host/);
});

test('run lock enforces one writer and supports clean release', () => {
  const root = tempRoot('lock');
  const lockPath = path.join(root, 'run.lock');
  const first = new RunLock(lockPath);
  const second = new RunLock(lockPath);

  first.acquire();
  assert.throws(() => second.acquire(), /Run lock already held/);
  first.release();

  second.acquire();
  assert.equal(fs.existsSync(lockPath), true);
  second.release();
  assert.equal(fs.existsSync(lockPath), false);
});

test('I0 fake run completes and journal replay is deterministic', async () => {
  const root = tempRoot('runtime');
  const adapter = new FakeDeterministicAdapter({
    behaviors: {
      develop: {
        files: { 'HANDOFF.md': '# Handoff\nDeterministic fake output.\n' },
        result: {
          status: 'COMPLETED',
          summary: 'handoff created',
          artifacts: ['HANDOFF.md'],
        },
      },
      review: {
        files: { 'REVIEW.md': '# Review\nPASS\n' },
        result: {
          status: 'COMPLETED',
          verdict: 'PASS',
          blocking_findings: [],
          non_blocking_findings: [],
        },
      },
    },
  });

  let eventCounter = 0;
  let timeCounter = 0;
  const runtime = new DeterministicRuntime({
    rootDir: root,
    adapters: { fake: adapter },
    id: () => 'event-' + String(++eventCounter).padStart(4, '0'),
    now: () => new Date(1700000000000 + timeCounter++ * 1000).toISOString(),
  });

  const result = await runtime.run({
    scenario: baseScenario(),
    runId: 'run-i0-pass',
    seedArtifacts: { brief: '# Brief\nI0 proof\n' },
  });

  assert.equal(result.state.run_status, 'COMPLETED');
  assert.equal(result.state.final_verdict, 'PASS');
  assert.deepEqual(result.state.completed_steps, ['develop', 'review']);
  assert.equal(result.manifest.brief.revision, 1);
  assert.equal(result.manifest.handoff.revision, 1);
  assert.equal(result.manifest.review.revision, 1);
  assert.match(result.manifest.handoff.sha256, /^[a-f0-9]{64}$/);

  const journalPath = path.join(result.run_dir, 'journal.jsonl');
  const journal = new EventJournal(journalPath);
  const replayA = journal.replay();
  const replayB = journal.replay();
  const cachedState = JSON.parse(fs.readFileSync(path.join(result.run_dir, 'state.json'), 'utf8'));

  assert.deepEqual(replayA, replayB);
  assert.deepEqual(replayA, cachedState);
  assert.deepEqual(replayA, result.state);

  const events = journal.readAll();
  assert.deepEqual(events.map((event) => event.seq), Array.from({ length: events.length }, (_, i) => i + 1));
  assert.equal(events.at(-1).type, 'RUN_COMPLETED');

  fs.writeFileSync(path.join(result.run_dir, 'state.json'), '{"corrupt":true}');
  assert.deepEqual(journal.replay(), result.state, 'journal must remain authoritative over state cache');
});

test('artifact policy fails closed on unauthorized mutation', async () => {
  const root = tempRoot('policy');
  const adapter = new FakeDeterministicAdapter({
    behaviors: {
      develop: {
        files: {
          'HANDOFF.md': '# Allowed\n',
          'INTRUDER.txt': 'not declared',
        },
        result: { status: 'COMPLETED', artifacts: ['HANDOFF.md'] },
      },
    },
  });

  const runtime = new DeterministicRuntime({
    rootDir: root,
    adapters: { fake: adapter },
  });

  const result = await runtime.run({
    scenario: baseScenario(),
    runId: 'run-policy-fail',
    seedArtifacts: { brief: '# Brief\n' },
  });

  assert.equal(result.state.run_status, 'FAILED');
  const eventTypes = result.events.map((event) => event.type);
  assert.ok(eventTypes.includes('ARTIFACT_POLICY_ERROR'));
  assert.ok(eventTypes.includes('GATE_ERROR'));
  assert.equal(eventTypes.includes('TURN_COMMITTED'), false);
});

test('journal hash-chain rejects tampering', async () => {
  const root = tempRoot('journal');
  const file = path.join(root, 'journal.jsonl');
  let n = 0;
  const journal = new EventJournal(file, {
    id: () => 'e-' + ++n,
    now: () => '2026-12-04T00:00:00.000Z',
  });
  journal.append({ run_id: 'r', type: 'RUN_CREATED', payload: {} });
  journal.append({ run_id: 'r', type: 'RUN_STARTED', payload: { step_id: 'x' } });

  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const second = JSON.parse(lines[1]);
  second.payload.step_id = 'tampered';
  lines[1] = JSON.stringify(second);
  fs.writeFileSync(file, lines.join('\n') + '\n');

  assert.throws(() => new EventJournal(file), /Journal hash mismatch/);
});
