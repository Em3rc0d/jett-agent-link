import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { DeterministicRuntime } from '../../src/r2/runtime.mjs';
import { FakeDeterministicAdapter } from '../../src/r2/adapters/fake.mjs';
import { EventJournal } from '../../src/r2/journal.mjs';
import { snapshotWorkspace } from '../../src/r2/artifacts.mjs';
import { FAILURE_CLASS } from '../../src/r2/failure-semantics.mjs';

function tempRoot(name) {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'jal-i1-' + name + '-'));
}

function simpleScenario(overrides = {}) {
  return {
    schema_version: '0.2',
    id: overrides.id ?? 'i1-simple',
    mode: 'autonomous',
    limits: {
      max_review_cycles: 2,
      max_infrastructure_retries: overrides.maxRetries ?? 1,
      turn_timeout_ms: overrides.timeoutMs ?? 1000,
    },
    roles: {
      developer: { adapter: 'fake', fresh: true },
    },
    artifacts: {
      brief: { path: 'BRIEF.md', owner: 'developer', seed: true },
      output: { path: 'OUTPUT.md', owner: 'developer' },
    },
    steps: [
      {
        id: 'develop',
        kind: 'agent_turn',
        role: 'developer',
        reads: ['brief'],
        writes: ['output'],
        ...(overrides.step ?? {}),
        on: { COMPLETED: 'accept' },
      },
      { id: 'accept', kind: 'accept' },
    ],
    acceptance: {
      required_artifacts: ['brief', 'output'],
    },
  };
}

function resumeScenario() {
  return {
    schema_version: '0.2',
    id: 'i1-resume',
    mode: 'autonomous',
    limits: {
      max_review_cycles: 2,
      max_infrastructure_retries: 1,
      turn_timeout_ms: 1000,
    },
    roles: {
      developer: { adapter: 'fake', fresh: true },
    },
    artifacts: {
      brief: { path: 'BRIEF.md', owner: 'developer', seed: true },
      first: { path: 'FIRST.md', owner: 'developer' },
      second: { path: 'SECOND.md', owner: 'developer' },
    },
    steps: [
      {
        id: 'first',
        kind: 'agent_turn',
        role: 'developer',
        reads: ['brief'],
        writes: ['first'],
        on: { COMPLETED: 'second' },
      },
      {
        id: 'second',
        kind: 'agent_turn',
        role: 'developer',
        session: 'resume',
        reads: ['first'],
        writes: ['second'],
        on: { COMPLETED: 'accept' },
      },
      { id: 'accept', kind: 'accept' },
    ],
    acceptance: {
      required_artifacts: ['brief', 'first', 'second'],
    },
  };
}

function manualRun({ root, runId, scenario, files, append }) {
  const runDir = path.join(root, runId);
  const workspace = path.join(runDir, 'workspace');
  fs.mkdirSync(workspace, { recursive: true });
  fs.writeFileSync(path.join(runDir, 'scenario.json'), JSON.stringify(scenario, null, 2));
  for (const [relative, value] of Object.entries(files ?? {})) {
    const target = path.join(workspace, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, value, 'utf8');
  }
  const journal = new EventJournal(path.join(runDir, 'journal.jsonl'));
  append({ journal, workspace });
  return { runDir, workspace, journal };
}

test('idempotency forbids duplicate committed logical actions', () => {
  const root = tempRoot('idempotency');
  const journal = new EventJournal(path.join(root, 'journal.jsonl'));

  journal.append({
    run_id: 'run',
    type: 'TURN_COMMITTED',
    idempotency_key: 'same-key',
    payload: { turn_id: 't1', step_id: 'develop' },
  });

  assert.throws(() => journal.append({
    run_id: 'run',
    type: 'TURN_COMMITTED',
    idempotency_key: 'same-key',
    payload: { turn_id: 't2', step_id: 'develop' },
  }), /Duplicate committed idempotency key/);

  assert.equal(journal.readAll().length, 1);
});

test('clean side-effect-free infrastructure failure retries once and commits only the retry', async () => {
  const root = tempRoot('safe-retry');
  const adapter = new FakeDeterministicAdapter({
    behaviors: {
      develop: [
        { error_before_files: 'synthetic launch failure' },
        {
          files: { 'OUTPUT.md': '# retry success\n' },
          result: { status: 'COMPLETED', artifacts: ['OUTPUT.md'] },
        },
      ],
    },
  });

  const runtime = new DeterministicRuntime({
    rootDir: root,
    adapters: { fake: adapter },
  });

  const result = await runtime.run({
    scenario: simpleScenario(),
    runId: 'safe-retry',
    seedArtifacts: { brief: '# brief\n' },
  });

  assert.equal(result.state.run_status, 'COMPLETED');
  const starts = result.events.filter((event) => event.type === 'TURN_STARTED');
  const errors = result.events.filter((event) => event.type === 'TURN_ERROR');
  const commits = result.events.filter((event) => event.type === 'TURN_COMMITTED');

  assert.equal(starts.length, 2);
  assert.deepEqual(starts.map((event) => event.payload.attempt), [1, 2]);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].payload.failure_class, FAILURE_CLASS.CLEAN_INFRASTRUCTURE);
  assert.equal(commits.length, 1);
  assert.equal(commits[0].payload.attempt, 2);
  assert.notEqual(starts[0].idempotency_key, starts[1].idempotency_key);
  assert.equal(result.events.some((event) => event.type === 'RECOVERY_STARTED'), false);
});

