export function scenario(overrides = {}) {
  return {
    schema_version: '0.2', id: 'i0-test', mode: 'autonomous', limits: {},
    roles: {
      developer: { adapter: 'fake', fresh: true },
      reviewer: { adapter: 'fake', fresh: true },
    },
    artifacts: {
      output: { path: 'output.txt', owner: 'developer' },
      review: { path: 'review.txt', owner: 'reviewer' },
    },
    steps: [
      { id: 'build', kind: 'agent_turn', role: 'developer', writes: ['output'], on: { COMPLETED: 'review' } },
      { id: 'review', kind: 'agent_turn', role: 'reviewer', reads: ['output'], writes: ['review'], on: { PASS: 'accept', BLOCKED: '$failed' } },
      { id: 'accept', kind: 'accept', on: {} },
    ],
    acceptance: { required_artifacts: ['output', 'review'] },
    ...overrides,
  };
}

export const capabilityEvidence = Object.freeze({
  fake: ['filesystem-read', 'filesystem-write', 'command-exec', 'decision', 'acceptance'],
});
