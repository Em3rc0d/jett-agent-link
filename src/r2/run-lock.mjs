import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { LockError } from './errors.mjs';

function lockError(code, message, error) {
  if (error instanceof LockError) return error;
  return new LockError(code, message, error ? { fs_code: error.code, cause: error.message } : undefined);
}

function processState(pid) {
  try { process.kill(pid, 0); return 'alive'; }
  catch (error) {
    if (error.code === 'ESRCH') return 'dead';
    if (error.code === 'EPERM') return 'alive';
    throw lockError('LOCK_LIVENESS_UNKNOWN', `cannot prove process ${pid} is dead`, error);
  }
}

function validateOwner(owner) {
  if (!owner || typeof owner !== 'object' || Array.isArray(owner) || !Number.isInteger(owner.pid) || owner.pid <= 0 ||
      typeof owner.hostname !== 'string' || !owner.hostname || typeof owner.token !== 'string' || !owner.token ||
      typeof owner.acquired_at !== 'string' || typeof owner.runtime_version !== 'string') {
    throw new LockError('INVALID_LOCK', 'existing lock metadata is invalid');
  }
  return owner;
}

export class RunLock {
  constructor(file, { pid = process.pid, hostname = os.hostname(), clock = () => new Date().toISOString(), runtimeVersion = '0.2-i0', token = crypto.randomUUID(), guardTimeoutMs = 5000 } = {}) {
    this.file = file;
    this.ownerFile = path.join(file, 'owner.json');
    this.guardFile = `${file}.guard`;
    this.metadata = { pid, hostname, acquired_at: clock(), runtime_version: runtimeVersion, token };
    this.guardTimeoutMs = guardTimeoutMs;
    this.held = false;
  }

  #acquireGuard(timeoutMs = this.guardTimeoutMs) {
    const deadline = Date.now() + timeoutMs;
    const retryable = new Set(['EEXIST', 'EPERM', 'EBUSY', 'EACCES']);
    while (true) {
      try { fs.writeFileSync(this.guardFile, `${this.metadata.token}\n`, { flag: 'wx' }); return; }
      catch (error) {
        if (!retryable.has(error.code)) throw lockError('LOCK_GUARD_ERROR', 'could not acquire the run-lock guard', error);
        if (Date.now() >= deadline) {
          if (error.code === 'EEXIST') throw new LockError('LOCK_GUARD_HELD', 'run-lock guard did not become available');
          throw lockError('LOCK_GUARD_ERROR', 'transient guard creation error persisted until the deadline', error);
        }
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2);
      }
    }
  }

  #releaseGuard() {
    try {
      const token = fs.readFileSync(this.guardFile, 'utf8').trim();
      if (token !== this.metadata.token) throw new LockError('LOCK_GUARD_OWNERSHIP_LOST', 'run-lock guard belongs to another process');
      fs.rmSync(this.guardFile);
    } catch (error) { throw lockError('LOCK_GUARD_RELEASE_FAILED', 'could not release the run-lock guard', error); }
  }

  #readOwner() {
    let owner;
    try { owner = JSON.parse(fs.readFileSync(this.ownerFile, 'utf8')); }
    catch (error) { throw lockError('INVALID_LOCK', 'existing lock metadata is unreadable', error); }
    return validateOwner(owner);
  }

  #createFresh() {
    try {
      fs.mkdirSync(this.file);
      fs.writeFileSync(this.ownerFile, `${JSON.stringify(this.metadata, null, 2)}\n`, { flag: 'wx' });
    } catch (error) {
      try { if (fs.existsSync(this.file) && fs.readdirSync(this.file).length === 0) fs.rmdirSync(this.file); } catch {}
      throw lockError('LOCK_CREATE_FAILED', 'could not create the run lock', error);
    }
  }

  #removeDirectory(code, message) {
    const retired = `${this.file}.retired-${this.metadata.token}`;
    try {
      fs.renameSync(this.file, retired);
      fs.rmSync(path.join(retired, 'owner.json'));
      fs.rmdirSync(retired);
    } catch (error) { throw lockError(code, message, error); }
  }

  acquire() {
    try { fs.mkdirSync(path.dirname(this.file), { recursive: true }); }
    catch (error) { throw lockError('LOCK_PARENT_ERROR', 'could not create the lock parent directory', error); }
    this.#acquireGuard();
    let operationError;
    try {
      if (!fs.existsSync(this.file)) {
        this.#createFresh();
      } else {
        const owner = this.#readOwner();
        if (owner.hostname !== this.metadata.hostname) throw new LockError('LOCK_HELD', 'lock belongs to another host', owner);
        if (processState(owner.pid) !== 'dead') throw new LockError('LOCK_HELD', 'run already has a live writer', owner);
        this.#removeDirectory('LOCK_STALE_REMOVE_FAILED', 'could not remove the proven-dead stale lock');
        this.#createFresh();
      }
      this.held = true;
    } catch (error) { operationError = lockError('LOCK_ACQUIRE_FAILED', 'could not acquire the run lock', error); }
    try { this.#releaseGuard(); }
    catch (error) { if (!operationError) operationError = error; }
    if (operationError) throw operationError;
    return this.metadata;
  }

  release() {
    if (!this.held) return;
    this.#acquireGuard(Math.max(this.guardTimeoutMs, 5000));
    let operationError;
    try {
      const owner = this.#readOwner();
      if (owner.token !== this.metadata.token || owner.pid !== this.metadata.pid || owner.hostname !== this.metadata.hostname) throw new LockError('LOCK_OWNERSHIP_LOST', 'refusing to remove a lock owned by another writer');
      this.#removeDirectory('LOCK_RELEASE_FAILED', 'could not release the run lock');
      this.held = false;
    } catch (error) {
      try { if (!fs.existsSync(this.file)) this.held = false; } catch {}
      operationError = lockError('LOCK_RELEASE_FAILED', 'could not release the run lock', error);
    }
    try { this.#releaseGuard(); }
    catch (error) { if (!operationError) operationError = error; }
    if (operationError) throw operationError;
  }
}
