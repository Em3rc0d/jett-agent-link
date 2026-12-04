import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import { compileScenario } from './scenario-compiler.mjs';
import { EventJournal } from './journal.mjs';
import { RunLock } from './run-lock.mjs';
import {
  auditWorkspaceChange,
  buildArtifactManifest,
  snapshotWorkspace,
} from './artifacts.mjs';
import { sha256, stableStringify } from './canonical.mjs';
import {
  analyzeRecovery,
  classifyWorkspaceFailure,
  FAILURE_CLASS,
  TurnTimeoutError,
} from './failure-semantics.mjs';
import { executeWithTimeout } from './timeout.mjs';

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

function safeError(error) {
  return {
    name: error?.name ?? 'Error',
    code: error?.code ?? null,
    message: error?.message ?? String(error),
  };
}

export class DeterministicRuntime {
  constructor({ rootDir, adapters = {}, now, id } = {}) {
    if (!rootDir) throw new Error('rootDir is required');
    this.rootDir = rootDir;
    this.adapters = adapters;
    this.now = now;
    this.id = id;
  }

  #openRun(runId) {
    const runDir = path.join(this.rootDir, runId);
    if (!fs.existsSync(runDir)) throw new Error(`Run not found: ${runId}`);
    const scenario = JSON.parse(fs.readFileSync(path.join(runDir, 'scenario.json'), 'utf8'));
    const compiled = compileScenario(scenario);
    const workspace = path.join(runDir, 'workspace');
    const journal = new EventJournal(path.join(runDir, 'journal.jsonl'), {
      now: this.now,
      id: this.id,
    });
    return { runDir, scenario, compiled, workspace, journal };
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

    const finish = () => {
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
        if (++executed > maxSteps) throw new Error('Runtime safety limit exceeded');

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
          throw new Error(`Runtime does not execute step kind ${step.kind} yet`);
        }

        const role = compiled.roles[step.role];
        const adapter = this.adapters[role.adapter];
        if (!adapter) throw new Error(`No adapter registered for ${role.adapter}`);

        const maxRetries = Number.isInteger(compiled.limits?.max_infrastructure_retries)
          ? compiled.limits.max_infrastructure_retries
          : 0;
        const timeoutMs = step.timeout_ms ?? compiled.limits?.turn_timeout_ms ?? 180000;
        const allowedPaths = (step.writes ?? []).map((artifactId) => compiled.artifacts[artifactId].path);

        let attempt = 1;
        let stepFinished = false;

        while (!stepFinished) {
          const before = snapshotWorkspace(workspace);
          const turnId = `turn-${crypto.randomUUID()}`;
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
            workspace_baseline: before,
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

          let raw;
          try {
            const executedTurn = await executeWithTimeout({
              timeoutMs,
              cancellationGraceMs: 100,
              execute: () => shouldResume
                ? adapter.resumeSession(priorSession, turn)
                : adapter.startSession(turn),
              cancel: () => adapter.cancel?.(priorSession, turn),
            });
            raw = executedTurn.value;
          } catch (error) {
            const classified = classifyWorkspaceFailure({
              baseline: before,
              workspace,
              allowedPaths,
            });

            emit('TURN_ERROR', {
              turn_id: turnId,
              step_id: step.id,
              role_id: step.role,
              attempt,
              error: safeError(error),
              failure_class: classified.classification,
              changed: classified.audit.changed,
            }, { correlation_id: turnId, idempotency_key: idempotencyKey });

            if (classified.classification === FAILURE_CLASS.POLICY_VIOLATION) {
              emit('ARTIFACT_POLICY_ERROR', {
                turn_id: turnId,
                step_id: step.id,
                unauthorized: classified.audit.unauthorized,
              }, { correlation_id: turnId });
              emit('GATE_ERROR', { step_id: step.id, reason: 'unauthorized artifact mutation' });
              emit('RUN_FAILED', { reason: 'artifact policy violation' });
              currentStepId = null;
              stepFinished = true;
              break;
            }

            if (classified.classification === FAILURE_CLASS.AMBIGUOUS) {
              emit('RECOVERY_STARTED', {
                step_id: step.id,
                turn_id: turnId,
                classification: FAILURE_CLASS.AMBIGUOUS,
                reason: error instanceof TurnTimeoutError ? 'timeout after possible side effects' : 'provider failure after side effects',
              });
              currentStepId = null;
              stepFinished = true;
              break;
            }

            if (error instanceof TurnTimeoutError) {
              emit('RECOVERY_STARTED', {
                step_id: step.id,
                turn_id: turnId,
                classification: FAILURE_CLASS.CLEAN_INFRASTRUCTURE,
                reason: 'timeout; automatic retry forbidden',
              });
              currentStepId = null;
              stepFinished = true;
              break;
            }

            const safeAutomaticRetry = (
              classified.classification === FAILURE_CLASS.CLEAN_INFRASTRUCTURE
              && error?.safe_to_retry === true
              && !shouldResume
              && attempt <= maxRetries
            );

            if (safeAutomaticRetry) {
              attempt += 1;
              continue;
            }

            if (classified.classification === FAILURE_CLASS.CLEAN_INFRASTRUCTURE && shouldResume) {
              emit('RECOVERY_STARTED', {
                step_id: step.id,
                turn_id: turnId,
                classification: FAILURE_CLASS.CLEAN_INFRASTRUCTURE,
                reason: 'resume-session failure requires reconciliation',
              });
              currentStepId = null;
              stepFinished = true;
              break;
            }

            emit('GATE_ERROR', {
              step_id: step.id,
              reason: 'infrastructure retry unavailable or exhausted',
            });
            emit('RUN_FAILED', { reason: 'infrastructure failure' });
            currentStepId = null;
            stepFinished = true;
            break;
          }

          if (stepFinished) break;

          const result = adapter.normalizeResult(raw.result);
          if (!result || typeof result !== 'object') {
            emit('TURN_PROTOCOL_ERROR', {
              turn_id: turnId,
              step_id: step.id,
              role_id: step.role,
              reason: 'adapter returned invalid structured result',
            }, { correlation_id: turnId, idempotency_key: idempotencyKey });
            emit('GATE_ERROR', { step_id: step.id, reason: 'protocol result invalid' });
            emit('RUN_FAILED', { reason: 'protocol failure' });
            currentStepId = null;
            stepFinished = true;
            break;
          }

          if (raw.session_id) {
            if (shouldResume && priorSession && raw.session_id !== priorSession) {
              emit('GATE_ERROR', { step_id: step.id, reason: 'session mismatch' });
              emit('RUN_FAILED', { reason: 'session mismatch' });
              currentStepId = null;
              stepFinished = true;
              break;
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
          const audit = auditWorkspaceChange({ before, after, allowedPaths });

          if (!audit.ok) {
            emit('ARTIFACT_POLICY_ERROR', {
              turn_id: turnId,
              step_id: step.id,
              unauthorized: audit.unauthorized,
            }, { correlation_id: turnId });
            emit('GATE_ERROR', { step_id: step.id, reason: 'unauthorized artifact mutation' });
            emit('RUN_FAILED', { reason: 'artifact policy violation' });
            currentStepId = null;
            stepFinished = true;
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

          let missingOutput = false;
          for (const artifactId of step.writes ?? []) {
            const def = compiled.artifacts[artifactId];
            if (!manifest[artifactId]?.sha256 || !fs.existsSync(path.join(workspace, def.path))) {
              emit('GATE_ERROR', { step_id: step.id, reason: `missing required output ${artifactId}` });
              emit('RUN_FAILED', { reason: 'required output missing' });
              currentStepId = null;
              missingOutput = true;
              break;
            }
          }
          if (missingOutput) {
            stepFinished = true;
            break;
          }

          emit('TURN_COMMITTED', {
            turn_id: turnId,
            step_id: step.id,
            role_id: step.role,
            attempt,
          }, { correlation_id: turnId, idempotency_key: idempotencyKey });

          const token = transitionToken(result);
          const nextStep = step.on?.[token];
          if (!nextStep) throw new Error(`No transition from ${step.id} for token ${token}`);
          if (nextStep === '$recover') {
            emit('RECOVERY_STARTED', {
              step_id: step.id,
              turn_id: turnId,
              classification: 'SCENARIO_RECOVERY',
            });
            currentStepId = null;
            stepFinished = true;
            break;
          }
          if (nextStep === '$failed') {
            emit('RUN_FAILED', { reason: '$failed' });
            currentStepId = null;
            stepFinished = true;
            break;
          }

          emit('STATE_TRANSITION_COMMITTED', {
            from: step.id,
            to: nextStep,
            token,
          });
          currentStepId = nextStep;
          stepFinished = true;
        }
      }

      return finish();
    } finally {
      lock.release();
    }
  }

