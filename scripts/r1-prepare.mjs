import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(?:[A-Za-z]:)/, m => m.slice(1)));
const repoRoot = path.resolve(here, '..');
const seed = path.join(repoRoot, 'scenarios', 'four-agent-001', 'BRIEF.md');

function arg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function stamp() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replaceAll('-', '');
  return `R1-${date}-${crypto.randomBytes(3).toString('hex')}`;
}

const runId = arg('--run-id') ?? stamp();
const defaultOut = path.resolve(repoRoot, '..', `jett-agent-link-${runId.toLowerCase()}`);
const outDir = path.resolve(arg('--out') ?? defaultOut);

if (!fs.existsSync(seed)) {
  throw new Error(`Scenario seed missing: ${seed}`);
}
if (fs.existsSync(outDir)) {
  throw new Error(`Refusing to reuse existing run directory: ${outDir}`);
}

fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(seed, path.join(outDir, 'BRIEF.md'));

let commit = 'UNKNOWN';
const git = spawnSync('git', ['rev-parse', 'HEAD'], {
  cwd: repoRoot,
  encoding: 'utf8',
  windowsHide: true,
});
if (git.status === 0) commit = git.stdout.trim();

const manifest = `# R1 Clean-room Run

Run ID: ${runId}
Source repository: Em3rc0d/jett-agent-link
Source commit: ${commit}
Seed source: scenarios/four-agent-001/BRIEF.md
Start condition: fresh directory; only BRIEF.md and R1_RUN.md are seed inputs.
Agent-session rule: do not resume a previous Codex or Claude session for any role's first turn.
Isolation rule: Codex external MCPs/plugins disabled; Claude uses --restricted --strict-mcp-config and explicit tool allowlists.
Artifact rule: every generated artifact must reference run ID ${runId}.
`;

fs.writeFileSync(path.join(outDir, 'R1_RUN.md'), manifest, 'utf8');

const initial = fs.readdirSync(outDir).sort();
const expected = ['BRIEF.md', 'R1_RUN.md'];
if (JSON.stringify(initial) !== JSON.stringify(expected)) {
  throw new Error(`Unexpected clean-room contents: ${initial.join(', ')}`);
}

console.log(JSON.stringify({
  status: 'R1_PREPARED',
  runId,
  outDir,
  seed: path.relative(repoRoot, seed),
  sourceCommit: commit,
  files: initial,
}, null, 2));