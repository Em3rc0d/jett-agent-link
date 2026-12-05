import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const files = fs.readdirSync('test/r2')
  .filter((name) => name.endsWith('.test.mjs'))
  .sort()
  .map((name) => path.join('test/r2', name));
const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(result.status ?? 1);
