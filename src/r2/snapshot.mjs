import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function writeSnapshotAtomic(file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.${crypto.randomUUID()}.tmp`);
  const data = `${JSON.stringify(state, null, 2)}\n`;
  const fd = fs.openSync(temporary, 'wx');
  try {
    fs.writeFileSync(fd, data);
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
  try { fs.renameSync(temporary, file); } catch (error) {
    if (process.platform === 'win32' && fs.existsSync(file)) {
      fs.rmSync(file);
      fs.renameSync(temporary, file);
    } else throw error;
  } finally {
    if (fs.existsSync(temporary)) fs.rmSync(temporary);
  }
}
