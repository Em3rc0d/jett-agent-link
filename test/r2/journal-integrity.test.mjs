import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { JournalIntegrityError, JsonlJournal, readJournal } from '../../src/r2/index.mjs';

function setup(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-journal-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const file = path.join(directory, 'journal.jsonl');
  const journal = new JsonlJournal(file, { runId: 'run-a', clock: () => '2026-12-04T00:00:00.000Z' });
  journal.append('RUN_CREATED'); journal.append('PREFLIGHT_STARTED');
  return { file, journal };
}

function lines(file) { return fs.readFileSync(file, 'utf8').trimEnd().split('\n').map(JSON.parse); }
function write(file, records, trailing = true) { fs.writeFileSync(file, records.map(JSON.stringify).join('\n') + (trailing ? '\n' : '')); }

test('journal rejects tampering, reorder, truncation, and blank records with typed errors', (t) => {
  for (const mutation of ['tamper', 'reorder', 'truncate', 'blank']) {
    const { file } = setup(t); const records = lines(file);
    if (mutation === 'tamper') { records[0].payload.changed = true; write(file, records); }
    if (mutation === 'reorder') write(file, records.reverse());
    if (mutation === 'truncate') write(file, records, false);
    if (mutation === 'blank') fs.writeFileSync(file, `${JSON.stringify(records[0])}\n\n${JSON.stringify(records[1])}\n`);
    assert.throws(() => readJournal(file, 'run-a'), JournalIntegrityError, mutation);
  }
});

test('journal rejects mixed runs, duplicate IDs, malformed JSON and malformed event shapes', (t) => {
  let fixture = setup(t); let records = lines(fixture.file);
  records[1].run_id = 'run-b'; write(fixture.file, records);
  assert.throws(() => readJournal(fixture.file, 'run-a'), (error) => error instanceof JournalIntegrityError && error.code === 'RUN_MISMATCH');

  fixture = setup(t); records = lines(fixture.file); records[1].event_id = records[0].event_id; write(fixture.file, records);
  assert.throws(() => readJournal(fixture.file, 'run-a'), (error) => error instanceof JournalIntegrityError && error.code === 'DUPLICATE_EVENT_ID');

  fixture = setup(t); fs.writeFileSync(fixture.file, 'not-json\n');
  assert.throws(() => readJournal(fixture.file, 'run-a'), (error) => error instanceof JournalIntegrityError && error.code === 'INVALID_JSONL');
  fs.writeFileSync(fixture.file, 'null\n');
  assert.throws(() => readJournal(fixture.file, 'run-a'), (error) => error instanceof JournalIntegrityError && error.code === 'MALFORMED_EVENT');
});

test('append rejects unknown, non-JSON, mixed-run, and duplicate commit-boundary actions without poisoning the journal', (t) => {
  const { file, journal } = setup(t);
  assert.throws(() => journal.append('BOGUS'), (error) => error instanceof JournalIntegrityError && error.code === 'UNKNOWN_EVENT_TYPE');
  assert.throws(() => journal.append('TURN_PLANNED', { bad: undefined }), (error) => error instanceof JournalIntegrityError && error.code === 'NON_JSON_EVENT');
  const existingId = journal.read()[0].event_id;
  assert.throws(() => journal.append('TURN_PLANNED', {}, { eventId: existingId }), (error) => error instanceof JournalIntegrityError && error.code === 'DUPLICATE_EVENT_ID');
  assert.equal(readJournal(file, 'run-a').length, 2);
  const other = new JsonlJournal(file, { runId: 'run-b' });
  assert.throws(() => other.append('RUN_CREATED'), (error) => error instanceof JournalIntegrityError && error.code === 'RUN_MISMATCH');

  journal.append('TURN_PLANNED', {}, { idempotencyKey: 'logical-turn' });
  journal.append('TURN_STARTED', {}, { idempotencyKey: 'logical-turn' });
  journal.append('TURN_RESULT_RECEIVED', {}, { idempotencyKey: 'logical-turn' });
  journal.append('TURN_COMMITTED', {}, { idempotencyKey: 'logical-turn' });
  assert.throws(() => journal.append('TURN_COMMITTED', {}, { idempotencyKey: 'logical-turn' }), (error) => error instanceof JournalIntegrityError && error.code === 'DUPLICATE_IDEMPOTENCY_KEY');
  assert.equal(journal.read().length, 6);
});
