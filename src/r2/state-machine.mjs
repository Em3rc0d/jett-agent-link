import { DuplicateCommitError, TransitionError } from './errors.mjs';
import { COMMIT_BOUNDARY_EVENT_TYPE_SET, EVENT_TYPE_SET, TERMINAL_STATUSES } from './protocol.mjs';

const RUNNING_EVENTS = new Set([
  'STATE_TRANSITION_REQUESTED', 'SESSION_CREATED', 'SESSION_RESUMED', 'SESSION_CLOSED', 'SESSION_ERROR',
  'TURN_PLANNED', 'TURN_STARTED', 'TURN_RESULT_RECEIVED', 'TURN_PROTOCOL_ERROR', 'TURN_COMMITTED', 'TURN_ERROR',
  'ARTIFACT_BASELINE_RECORDED', 'ARTIFACT_CREATED', 'ARTIFACT_MODIFIED', 'ARTIFACT_SUPERSEDED', 'ARTIFACT_POLICY_ERROR',
  'GATE_STARTED', 'GATE_PASSED', 'GATE_BLOCKED', 'GATE_ERROR',
]);

export function initialState(runId, scenario) {
  return {
    run_id: runId,
    scenario_id: scenario.id,
    scenario_hash: scenario.scenario_hash,
    status: null,
    current_step: null,
    last_seq: 0,
    committed_idempotency_keys: [],
    gate_results: {},
    completed_steps: [],
    review_cycles: 0,
    failure_reason: null,
  };
}

function transition(state, event, scenario) {
  const { from, to, outcome } = event.payload ?? {};
  if (state.current_step !== from) throw new TransitionError('ILLEGAL_TRANSITION', `active step is ${state.current_step}, not ${from}`);
  const step = scenario.steps_by_id[from];
  if (!step) throw new TransitionError('ILLEGAL_TRANSITION', `unknown source step ${from}`);
  const expected = step.on?.[outcome];
  if (expected !== to) throw new TransitionError('ILLEGAL_TRANSITION', `${from} cannot transition on ${outcome} to ${to}`);
  state.completed_steps = [...state.completed_steps, from];
  if (['PASS', 'BLOCKED', 'ERROR'].includes(outcome)) state.gate_results = { ...state.gate_results, [from]: outcome };
  if (outcome === 'BLOCKED') {
    state.review_cycles += 1;
    const maxReviewCycles = scenario.limits?.max_review_cycles;
    if (Number.isInteger(maxReviewCycles) && state.review_cycles > maxReviewCycles) {
      state.status = 'FAILED';
      state.current_step = null;
      state.failure_reason = 'REVIEW_LIMIT_EXCEEDED';
      return;
    }
  }
  if (to === '$recover') {
    state.status = 'RECOVERING';
    state.current_step = from;
  } else if (to === '$failed') {
    state.status = 'FAILED';
    state.current_step = null;
  } else {
    state.current_step = to;
  }
}

