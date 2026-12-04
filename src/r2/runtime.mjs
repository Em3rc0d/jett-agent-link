import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { compileScenario } from './scenario-compiler.mjs';
import { EventJournal } from './journal.mjs';
import { RunLock } from './run-lock.mjs';
import { auditWorkspaceChange, buildArtifactManifest, snapshotWorkspace } from './artifacts.mjs';
import { sha256, stableStringify } from './canonical.mjs';

function atomicWriteJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temp = filePath + '.tmp-' + process.pid;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2));
  fs.renameSync(temp, filePath);
}

function transitionToken(result) {
  if (result.verdict) return result.verdict;
  if (result.decision) return result.decision;
  return result.status ?? 'COMPLETED';
}

function requiredArtifactsPresent(compiled, manifest) {
  for (const artifactId of compiled.acceptance?.required_artifacts ?? []) {
    if (!manifest[artifactId]?.sha256) return false;
  }
  return true;
}

export class DeterministicRuntime {
  constructor({ rootDir, adapters = {}, now, id } = {}) {
    if (!rootDir) throw new Error('rootDir is required');
    this.rootDir = rootDir;
    this.adapters = adapters;
    this.now = now;
    this.id = id;
  }

  async run({ scenario, runId, seedArtifacts = {} }) {
    const compiled = compileScenario(scenario);
    const resolvedRunId = runId ?? `run-${crypto.randomUUID()}`;
    const runDir = path.join(this.rootDir, resolvedRunId);

    if (fs.existsSync(runDir)) throw new Error(`Run already exists: ${resolvedRunId}`);

    const workspace = path.join(runDir, 'workspace');
    fs.mkdirSync(workspace, { recursive: true });
    fs.writeFileSync(path.join(runDir, 'scenario.json'), JSON.stringify(scenario, null, 2));

    for (const [artifactId, content] of Object.entries(seedArtifacts)) {
      const def = compiled.artifacts[artifactId];
      if (!def?.seed) throw new Error(`Seed artifact not declared as seed: ${artifactId}`);
      const target = path.join(workspace, def.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content, 'utf8');
    }

    const lock = new RunLock(path.join(runDir, 'run.lock'));
    lock.acquire();

    const journal = new EventJournal(path.join(runDir, 'journal.jsonl'), {
      now: this.now,
      id: this.id,
    });

    let manifest = buildArtifactManifest({ scenario: compiled, workspace });
    atomicWriteJson(path.join(runDir, 'artifacts.json'), manifest);
    atomicWriteJson(path.join(runDir, 'sessions.json'), {});

    const emit = (type, payload = {}, extra = {}) => {
      const event = journal.append({
        run_id: resolvedRunId,
        type,
        payload,
        ...extra,
      });
      atomicWriteJson(path.join(runDir, 'state.json'), journal.replay());
      return event;
    };

    try {
      emit('RUN_CREATED', { scenario_id: compiled.id, scenario_hash: compiled.scenario_hash });
      emit('ARTIFACT_BASELINE_RECORDED', { artifacts: manifest });
      emit('RUN_STARTED', { step_id: compiled.start_step });

      let currentStepId = compiled.start_step;
      const sessions = {};
      const maxSteps = 100;
      let executed = 0;

      while (currentStepId) {
        if (++executed > maxSteps) throw new Error('I0 safety limit exceeded');

        const step = compiled.step_by_id[currentStepId];
        if (!step) throw new Error(`Missing compiled step ${currentStepId}`);

        if (step.kind === 'accept') {
          if (!requiredArtifactsPresent(compiled, manifest)) {
            emit('GATE_ERROR', { step_id: step.id, reason: 'required artifacts missing' });
            emit('RUN_FAILED', { reason: 'acceptance artifacts missing' });
            break;
          }
          emit('GATE_PASSED', { step_id: step.id });
          emit('RUN_COMPLETED', { step_id: step.id, verdict: 'PASS' });
          currentStepId = null;
          continue;
        }

        if (!['agent_turn', 'decision'].includes(step.kind)) {
          throw new Error(`I0 runtime does not execute step kind ${step.kind} yet`);
        }

        const role = compiled.roles[step.role];
        const adapter = this.adapters[role.adapter];
        if (!adapter) throw new Error(`No adapter registered for ${role.adapter}`);

        const before = snapshotWorkspace(workspace);
        const turnId = `turn-${crypto.randomUUID()}`;
        const attempt = 1;
        const reads = Object.fromEntries((step.reads ?? []).map((artifactId) => [
          artifactId,
          manifest[artifactId]?.sha256 ?? null,
        ]));
        const idempotencyKey = sha256(stableStringify({
          run_id: resolvedRunId,
          step_id: step.id,
          attempt,
          reads,
        }));

        emit('TURN_PLANNED', {
          turn_id: turnId,
          step_id: step.id,
          role_id: step.role,
          attempt,
        }, { correlation_id: turnId, idempotency_key: idempotencyKey });

        emit('TURN_STARTED', {
          turn_id: turnId,
          step_id: step.id,
          role_id: step.role,
          attempt,
        }, { correlation_id: turnId, idempotency_key: idempotencyKey });

        const turn = {
          run_id: resolvedRunId,
          turn_id: turnId,
          step_id: step.id,
          role_id: step.role,
          workspace,
          reads: step.reads ?? [],
          writes: step.writes ?? [],
          attempt,
          idempotency_key: idempotencyKey,
        };

        const shouldResume = step.session === 'resume';
        const priorSession = sessions[step.role] ?? null;
        const raw = shouldResume
          ? await adapter.resumeSession(priorSession, turn)
          : await adapter.startSession(turn);

        const result = adapter.normalizeResult(raw.result);
        if (!result || typeof result !== 'object') throw new Error('Adapter returned invalid result');

        if (raw.session_id) {
          if (shouldResume && priorSession && raw.session_id !== priorSession) {
            throw new Error(`Session mismatch for role ${step.role}`);
          }
          sessions[step.role] = raw.session_id;
          atomicWriteJson(path.join(runDir, 'sessions.json'), sessions);
        }

        emit('TURN_RESULT_RECEIVED', {
          turn_id: turnId,
          step_id: step.id,
          role_id: step.role,
          result,
        }, { correlation_id: turnId, idempotency_key: idempotencyKey });

        const after = snapshotWorkspace(workspace);
        const allowedPaths = (step.writes ?? []).map((artifactId) => compiled.artifacts[artifactId].path);
        const audit = auditWorkspaceChange({ before, after, allowedPaths });

        if (!audit.ok) {
          emit('ARTIFACT_POLICY_ERROR', {
            turn_id: turnId,
            step_id: step.id,
            unauthorized: audit.unauthorized,
          }, { correlation_id: turnId });
          emit('GATE_ERROR', { step_id: step.id, reason: 'unauthorized artifact mutation' });
          emit('RUN_FAILED', { reason: 'artifact policy violation' });
          break;
        }

        manifest = buildArtifactManifest({ scenario: compiled, workspace, previous: manifest });
        atomicWriteJson(path.join(runDir, 'artifacts.json'), manifest);

        for (const item of audit.changed) {
          emit(item.before ? 'ARTIFACT_MODIFIED' : 'ARTIFACT_CREATED', {
            turn_id: turnId,
            step_id: step.id,
            path: item.path,
            sha256: item.after,
          }, { correlation_id: turnId });
        }

        for (const artifactId of step.writes ?? []) {
          const def = compiled.artifacts[artifactId];
          if (!manifest[artifactId]?.sha256 || !fs.existsSync(path.join(workspace, def.path))) {
            emit('GATE_ERROR', { step_id: step.id, reason: `missing required output ${artifactId}` });
            emit('RUN_FAILED', { reason: 'required output missing' });
            currentStepId = null;
            break;
          }
        }
        if (!currentStepId) break;

        emit('TURN_COMMITTED', {
          turn_id: turnId,
          step_id: step.id,
          role_id: step.role,
          attempt,
        }, { correlation_id: turnId, idempotency_key: idempotencyKey });

        const token = transitionToken(result);
        const nextStep = step.on?.[token];
        if (!nextStep) throw new Error(`No transition from ${step.id} for token ${token}`);
        if (nextStep === '$recover' || nextStep === '$failed') {
          emit('RUN_FAILED', { reason: nextStep });
          break;
        }

        emit('STATE_TRANSITION_COMMITTED', {
          from: step.id,
          to: nextStep,
          token,
        });
        currentStepId = nextStep;
      }

      const finalState = journal.replay();
      atomicWriteJson(path.join(runDir, 'state.json'), finalState);
      return {
        run_id: resolvedRunId,
        run_dir: runDir,
        workspace,
        state: finalState,
        manifest,
        events: journal.readAll(),
      };
    } finally {
      lock.release();
    }
  }
}
