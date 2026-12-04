import fs from 'node:fs';
import path from 'node:path';

export class FakeDeterministicAdapter {
  constructor({ behaviors = {}, adapterId = 'fake' } = {}) {
    this.behaviors = behaviors;
    this.adapterId = adapterId;
    this.sessionCounter = 0;
    this.calls = new Map();
    this.active = new Map();
    this.cancelledTurns = new Set();
  }

  probe() {
    return { ok: true, adapter_id: this.adapterId };
  }

  capabilities() {
    return ['filesystem-read', 'filesystem-write', 'session-start', 'session-resume', 'cancel'];
  }

  async startSession(turn) {
    const sessionId = `${this.adapterId}-session-${++this.sessionCounter}`;
    return this.#execute(turn, sessionId);
  }

  async resumeSession(sessionId, turn) {
    if (!sessionId) throw new Error('Fake adapter resume requires sessionId');
    return this.#execute(turn, sessionId);
  }

  async cancel(_sessionId, turn) {
    if (!turn?.turn_id) return { cancelled: false };
    this.cancelledTurns.add(turn.turn_id);
    const active = this.active.get(turn.turn_id);
    if (active) {
      clearTimeout(active.timer);
      this.active.delete(turn.turn_id);
      active.reject(new Error('Fake adapter cancelled'));
      return { cancelled: true };
    }
    return { cancelled: false };
  }

  normalizeResult(raw) {
    return raw;
  }

  #behaviorFor(turn) {
    const configured = this.behaviors[turn.step_id];
    if (Array.isArray(configured)) {
      const index = (this.calls.get(turn.step_id) ?? 0);
      this.calls.set(turn.step_id, index + 1);
      return configured[Math.min(index, configured.length - 1)];
    }
    this.calls.set(turn.step_id, (this.calls.get(turn.step_id) ?? 0) + 1);
    return configured;
  }

  #writeFiles(turn, files = {}) {
    for (const [relativePath, content] of Object.entries(files)) {
      const target = path.join(turn.workspace, relativePath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content, 'utf8');
    }
  }

  async #execute(turn, sessionId) {
    const behavior = this.#behaviorFor(turn);
    if (!behavior) throw new Error(`No fake behavior for step ${turn.step_id}`);

    if (behavior.error_before_files) {
      const error = new Error(behavior.error_before_files);
      error.code = 'FAKE_INFRA_BEFORE_SIDE_EFFECTS';
      error.safe_to_retry = true;
      throw error;
    }

    if (behavior.write_before_delay !== false) {
      this.#writeFiles(turn, behavior.files);
    }

    if (behavior.delay_ms) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          this.active.delete(turn.turn_id);
          if (!this.cancelledTurns.has(turn.turn_id)) resolve();
        }, behavior.delay_ms);
        this.active.set(turn.turn_id, { timer, reject });
      });
    }

    if (this.cancelledTurns.has(turn.turn_id)) {
      throw new Error('Fake adapter cancelled');
    }

    if (behavior.write_before_delay === false) {
      this.#writeFiles(turn, behavior.files);
    }

    if (behavior.error_after_files) {
      const error = new Error(behavior.error_after_files);
      error.code = 'FAKE_INFRA_AFTER_SIDE_EFFECTS';
      error.safe_to_retry = false;
      throw error;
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
