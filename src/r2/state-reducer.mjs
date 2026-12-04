export function initialState() {
  return {
    run_status: 'CREATED',
    current_step: null,
    active_turn: null,
    completed_steps: [],
    gates: {},
    final_verdict: null,
    last_seq: 0,
  };
}

export function reduceEvent(state, event) {
  const next = structuredClone(state);
  next.last_seq = event.seq;

  switch (event.type) {
    case 'RUN_CREATED':
      next.run_status = 'CREATED';
      break;
    case 'RUN_STARTED':
      next.run_status = 'RUNNING';
      next.current_step = event.payload.step_id;
      break;
    case 'TURN_STARTED':
      next.active_turn = {
        turn_id: event.payload.turn_id,
        step_id: event.payload.step_id,
        role_id: event.payload.role_id,
        attempt: event.payload.attempt,
      };
      break;
    case 'TURN_COMMITTED':
      next.active_turn = null;
      if (!next.completed_steps.includes(event.payload.step_id)) {
        next.completed_steps.push(event.payload.step_id);
      }
      break;
    case 'GATE_PASSED':
      next.gates[event.payload.step_id] = 'PASS';
      break;
    case 'GATE_BLOCKED':
      next.gates[event.payload.step_id] = 'BLOCKED';
      break;
    case 'GATE_ERROR':
      next.gates[event.payload.step_id] = 'ERROR';
      break;
    case 'STATE_TRANSITION_COMMITTED':
      next.current_step = event.payload.to;
      break;
    case 'RUN_COMPLETED':
      next.run_status = 'COMPLETED';
      next.current_step = null;
      next.active_turn = null;
      next.final_verdict = 'PASS';
      break;
    case 'RUN_FAILED':
      next.run_status = 'FAILED';
      next.current_step = null;
      next.active_turn = null;
      next.final_verdict = 'FAILED';
      break;
    case 'RECOVERY_STARTED':
      next.run_status = 'RECOVERING';
      break;
    case 'RECOVERY_RECONCILED':
      next.run_status = 'RUNNING';
      break;
    case 'RECOVERY_BLOCKED':
      next.run_status = 'BLOCKED';
      break;
    case 'RUN_ABORTED':
      next.run_status = 'ABORTED';
      next.current_step = null;
      next.active_turn = null;
      next.final_verdict = 'ABORTED';
      break;
  }

  return next;
}

export function replayEvents(events) {
  return events.reduce(reduceEvent, initialState());
}