test('resume-session infrastructure failure is never blindly retried', async () => {
  const root = tempRoot('resume-failure');
  const adapter = new FakeDeterministicAdapter({
    behaviors: {
      first: {
        files: { 'FIRST.md': '# first\n' },
        result: { status: 'COMPLETED', artifacts: ['FIRST.md'] },
      },
      second: {
        error_before_files: 'resume transport failed',
      },
    },
  });

  const runtime = new DeterministicRuntime({
    rootDir: root,
    adapters: { fake: adapter },
  });

  const result = await runtime.run({
    scenario: resumeScenario(),
    runId: 'resume-failure',
    seedArtifacts: { brief: '# brief\n' },
  });

  assert.equal(result.state.run_status, 'RECOVERING');
  const secondStarts = result.events.filter((event) =>
    event.type === 'TURN_STARTED' && event.payload.step_id === 'second'
  );
  assert.equal(secondStarts.length, 1);
  const recovery = result.events.find((event) =>
    event.type === 'RECOVERY_STARTED' && event.payload.step_id === 'second'
  );
  assert.equal(recovery.payload.classification, FAILURE_CLASS.CLEAN_INFRASTRUCTURE);
  assert.match(recovery.payload.reason, /resume-session/);
});

test('timeout without side effects enters RECOVERING and is not auto-retried', async () => {
  const root = tempRoot('timeout-clean');
  const adapter = new FakeDeterministicAdapter({
    behaviors: {
      develop: {
        delay_ms: 100,
        write_before_delay: false,
        files: { 'OUTPUT.md': '# too late\n' },
      },
    },
  });

  const runtime = new DeterministicRuntime({
    rootDir: root,
    adapters: { fake: adapter },
  });

  const result = await runtime.run({
    scenario: simpleScenario({ timeoutMs: 10 }),
    runId: 'timeout-clean',
    seedArtifacts: { brief: '# brief\n' },
  });

  assert.equal(result.state.run_status, 'RECOVERING');
  assert.equal(fs.existsSync(path.join(result.workspace, 'OUTPUT.md')), false);
  const starts = result.events.filter((event) => event.type === 'TURN_STARTED');
  assert.equal(starts.length, 1);
  const turnError = result.events.find((event) => event.type === 'TURN_ERROR');
  assert.equal(turnError.payload.error.code, 'TURN_TIMEOUT');
  assert.equal(turnError.payload.failure_class, FAILURE_CLASS.CLEAN_INFRASTRUCTURE);
  const recovery = result.events.find((event) => event.type === 'RECOVERY_STARTED');
  assert.match(recovery.payload.reason, /automatic retry forbidden/);
});

test('timeout after authorized mutation is AMBIGUOUS and never commits', async () => {
  const root = tempRoot('timeout-ambiguous');
  const adapter = new FakeDeterministicAdapter({
    behaviors: {
      develop: {
        delay_ms: 100,
        files: { 'OUTPUT.md': '# written before timeout\n' },
      },
    },
  });

  const runtime = new DeterministicRuntime({
    rootDir: root,
    adapters: { fake: adapter },
  });

  const result = await runtime.run({
    scenario: simpleScenario({ timeoutMs: 10 }),
    runId: 'timeout-ambiguous',
    seedArtifacts: { brief: '# brief\n' },
  });

  assert.equal(result.state.run_status, 'RECOVERING');
  assert.equal(fs.existsSync(path.join(result.workspace, 'OUTPUT.md')), true);
  assert.equal(result.events.some((event) => event.type === 'TURN_COMMITTED'), false);

  const error = result.events.find((event) => event.type === 'TURN_ERROR');
  assert.equal(error.payload.failure_class, FAILURE_CLASS.AMBIGUOUS);
  const recovery = result.events.find((event) => event.type === 'RECOVERY_STARTED');
  assert.equal(recovery.payload.classification, FAILURE_CLASS.AMBIGUOUS);
});

test('provider failure after authorized mutation is AMBIGUOUS and never auto-retries', async () => {
  const root = tempRoot('error-ambiguous');
  const adapter = new FakeDeterministicAdapter({
    behaviors: {
      develop: {
        files: { 'OUTPUT.md': '# partial\n' },
        error_after_files: 'provider crashed after write',
      },
    },
  });

  const runtime = new DeterministicRuntime({
    rootDir: root,
    adapters: { fake: adapter },
  });

  const result = await runtime.run({
    scenario: simpleScenario(),
    runId: 'error-ambiguous',
    seedArtifacts: { brief: '# brief\n' },
  });

  assert.equal(result.state.run_status, 'RECOVERING');
  assert.equal(result.events.filter((event) => event.type === 'TURN_STARTED').length, 1);
  assert.equal(result.events.some((event) => event.type === 'TURN_COMMITTED'), false);
  assert.equal(
    result.events.find((event) => event.type === 'RECOVERY_STARTED').payload.classification,
    FAILURE_CLASS.AMBIGUOUS
  );
});

