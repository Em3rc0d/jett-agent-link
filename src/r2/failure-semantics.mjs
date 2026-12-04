import { auditWorkspaceChange, snapshotWorkspace } from './artifacts.mjs';

export const FAILURE_CLASS = Object.freeze({
  CLEAN_INFRASTRUCTURE: 'CLEAN_INFRASTRUCTURE',
  AMBIGUOUS: 'AMBIGUOUS',
  POLICY_VIOLATION: 'POLICY_VIOLATION',
  COMMITTED_MISSING_TRANSITION: 'COMMITTED_MISSING_TRANSITION',
  CLEAN: 'CLEAN',
});

export class TurnTimeoutError extends Error {
  constructor(message = 'Turn timed out') {
    super(message);
    this.name = 'TurnTimeoutError';
    this.code = 'TURN_TIMEOUT';
  }
}

export function classifyWorkspaceFailure({ baseline, workspace, allowedPaths }) {
  const current = snapshotWorkspace(workspace);
  const audit = auditWorkspaceChange({
    before: baseline,
    after: current,
    allowedPaths,
  });

  if (audit.unauthorized.length > 0) {
    return {
      classification: FAILURE_CLASS.POLICY_VIOLATION,
      current,
      audit,
    };
  }

  if (audit.changed.length === 0) {
    return {
      classification: FAILURE_CLASS.CLEAN_INFRASTRUCTURE,
      current,
      audit,
    };
  }

  return {
    classification: FAILURE_CLASS.AMBIGUOUS,
    current,
    audit,
  };
}

export function analyzeRecovery({ events, compiled, workspace }) {
  const committedTurns = new Set(
    events.filter((event) => event.type === 'TURN_COMMITTED')
      .map((event) => event.payload.turn_id)
  );
  const committedWithoutTransition = [...events].reverse().find((event) => {
    if (event.type !== 'TURN_COMMITTED') return false;
    return !events.some((candidate) =>
      candidate.type === 'STATE_TRANSITION_COMMITTED'
      && candidate.seq > event.seq
      && candidate.payload.from === event.payload.step_id
    );
  });

  if (committedWithoutTransition) {
    const turnId = committedWithoutTransition.payload.turn_id;
    const resultEvent = [...events].reverse().find((event) =>
      event.type === 'TURN_RESULT_RECEIVED' && event.payload.turn_id === turnId
    );
    if (!resultEvent) {
      return {
        classification: FAILURE_CLASS.AMBIGUOUS,
        reason: 'committed turn has no recorded result',
        turn_id: turnId,
        step_id: committedWithoutTransition.payload.step_id,
      };
    }
    return {
      classification: FAILURE_CLASS.COMMITTED_MISSING_TRANSITION,
      turn_id: turnId,
      step_id: committedWithoutTransition.payload.step_id,
      result: resultEvent.payload.result,
    };
  }

  const started = [...events].reverse().find((event) =>
    event.type === 'TURN_STARTED' && !committedTurns.has(event.payload.turn_id)
  );

  if (!started) {
    return { classification: FAILURE_CLASS.CLEAN };
  }

  const step = compiled.step_by_id[started.payload.step_id];
  if (!step) {
    return {
      classification: FAILURE_CLASS.AMBIGUOUS,
      reason: 'incomplete turn references unknown step',
      turn_id: started.payload.turn_id,
      step_id: started.payload.step_id,
    };
  }

  const baseline = started.payload.workspace_baseline;
  if (!baseline || typeof baseline !== 'object') {
    return {
      classification: FAILURE_CLASS.AMBIGUOUS,
      reason: 'incomplete turn has no workspace baseline',
      turn_id: started.payload.turn_id,
      step_id: started.payload.step_id,
    };
  }

  const allowedPaths = (step.writes ?? []).map((artifactId) => compiled.artifacts[artifactId].path);
  const classified = classifyWorkspaceFailure({
    baseline,
    workspace,
    allowedPaths,
  });

  return {
    ...classified,
    turn_id: started.payload.turn_id,
    step_id: started.payload.step_id,
    attempt: started.payload.attempt,
  };
}
