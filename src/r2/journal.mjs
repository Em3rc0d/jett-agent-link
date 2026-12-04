import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { stableStringify, sha256 } from './canonical.mjs';
import { replayEvents } from './state-reducer.mjs';

function parseLines(text) {
  return text.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

export class EventJournal {
  constructor(filePath, { now = () => new Date().toISOString(), id = () => crypto.randomUUID() } = {}) {
    this.filePath = filePath;
    this.now = now;
    this.id = id;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, '');
    const events = this.readAll({ verify: true });
    this.seq = events.length ? events.at(-1).seq : 0;
    this.previousHash = events.length ? events.at(-1).event_hash : 'GENESIS';
    this.committedIdempotencyKeys = new Set(
      events
        .filter((event) => event.type === 'TURN_COMMITTED' && event.idempotency_key)
        .map((event) => event.idempotency_key)
    );
  }

  append({ run_id, type, actor = 'runtime', correlation_id = null, causation_id = null, idempotency_key = null, payload = {} }) {
    if (type === 'TURN_COMMITTED' && idempotency_key) {
      if (this.committedIdempotencyKeys.has(idempotency_key)) {
        throw new Error(`Duplicate committed idempotency key: ${idempotency_key}`);
      }
    }

    const event = {
      protocol_version: '0.2',
      run_id,
      event_id: this.id(),
      seq: this.seq + 1,
      timestamp: this.now(),
      type,
      actor,
      correlation_id,
      causation_id,
      idempotency_key,
      payload,
      previous_event_hash: this.previousHash,
    };
    const eventHash = sha256(this.previousHash + stableStringify(event));
    const complete = { ...event, event_hash: eventHash };
    fs.appendFileSync(this.filePath, JSON.stringify(complete) + '\n');
    this.seq = complete.seq;
    this.previousHash = complete.event_hash;
    if (type === 'TURN_COMMITTED' && idempotency_key) {
      this.committedIdempotencyKeys.add(idempotency_key);
    }
    return complete;
  }

  readAll({ verify = true } = {}) {
    const text = fs.readFileSync(this.filePath, 'utf8');
    const events = parseLines(text);
    if (!verify) return events;

    let expectedSeq = 1;
    let previousHash = 'GENESIS';
    const committedKeys = new Set();
    for (const event of events) {
      if (event.seq !== expectedSeq) throw new Error(`Journal sequence error at seq ${event.seq}; expected ${expectedSeq}`);
      if (event.previous_event_hash !== previousHash) throw new Error(`Journal chain error at seq ${event.seq}`);
      const { event_hash, ...unsigned } = event;
      const expectedHash = sha256(previousHash + stableStringify(unsigned));
      if (event_hash !== expectedHash) throw new Error(`Journal hash mismatch at seq ${event.seq}`);
      if (event.type === 'TURN_COMMITTED' && event.idempotency_key) {
        if (committedKeys.has(event.idempotency_key)) {
          throw new Error(`Duplicate committed idempotency key: ${event.idempotency_key}`);
        }
        committedKeys.add(event.idempotency_key);
      }
      previousHash = event_hash;
      expectedSeq += 1;
    }
    return events;
  }

  replay() {
    return replayEvents(this.readAll({ verify: true }));
  }
}
