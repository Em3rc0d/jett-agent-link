import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { FakeDeterministicAdapter, LockError, RunLock, writeSnapshotAtomic } from '../../src/r2/index.mjs';

test('fake adapter is deterministic and explicitly offline', () => {
  const adapter = new FakeDeterministicAdapter();
  const turn = { run_id: 'r', step_id: 'build', attempt: 1, writes: ['output'] };
  assert.deepEqual(adapter.startSession(turn), adapter.startSession(turn));
  assert.deepEqual(adapter.probe(), { available: true, provider: 'fake', network: false });
});

test('single-run lock excludes a second live writer', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-lock-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const file = path.join(directory, 'run.lock');
  const first = new RunLock(file); first.acquire();
  t.after(() => { if (first.held) first.release(); });
  assert.throws(() => new RunLock(file).acquire(), LockError);
  first.release();
  assert.equal(fs.existsSync(file), false);
});

async function exitedPid() {
  const child = spawn(process.execPath, ['-e', '']);
  const pid = child.pid; await once(child, 'exit'); return pid;
}

function staleLock(file, pid, overrides = {}) {
  fs.mkdirSync(file);
  fs.writeFileSync(path.join(file, 'owner.json'), JSON.stringify({ pid, hostname: os.hostname(), acquired_at: '2026-12-04T00:00:00.000Z', runtime_version: '0.2-i0', token: 'stale-token', ...overrides }));
}

test('proven stale lock takeover succeeds and malformed or foreign locks fail closed', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-lock-stale-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const dead = await exitedPid();
  let file = path.join(directory, 'stale'); staleLock(file, dead);
  const replacement = new RunLock(file); replacement.acquire(); replacement.release();

  file = path.join(directory, 'invalid'); staleLock(file, 'abc');
  assert.throws(() => new RunLock(file).acquire(), (error) => error instanceof LockError && error.code === 'INVALID_LOCK');
  file = path.join(directory, 'foreign'); staleLock(file, dead, { hostname: 'another-host' });
  assert.throws(() => new RunLock(file).acquire(), (error) => error instanceof LockError && error.code === 'LOCK_HELD');
});

test('stale takeover race yields exactly one owner and never loses ownership', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-lock-race-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const file = path.join(directory, 'run.lock'); staleLock(file, await exitedPid());
  const start = Date.now() + 800;
  const worker = path.resolve('test/r2/fixtures/lock-worker.mjs');
  const children = Array.from({ length: 8 }, () => spawn(process.execPath, [worker, file, String(start)], { stdio: ['ignore', 'pipe', 'pipe'] }));
  const outputs = await Promise.all(children.map(async (child) => {
    let output = ''; child.stdout.on('data', (chunk) => { output += chunk; });
    await once(child, 'exit'); return output;
  }));
  assert.equal(outputs.filter((output) => output.includes('ACQUIRED')).length, 1, outputs.join('|'));
  assert.equal(outputs.filter((output) => output.includes('RELEASED')).length, 1, outputs.join('|'));
});

test('repeated churn with late contenders has no overlap, invalid cascade, or leftover lock', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-lock-churn-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const worker = path.resolve('test/r2/fixtures/lock-churn-worker.mjs');
  async function runRound(round) {
    const file = path.join(directory, `run-${round}.lock`); staleLock(file, await exitedPid());
    const start = Date.now() + 400;
    const children = Array.from({ length: 10 }, (_, index) => spawn(process.execPath, [worker, file, String(start), index >= 6 ? '100' : '0', '30'], { stdio: ['ignore', 'pipe', 'pipe'] }));
    const results = await Promise.all(children.map(async (child) => {
      let output = ''; child.stdout.on('data', (chunk) => { output += chunk; });
      await once(child, 'exit'); return JSON.parse(output.trim());
    }));
    const total = (field) => results.reduce((sum, result) => sum + result[field], 0);
    assert.ok(total('acquired') > 5, JSON.stringify(results));
    assert.equal(total('overlap'), 0, JSON.stringify(results));
    assert.equal(total('invalid'), 0, JSON.stringify(results));
    assert.equal(total('raw'), 0, JSON.stringify(results));
    assert.equal(total('release'), 0, JSON.stringify(results));
    assert.equal(fs.existsSync(file), false);
    assert.equal(fs.existsSync(`${file}.guard`), false);
    assert.equal(fs.existsSync(`${file}.critical`), false);
  }
  for (let batch = 0; batch < 5; batch += 1) {
    await Promise.all([runRound(batch * 2), runRound(batch * 2 + 1)]);
  }
});