export function applyEvent(previous, event, scenario) {
  if (event.run_id !== previous.run_id) throw new TransitionError('RUN_MISMATCH', 'event belongs to another run');
  if (event.seq !== previous.last_seq + 1) throw new TransitionError('SEQUENCE_ERROR', `expected seq ${previous.last_seq + 1}, got ${event.seq}`);
  if (!EVENT_TYPE_SET.has(event.type)) throw new TransitionError('UNKNOWN_EVENT_TYPE', `unknown event type ${event.type}`);
  if (TERMINAL_STATUSES.has(previous.status)) throw new TransitionError('TERMINAL_STATE', `no event is legal after ${previous.status}`);
  const state = structuredClone(previous);
  if (event.idempotency_key && COMMIT_BOUNDARY_EVENT_TYPE_SET.has(event.type)) {
    if (state.committed_idempotency_keys.includes(event.idempotency_key)) {
      throw new DuplicateCommitError('DUPLICATE_IDEMPOTENCY_KEY', `idempotency key already committed: ${event.idempotency_key}`);
    }
    state.committed_idempotency_keys.push(event.idempotency_key);
  }
  switch (event.type) {
    case 'RUN_CREATED':
      if (state.status !== null) throw new TransitionError('ILLEGAL_EVENT', 'run is already created');
      state.status = 'CREATED';
      break;
    case 'PREFLIGHT_STARTED':
      if (state.status !== 'CREATED') throw new TransitionError('ILLEGAL_EVENT', 'preflight requires CREATED');
      state.status = 'PREFLIGHT';
      break;
    case 'PREFLIGHT_PASSED':
      if (state.status !== 'PREFLIGHT') throw new TransitionError('ILLEGAL_EVENT', 'preflight pass requires PREFLIGHT');
      break;
    case 'PREFLIGHT_ERROR':
      if (state.status !== 'PREFLIGHT') throw new TransitionError('ILLEGAL_EVENT', 'preflight error requires PREFLIGHT');
      state.status = 'FAILED';
      state.failure_reason = event.payload?.reason ?? 'PREFLIGHT_ERROR';
      break;
    case 'RUN_STARTED':
      if (state.status !== 'PREFLIGHT') throw new TransitionError('ILLEGAL_EVENT', 'run start requires PREFLIGHT');
      state.status = 'RUNNING';
      state.current_step = scenario.first_step;
      break;
    case 'RUN_PAUSED':
      if (state.status !== 'RUNNING') throw new TransitionError('ILLEGAL_EVENT', 'pause requires RUNNING');
      state.status = 'BLOCKED';
      break;
    case 'RUN_RESUMED':
      if (!['BLOCKED', 'RECOVERING', 'WAITING_EXTERNAL'].includes(state.status)) throw new TransitionError('ILLEGAL_EVENT', 'resume requires a paused status');
      state.status = 'RUNNING';
      break;
    case 'STATE_TRANSITION_COMMITTED':
      if (state.status !== 'RUNNING') throw new TransitionError('ILLEGAL_EVENT', 'transitions require RUNNING');
      transition(state, event, scenario);
      break;
    case 'RUN_COMPLETED':
      if (state.status !== 'RUNNING' || scenario.steps_by_id[state.current_step]?.kind !== 'accept') throw new TransitionError('ILLEGAL_EVENT', 'completion requires an active accept step');
      state.completed_steps = [...state.completed_steps, state.current_step];
      state.current_step = null;
      state.status = 'COMPLETED';
      break;
    case 'RUN_FAILED':
      if (state.status === null) throw new TransitionError('ILLEGAL_EVENT', 'failure requires an existing run');
      state.status = 'FAILED'; state.current_step = null; state.failure_reason = event.payload?.reason ?? 'RUN_FAILED'; break;
    case 'RUN_ABORTED':
      if (state.status === null) throw new TransitionError('ILLEGAL_EVENT', 'abort requires an existing run');
      state.status = 'ABORTED'; state.current_step = null; break;
    case 'EXTERNAL_TURN_REQUESTED':
      if (state.status !== 'RUNNING') throw new TransitionError('ILLEGAL_EVENT', 'external request requires RUNNING');
      state.status = 'WAITING_EXTERNAL'; break;
    case 'EXTERNAL_TURN_PROVIDED':
      if (state.status !== 'WAITING_EXTERNAL') throw new TransitionError('ILLEGAL_EVENT', 'external result requires WAITING_EXTERNAL');
      state.status = 'RUNNING'; break;
    case 'RECOVERY_STARTED':
      if (!['RUNNING', 'BLOCKED', 'RECOVERING'].includes(state.status)) throw new TransitionError('ILLEGAL_EVENT', 'recovery start is illegal in current status');
      state.status = 'RECOVERING'; break;
    case 'RECOVERY_RECONCILED':
    case 'RECOVERY_BLOCKED':
      if (state.status !== 'RECOVERING') throw new TransitionError('ILLEGAL_EVENT', `${event.type} requires RECOVERING`);
      break;
    default:
      if (!RUNNING_EVENTS.has(event.type) || state.status !== 'RUNNING') throw new TransitionError('ILLEGAL_EVENT', `${event.type} is illegal in ${state.status}`);
  }
  state.last_seq = event.seq;
  return state;
}

export function replayEvents(events, scenario, runId = events[0]?.run_id) {
  let state = initialState(runId, scenario);
  for (const event of events) state = applyEvent(state, event, scenario);
  return state;
}
