import { hashValue } from './canonical.mjs';

export class FakeDeterministicAdapter {
  constructor(fixtures = {}) { this.fixtures = structuredClone(fixtures); }
  probe() { return { available: true, provider: 'fake', network: false }; }
  capabilities() { return ['filesystem-read', 'filesystem-write', 'command-exec', 'decision', 'acceptance']; }
  startSession(turn) { return this.#result(turn); }
  resumeSession(sessionId, turn) { return { ...this.#result(turn), session_id: sessionId }; }
  cancel() { return { cancelled: true }; }
  normalizeResult(raw) { return structuredClone(raw); }
  #result(turn) {
    const key = `${turn.run_id}:${turn.step_id}:${turn.attempt ?? 1}`;
    return structuredClone(this.fixtures[key] ?? {
      session_id: `fake-${hashValue(key).slice(0, 16)}`,
      status: 'COMPLETED', summary: `Deterministic fake result for ${turn.step_id}`, artifacts: turn.writes ?? [],
    });
  }
}