test('release refuses ownership-token mismatch', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-lock-owner-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const file = path.join(directory, 'run.lock'); const lock = new RunLock(file); lock.acquire();
  const ownerFile = path.join(file, 'owner.json'); const owner = JSON.parse(fs.readFileSync(ownerFile, 'utf8')); owner.token = 'other'; fs.writeFileSync(ownerFile, JSON.stringify(owner));
  assert.throws(() => lock.release(), (error) => error instanceof LockError && error.code === 'LOCK_OWNERSHIP_LOST');
});

test('orphaned sibling guard fails closed and release filesystem failures are typed', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-lock-guard-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const guarded = path.join(directory, 'guarded.lock'); fs.writeFileSync(`${guarded}.guard`, 'orphan\n');
  assert.throws(() => new RunLock(guarded, { guardTimeoutMs: 20 }).acquire(), (error) => error instanceof LockError && error.code === 'LOCK_GUARD_HELD');

  const file = path.join(directory, 'release.lock'); const lock = new RunLock(file); lock.acquire();
  fs.writeFileSync(path.join(file, 'foreign'), 'simulated filesystem obstruction');
  assert.throws(() => lock.release(), (error) => error instanceof LockError && error.code === 'LOCK_RELEASE_FAILED');
  assert.equal(fs.existsSync(file), false, 'canonical lock path remains usable after typed cleanup failure');
  const next = new RunLock(file); next.acquire(); next.release();
});

test('guard creation retries Windows transient codes within a bounded deadline', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-lock-transient-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const originalWrite = fs.writeFileSync;
  t.after(() => { fs.writeFileSync = originalWrite; });
  const transientFile = path.join(directory, 'transient.lock');
  let failures = 0;
  fs.writeFileSync = function patched(file, ...args) {
    if (file === `${transientFile}.guard` && failures < 3) {
      failures += 1; const error = new Error('simulated transient'); error.code = ['EPERM', 'EBUSY', 'EACCES'][failures - 1]; throw error;
    }
    return originalWrite.call(this, file, ...args);
  };
  const lock = new RunLock(transientFile, { guardTimeoutMs: 100 }); lock.acquire(); lock.release();
  assert.equal(failures, 3);

  for (const code of ['EPERM', 'EBUSY', 'EACCES']) {
    const file = path.join(directory, `${code}.lock`);
    fs.writeFileSync = function persistent(target, ...args) {
      if (target === `${file}.guard`) { const error = new Error('persistent transient'); error.code = code; throw error; }
      return originalWrite.call(this, target, ...args);
    };
    assert.throws(() => new RunLock(file, { guardTimeoutMs: 10 }).acquire(), (error) => error instanceof LockError && error.code === 'LOCK_GUARD_ERROR' && error.details?.fs_code === code);
  }
  fs.writeFileSync = originalWrite;
});

test('derived snapshot is replaced atomically without leftover temporary files', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-state-'));
  t.after(() => fs.rmSync(directory, { recursive: true }));
  const file = path.join(directory, 'state.json');
  writeSnapshotAtomic(file, { status: 'CREATED' });
  writeSnapshotAtomic(file, { status: 'RUNNING' });
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { status: 'RUNNING' });
  assert.deepEqual(fs.readdirSync(directory), ['state.json']);
});