  recover({ runId }) {
    const { runDir, compiled, workspace, journal } = this.#openRun(runId);
    const lock = new RunLock(path.join(runDir, 'run.lock'));
    lock.acquire();

    const emit = (type, payload = {}, extra = {}) => {
      const event = journal.append({
        run_id: runId,
        type,
        payload,
        ...extra,
      });
      atomicWriteJson(path.join(runDir, 'state.json'), journal.replay());
      return event;
    };

    try {
      const events = journal.readAll();
      const analysis = analyzeRecovery({
        events,
        compiled,
        workspace,
      });

      if (analysis.classification === FAILURE_CLASS.CLEAN) {
        return {
          run_id: runId,
          analysis,
          state: journal.replay(),
          events,
        };
      }

      emit('RECOVERY_STARTED', {
        classification: analysis.classification,
        step_id: analysis.step_id ?? null,
        turn_id: analysis.turn_id ?? null,
        reason: analysis.reason ?? null,
      });

      if (analysis.classification === FAILURE_CLASS.POLICY_VIOLATION) {
        emit('RECOVERY_BLOCKED', {
          classification: analysis.classification,
          step_id: analysis.step_id,
          turn_id: analysis.turn_id,
          unauthorized: analysis.audit?.unauthorized ?? [],
        });
        return {
          run_id: runId,
          analysis,
          state: journal.replay(),
          events: journal.readAll(),
        };
      }

      if (analysis.classification === FAILURE_CLASS.COMMITTED_MISSING_TRANSITION) {
        const step = compiled.step_by_id[analysis.step_id];
        const token = transitionToken(analysis.result);
        const nextStep = step?.on?.[token];
        if (!nextStep || nextStep === '$recover' || nextStep === '$failed') {
          emit('RECOVERY_BLOCKED', {
            classification: analysis.classification,
            step_id: analysis.step_id,
            turn_id: analysis.turn_id,
            reason: 'committed result cannot be deterministically transitioned',
          });
        } else {
          emit('STATE_TRANSITION_COMMITTED', {
            from: analysis.step_id,
            to: nextStep,
            token,
          });
          emit('RECOVERY_RECONCILED', {
            classification: analysis.classification,
            step_id: analysis.step_id,
            turn_id: analysis.turn_id,
            next_step: nextStep,
          });
        }

        return {
          run_id: runId,
          analysis,
          state: journal.replay(),
          events: journal.readAll(),
        };
      }

      return {
        run_id: runId,
        analysis,
        state: journal.replay(),
        events: journal.readAll(),
      };
    } finally {
      lock.release();
    }
  }
}