test('crash recovery classifies incomplete clean turn as safe-to-retry candidate', () => {
  const root = tempRoot('recover-clean');
  const scenario = simpleScenario();

  manualRun({
    root,
    runId: 'recover-clean',
    scenario,
    files: { 'BRIEF.md': '# brief\n' },
    append: ({ journal, workspace }) => {
      const baseline = snapshotWorkspace(workspace);
      journal.append({ run_id: 'recover-clean', type: 'RUN_CREATED', payload: {} });
      journal.append({ run_id: 'recover-clean', type: 'RUN_STARTED', payload: { step_id: 'develop' } });
      journal.append({
        run_id: 'recover-clean',
        type: 'TURN_STARTED',
        idempotency_key: 'k1',
        payload: {
          turn_id: 't1',
          step_id: 'develop',
          role_id: 'developer',
          attempt: 1,
          workspace_baseline: baseline,
        },
      });
    },
  });

  const runtime = new DeterministicRuntime({ rootDir: root });
  const recovered = runtime.recover({ runId: 'recover-clean' });

  assert.equal(recovered.analysis.classification, FAILURE_CLASS.CLEAN_INFRASTRUCTURE);
  assert.equal(recovered.state.run_status, 'RECOVERING');
});

test('crash recovery blocks unauthorized mutation', () => {
  const root = tempRoot('recover-policy');
  const scenario = simpleScenario();

  manualRun({
    root,
    runId: 'recover-policy',
    scenario,
    files: { 'BRIEF.md': '# brief\n' },
    append: ({ journal, workspace }) => {
      const baseline = snapshotWorkspace(workspace);
      journal.append({ run_id: 'recover-policy', type: 'RUN_CREATED', payload: {} });
      journal.append({ run_id: 'recover-policy', type: 'RUN_STARTED', payload: { step_id: 'develop' } });
      journal.append({
        run_id: 'recover-policy',
        type: 'TURN_STARTED',
        idempotency_key: 'k1',
        payload: {
          turn_id: 't1',
          step_id: 'develop',
          role_id: 'developer',
          attempt: 1,
          workspace_baseline: baseline,
        },
      });
      fs.writeFileSync(path.join(workspace, 'INTRUDER.txt'), 'unauthorized');
    },
  });

  const runtime = new DeterministicRuntime({ rootDir: root });
  const recovered = runtime.recover({ runId: 'recover-policy' });

  assert.equal(recovered.analysis.classification, FAILURE_CLASS.POLICY_VIOLATION);
  assert.equal(recovered.state.run_status, 'BLOCKED');
  assert.ok(recovered.events.some((event) => event.type === 'RECOVERY_BLOCKED'));
});

test('crash after TURN_COMMITTED but before transition reconciles without provider call', () => {
  const root = tempRoot('recover-commit');
  const scenario = simpleScenario();

  manualRun({
    root,
    runId: 'recover-commit',
    scenario,
    files: {
      'BRIEF.md': '# brief\n',
      'OUTPUT.md': '# complete\n',
    },
    append: ({ journal, workspace }) => {
      const baseline = { 'BRIEF.md': snapshotWorkspace(workspace)['BRIEF.md'] };
      journal.append({ run_id: 'recover-commit', type: 'RUN_CREATED', payload: {} });
      journal.append({ run_id: 'recover-commit', type: 'RUN_STARTED', payload: { step_id: 'develop' } });
      journal.append({
        run_id: 'recover-commit',
        type: 'TURN_STARTED',
        idempotency_key: 'k1',
        payload: {
          turn_id: 't1',
          step_id: 'develop',
          role_id: 'developer',
          attempt: 1,
          workspace_baseline: baseline,
        },
      });
      journal.append({
        run_id: 'recover-commit',
        type: 'TURN_RESULT_RECEIVED',
        idempotency_key: 'k1',
        payload: {
          turn_id: 't1',
          step_id: 'develop',
          role_id: 'developer',
          result: { status: 'COMPLETED', artifacts: ['OUTPUT.md'] },
        },
      });
      journal.append({
        run_id: 'recover-commit',
        type: 'TURN_COMMITTED',
        idempotency_key: 'k1',
        payload: {
          turn_id: 't1',
          step_id: 'develop',
          role_id: 'developer',
          attempt: 1,
        },
      });
    },
  });

  const runtime = new DeterministicRuntime({ rootDir: root, adapters: {} });
  const recovered = runtime.recover({ runId: 'recover-commit' });

  assert.equal(recovered.analysis.classification, FAILURE_CLASS.COMMITTED_MISSING_TRANSITION);
  assert.equal(recovered.state.run_status, 'RUNNING');
  assert.equal(recovered.state.current_step, 'accept');
  assert.ok(recovered.events.some((event) =>
    event.type === 'STATE_TRANSITION_COMMITTED'
    && event.payload.from === 'develop'
    && event.payload.to === 'accept'
  ));
  assert.ok(recovered.events.some((event) => event.type === 'RECOVERY_RECONCILED'));
});
