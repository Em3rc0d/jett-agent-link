import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { JsonlJournal, compileScenario, readJournal, replayEvents, TransitionError, writeSnapshotAtomic } from '../../src/r2/index.mjs';
import { capabilityEvidence, scenario } from './helpers.mjs';

function temp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'jett-r2-')); }

test('independent disk reads of the same journal derive byte-identical state and snapshot', (t) => {
  const directory = temp(); t.after(() => fs.rmSync(directory, { recursive: true }));
  const compiled = compileScenario(scenario(), capabilityEvidence);
  const journal = new JsonlJournal(path.join(directory, 'journal.jsonl'), {
    runId: 'run-replay', clock: () => '2026-01-01T00:00:00.000Z',
    idFactory: (() => { let n = 0; return () => `event-${++n}`; })(),
  });
  journal.append('RUN_CREATED');
  journal.append('PREFLIGHT_STARTED');
  journal.append('PREFLIGHT_PASSED');
  journal.append('RUN_STARTED');
  journal.append('TURN_PLANNED', {}, { idempotencyKey: 'turn-build-1' });
  journal.append('TURN_STARTED', {}, { idempotencyKey: 'turn-build-1' });
  journal.append('TURN_RESULT_RECEIVED', {}, { idempotencyKey: 'turn-build-1' });
  journal.append('TURN_COMMITTED', {}, { idempotencyKey: 'turn-build-1' });
  journal.append('STATE_TRANSITION_COMMITTED', { from: 'build', outcome: 'COMPLETED', to: 'review' }, { idempotencyKey: 'build-1' });
  journal.append('STATE_TRANSITION_COMMITTED', { from: 'review', outcome: 'PASS', to: 'accept' }, { idempotencyKey: 'review-1' });
  journal.append('RUN_COMPLETED');
  const copy = path.join(directory, 'journal-copy.jsonl');
  fs.copyFileSync(journal.file, copy);
  const first = replayEvents(readJournal(journal.file, 'run-replay'), compiled);
  const second = replayEvents(readJournal(copy, 'run-replay'), compiled);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  const snapshot = path.join(directory, 'state.json');
  writeSnapshotAtomic(snapshot, first);
  assert.equal(JSON.stringify(JSON.parse(fs.readFileSync(snapshot, 'utf8'))), JSON.stringify(second));
  assert.equal(first.status, 'COMPLETED');
});

test('illegal transition is rejected during deterministic replay', () => {
  const compiled = compileScenario(scenario(), capabilityEvidence);
  const base = [
    ['RUN_CREATED', {}], ['PREFLIGHT_STARTED', {}], ['PREFLIGHT_PASSED', {}], ['RUN_STARTED', {}],
    ['STATE_TRANSITION_COMMITTED', { from: 'build', outcome: 'PASS', to: 'accept' }],
  ].map(([type, payload], index) => ({ run_id: 'r', seq: index + 1, type, payload, idempotency_key: null }));
  assert.throws(() => replayEvents(base, compiled), TransitionError);
});

test('duplicate idempotency key is rejected before a second append', (t) => {
  const directory = temp(); t.after(() => fs.rmSync(directory, { recursive: true }));
  const journal = new JsonlJournal(path.join(directory, 'journal.jsonl'), { runId: 'r' });
  journal.append('TURN_COMMITTED', {}, { idempotencyKey: 'same' });
  assert.throws(() => journal.append('TURN_COMMITTED', {}, { idempotencyKey: 'same' }), /duplicate idempotency key/);
  assert.equal(journal.read().length, 1);
});

test('unknown events, illegal failure, and terminal-state mutation fail closed', () => {
  const compiled = compileScenario(scenario(), capabilityEvidence);
  assert.throws(() => replayEvents([{ run_id: 'r', seq: 1, type: 'BOGUS', payload: {}, idempotency_key: null }], compiled), /unknown event type/);
  assert.throws(() => replayEvents([{ run_id: 'r', seq: 1, type: 'RUN_FAILED', payload: {}, idempotency_key: null }], compiled), /existing run/);
  const completed = [
    ['RUN_CREATED', {}], ['PREFLIGHT_STARTED', {}], ['PREFLIGHT_PASSED', {}], ['RUN_STARTED', {}],
    ['STATE_TRANSITION_COMMITTED', { from: 'build', outcome: 'COMPLETED', to: 'review' }],
    ['STATE_TRANSITION_COMMITTED', { from: 'review', outcome: 'PASS', to: 'accept' }], ['RUN_COMPLETED', {}], ['RUN_FAILED', {}],
  ].map(([type, payload], index) => ({ run_id: 'r', seq: index + 1, type, payload, idempotency_key: null }));
  assert.throws(() => replayEvents(completed, compiled), /no event is legal after COMPLETED/);
});

test('review cycle limit is enforced by replay state', () => {
  const cyclic = scenario(); cyclic.limits.max_review_cycles = 1; cyclic.steps[1].on.BLOCKED = 'build';
  const compiled = compileScenario(cyclic, capabilityEvidence);
  const entries = [
    ['RUN_CREATED', {}], ['PREFLIGHT_STARTED', {}], ['PREFLIGHT_PASSED', {}], ['RUN_STARTED', {}],
    ['STATE_TRANSITION_COMMITTED', { from: 'build', outcome: 'COMPLETED', to: 'review' }],
    ['STATE_TRANSITION_COMMITTED', { from: 'review', outcome: 'BLOCKED', to: 'build' }],
    ['STATE_TRANSITION_COMMITTED', { from: 'build', outcome: 'COMPLETED', to: 'review' }],
    ['STATE_TRANSITION_COMMITTED', { from: 'review', outcome: 'BLOCKED', to: 'build' }],
  ].map(([type, payload], index) => ({ run_id: 'r', seq: index + 1, type, payload, idempotency_key: type === 'STATE_TRANSITION_COMMITTED' ? `transition-${index}` : null }));
  const state = replayEvents(entries, compiled);
  assert.equal(state.status, 'FAILED');
  assert.equal(state.failure_reason, 'REVIEW_LIMIT_EXCEEDED');
  assert.equal(state.review_cycles, 2);
});

test('acyclic BLOCKED replay is safe when scenario has no limits object', () => {
  const input = scenario(); delete input.limits;
  const compiled = compileScenario(input, capabilityEvidence);
  const entries = [
    ['RUN_CREATED', {}], ['PREFLIGHT_STARTED', {}], ['PREFLIGHT_PASSED', {}], ['RUN_STARTED', {}],
    ['STATE_TRANSITION_COMMITTED', { from: 'build', outcome: 'COMPLETED', to: 'review' }],
    ['STATE_TRANSITION_COMMITTED', { from: 'review', outcome: 'BLOCKED', to: '$failed' }],
  ].map(([type, payload], index) => ({ run_id: 'r', seq: index + 1, type, payload, idempotency_key: null }));
  assert.doesNotThrow(() => replayEvents(entries, compiled));
  assert.equal(replayEvents(entries, compiled).status, 'FAILED');
});
