import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export class RunLock {
  constructor(lockPath) {
    this.lockPath = lockPath;
    this.held = false;
  }

  acquire() {
    fs.mkdirSync(path.dirname(this.lockPath), { recursive: true });
    try {
      const fd = fs.openSync(this.lockPath, 'wx');
      const metadata = {
        pid: process.pid,
        host: os.hostname(),
        acquired_at: new Date().toISOString(),
      };
      fs.writeFileSync(fd, JSON.stringify(metadata, null, 2));
      fs.closeSync(fd);
      this.held = true;
      return metadata;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      let existing = null;
      try {
        existing = JSON.parse(fs.readFileSync(this.lockPath, 'utf8'));
      } catch {
        throw new Error('Run lock exists but is unreadable; fail closed');
      }
      if (existing.host === os.hostname() && !processAlive(existing.pid)) {
        fs.unlinkSync(this.lockPath);
        return this.acquire();
      }
      throw new Error(`Run lock already held by pid ${existing.pid} on ${existing.host}`);
    }
  }

  release() {
    if (!this.held) return;
    try {
      fs.unlinkSync(this.lockPath);
    } finally {
      this.held = false;
    }
  }
}
