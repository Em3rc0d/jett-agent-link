import fs from 'node:fs';
import path from 'node:path';

export class FakeDeterministicAdapter {
  constructor({ behaviors = {}, adapterId = 'fake' } = {}) {
    this.behaviors = behaviors;
    this.adapterId = adapterId;
    this.sessionCounter = 0;
  }

  probe() {
    return { ok: true, adapter_id: this.adapterId };
  }

  capabilities() {
    return ['filesystem-read', 'filesystem-write', 'session-start', 'session-resume'];
  }

  async startSession(turn) {
    const sessionId = `${this.adapterId}-session-${++this.sessionCounter}`;
    return this.#execute(turn, sessionId);
  }

  async resumeSession(sessionId, turn) {
    if (!sessionId) throw new Error('Fake adapter resume requires sessionId');
    return this.#execute(turn, sessionId);
  }

  async cancel() {
    return { cancelled: true };
  }

  normalizeResult(raw) {
    return raw;
  }

  async #execute(turn, sessionId) {
    const behavior = this.behaviors[turn.step_id];
    if (!behavior) throw new Error(`No fake behavior for step ${turn.step_id}`);

    for (const [relativePath, content] of Object.entries(behavior.files ?? {})) {
      const target = path.join(turn.workspace, relativePath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content, 'utf8');
    }

    return {
      session_id: sessionId,
      result: structuredClone(behavior.result ?? {
        status: 'COMPLETED',
        summary: `fake step ${turn.step_id} completed`,
        artifacts: Object.keys(behavior.files ?? {}),
      }),
    };
  }
}
