import fs from 'node:fs';
import { RunLock } from '../../../src/r2/run-lock.mjs';

const [file, startText, delayText = '0', attemptsText = '80'] = process.argv.slice(2);
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
wait(Math.max(0, Number(startText) + Number(delayText) - Date.now()));
const result = { acquired: 0, overlap: 0, invalid: 0, raw: 0, release: 0, errors: [] };
const marker = `${file}.critical`;
for (let attempt = 0; attempt < Number(attemptsText); attempt += 1) {
  const lock = new RunLock(file);
  try {
    lock.acquire();
    result.acquired += 1;
    try { fs.writeFileSync(marker, `${process.pid}\n`, { flag: 'wx' }); }
    catch (error) { if (error.code === 'EEXIST') result.overlap += 1; else result.raw += 1; }
    wait(2);
    try { if (fs.existsSync(marker) && fs.readFileSync(marker, 'utf8').trim() === String(process.pid)) fs.rmSync(marker); } catch { result.raw += 1; }
    try { lock.release(); } catch (error) { result.release += 1; result.errors.push(`${error.code}:${error.details?.fs_code ?? ''}`); if (!error.code) result.raw += 1; }
  } catch (error) {
    if (error.code === 'INVALID_LOCK') result.invalid += 1;
    else if (!['LOCK_HELD', 'LOCK_GUARD_HELD'].includes(error.code)) { result.raw += 1; result.errors.push(`${error.code}:${error.details?.fs_code ?? ''}`); }
  }
  wait((attempt % 3) + 1);
}
process.stdout.write(`${JSON.stringify(result)}\n`);
