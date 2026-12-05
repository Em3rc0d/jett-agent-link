import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { canonicalize, jsonClone, sha256 } from './canonical.mjs';
import { JournalIntegrityError } from './errors.mjs';
import { COMMIT_BOUNDARY_EVENT_TYPE_SET, EVENT_TYPE_SET } from './protocol.mjs';

const ZERO_HASH = '0'.repeat(64);

function eventHash(event) {
  const unsigned = { ...event };
  delete unsigned.event_hash;
  return sha256(event.previous_event_hash + canonicalize(unsigned));
}

function invalid(code, message, details) { throw new JournalIntegrityError(code, message, details); }

function validateEvent(event, line, expectedRunId) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) invalid('MALFORMED_EVENT', `journal event at line ${line} must be an object`);
  if (event.protocol_version !== '0.2') invalid('MALFORMED_EVENT', `invalid protocol_version at line ${line}`);
  if (typeof event.run_id !== 'string' || !event.run_id) invalid('MALFORMED_EVENT', `invalid run_id at line ${line}`);
  if (expectedRunId !== undefined && event.run_id !== expectedRunId) invalid('RUN_MISMATCH', `event at line ${line} belongs to run ${event.run_id}, expected ${expectedRunId}`);
  if (typeof event.event_id !== 'string' || !event.event_id) invalid('MALFORMED_EVENT', `invalid event_id at line ${line}`);
  if (!Number.isInteger(event.seq) || event.seq < 1) invalid('MALFORMED_EVENT', `invalid seq at line ${line}`);
  if (typeof event.timestamp !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(event.timestamp) || Number.isNaN(Date.parse(event.timestamp))) invalid('MALFORMED_EVENT', `invalid timestamp at line ${line}`);
  if (!EVENT_TYPE_SET.has(event.type)) invalid('UNKNOWN_EVENT_TYPE', `unknown event type at line ${line}: ${event.type}`);
  if (typeof event.actor !== 'string' || !event.actor) invalid('MALFORMED_EVENT', `invalid actor at line ${line}`);
  for (const field of ['correlation_id', 'causation_id', 'idempotency_key']) {
    if (event[field] !== null && typeof event[field] !== 'string') invalid('MALFORMED_EVENT', `invalid ${field} at line ${line}`);
  }
  if (!event.payload || typeof event.payload !== 'object' || Array.isArray(event.payload)) invalid('MALFORMED_EVENT', `invalid payload at line ${line}`);
  if (typeof event.previous_event_hash !== 'string' || !/^[0-9a-f]{64}$/.test(event.previous_event_hash)) invalid('MALFORMED_EVENT', `invalid previous_event_hash at line ${line}`);
  if (typeof event.event_hash !== 'string' || !/^[0-9a-f]{64}$/.test(event.event_hash)) invalid('MALFORMED_EVENT', `invalid event_hash at line ${line}`);
}

export function readJournal(file, expectedRunId = undefined) {
  if (!fs.existsSync(file)) return [];
  const raw = fs.readFileSync(file, 'utf8');
  if (!raw) return [];
  if (!raw.endsWith('\n')) throw new JournalIntegrityError('TRUNCATED_JOURNAL', 'journal does not end at an event boundary');
  const lines = raw.slice(0, -1).split('\n');
  if (lines.some((line) => line.length === 0)) invalid('MALFORMED_JSONL', 'journal contains a blank line');
  const events = lines.map((line, index) => {
    try { return JSON.parse(line); } catch (error) {
      throw new JournalIntegrityError('INVALID_JSONL', `invalid journal JSON at line ${index + 1}`, { cause: error.message });
    }
  });
  let previous = ZERO_HASH;
  const eventIds = new Set();
  const committedKeys = new Set();
  const runId = expectedRunId ?? events[0]?.run_id;
  for (let index = 0; index < events.length; index += 1) {
    const event = events[index];
    validateEvent(event, index + 1, runId);
    if (eventIds.has(event.event_id)) invalid('DUPLICATE_EVENT_ID', `duplicate event_id at seq ${event.seq}`);
    eventIds.add(event.event_id);
    if (event.seq !== index + 1) throw new JournalIntegrityError('SEQUENCE_ERROR', `expected seq ${index + 1}, got ${event.seq}`);
    if (event.previous_event_hash !== previous || event.event_hash !== eventHash(event)) {
      throw new JournalIntegrityError('HASH_CHAIN_ERROR', `journal hash mismatch at seq ${event.seq}`);
    }
    if (COMMIT_BOUNDARY_EVENT_TYPE_SET.has(event.type) && event.idempotency_key) {
      if (committedKeys.has(event.idempotency_key)) invalid('DUPLICATE_IDEMPOTENCY_KEY', `duplicate committed idempotency key at seq ${event.seq}`);
      committedKeys.add(event.idempotency_key);
    }
    previous = event.event_hash;
  }
  return events;
}

export class JsonlJournal {
  constructor(file, { runId, clock = () => new Date().toISOString(), idFactory = () => crypto.randomUUID() }) {
    this.file = file;
    this.runId = runId;
    this.clock = clock;
    this.idFactory = idFactory;
  }

  read() { return readJournal(this.file, this.runId); }

  append(type, payload = {}, options = {}) {
    const events = this.read();
    const eventId = options.eventId ?? this.idFactory();
    if (events.some((event) => event.event_id === eventId)) throw new JournalIntegrityError('DUPLICATE_EVENT_ID', `duplicate event id ${eventId}`);
    if (!EVENT_TYPE_SET.has(type)) invalid('UNKNOWN_EVENT_TYPE', `unknown event type: ${type}`);
    if (options.idempotencyKey && COMMIT_BOUNDARY_EVENT_TYPE_SET.has(type) && events.some((event) => COMMIT_BOUNDARY_EVENT_TYPE_SET.has(event.type) && event.idempotency_key === options.idempotencyKey)) {
      throw new JournalIntegrityError('DUPLICATE_IDEMPOTENCY_KEY', `duplicate idempotency key ${options.idempotencyKey}`);
    }
    const event = {
      protocol_version: '0.2',
      run_id: this.runId,
      event_id: eventId,
      seq: events.length + 1,
      timestamp: options.timestamp ?? this.clock(),
      type,
      actor: options.actor ?? 'runtime',
      correlation_id: options.correlationId ?? null,
      causation_id: options.causationId ?? null,
      idempotency_key: options.idempotencyKey ?? null,
      payload,
      previous_event_hash: events.at(-1)?.event_hash ?? ZERO_HASH,
    };
    let jsonEvent;
    try { jsonEvent = jsonClone(event, 'event'); }
    catch (error) { invalid('NON_JSON_EVENT', error.message); }
    jsonEvent.event_hash = eventHash(jsonEvent);
    validateEvent(jsonEvent, jsonEvent.seq, this.runId);
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const fd = fs.openSync(this.file, 'a');
    try {
      fs.writeSync(fd, `${JSON.stringify(jsonEvent)}\n`);
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    return jsonEvent;
  }
}
