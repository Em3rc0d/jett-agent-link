import { RunLock } from '../../../src/r2/run-lock.mjs';

const [file, startText] = process.argv.slice(2);
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
wait(Math.max(0, Number(startText) - Date.now()));
const lock = new RunLock(file);
try {
  lock.acquire();
  process.stdout.write('ACQUIRED\n');
  wait(1200);
  lock.release();
  process.stdout.write('RELEASED\n');
} catch (error) {
  process.stdout.write(`REJECTED:${error.code}\n`);
}
