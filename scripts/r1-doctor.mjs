import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const isWin = process.platform === 'win32';
const jsonMode = process.argv.includes('--json');

function q(value) {
  return '"' + String(value).replace(/"/g, '""') + '"';
}

function commandExists(command) {
  if (path.isAbsolute(command)) return fs.existsSync(command);
  const probe = spawnSync(isWin ? 'where.exe' : 'which', [command], {
    encoding: 'utf8',
    windowsHide: true,
  });
  return probe.status === 0;
}

function findFirst(candidates) {
  return candidates.filter(Boolean).find(commandExists) ?? null;
}

function run(command, args = []) {
  if (!command) return { status: 127, stdout: '', stderr: 'not found' };
  if (isWin && command.toLowerCase().endsWith('.cmd')) {
    const line = [q(command), ...args.map(q)].join(' ');
    const result = spawnSync('cmd.exe', ['/d', '/s', '/c', line], {
      encoding: 'utf8',
      windowsHide: true,
    });
    return {
      status: result.status ?? 1,
      stdout: (result.stdout ?? '').trim(),
      stderr: (result.stderr ?? '').trim(),
    };
  }
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    windowsHide: true,
  });
  return {
    status: result.status ?? 1,
    stdout: (result.stdout ?? '').trim(),
    stderr: (result.stderr ?? '').trim(),
  };
}

const appData = process.env.APPDATA;
const claude = findFirst(isWin ? [
  appData && path.join(appData, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'),
  appData && path.join(appData, 'npm', 'claude.cmd'),
  'claude',
] : ['claude']);

const codex = findFirst(isWin ? [
  appData && path.join(
    appData, 'npm', 'node_modules', '@openai', 'codex', 'node_modules',
    '@openai', 'codex-win32-x64', 'vendor', 'x86_64-pc-windows-msvc', 'bin', 'codex.exe'
  ),
  appData && path.join(appData, 'npm', 'codex.exe'),
  'codex',
] : ['codex']);

const git = findFirst(isWin ? [
  'C:\\Program Files\\Git\\cmd\\git.exe',
  'git',
] : ['git']);

const edge = isWin ? findFirst([
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
]) : null;

const nodeMajor = Number(process.versions.node.split('.')[0]);
const claudeVersion = run(claude, ['--version']);
const claudeAuth = run(claude, ['auth', 'status']);
const codexVersion = run(codex, ['--version']);
const codexAuth = run(codex, ['login', 'status']);
const gitVersion = run(git, ['--version']);

let claudeLoggedIn = false;
try {
  claudeLoggedIn = Boolean(JSON.parse(claudeAuth.stdout).loggedIn);
} catch {
  claudeLoggedIn = /logged.?in|claude\.ai/i.test(claudeAuth.stdout);
}

const result = {
  node: {
    ok: nodeMajor >= 20,
    version: process.version,
  },
  git: {
    ok: gitVersion.status === 0,
    path: git,
    version: gitVersion.stdout,
  },
  claude: {
    ok: claudeVersion.status === 0 && claudeLoggedIn,
    path: claude,
    version: claudeVersion.stdout,
    authenticated: claudeLoggedIn,
  },
  codex: {
    ok: codexVersion.status === 0 && codexAuth.status === 0,
    path: codex,
    version: codexVersion.stdout,
    auth: codexAuth.stdout,
  },
  edge: {
    ok: Boolean(edge),
    path: edge,
    required: false,
  },
};

result.ok = result.node.ok && result.git.ok && result.claude.ok && result.codex.ok;

if (jsonMode) {
  console.log(JSON.stringify(result, null, 2));
} else {
  for (const [name, item] of Object.entries(result)) {
    if (name === 'ok') continue;
    console.log(`${item.ok ? 'PASS' : item.required === false ? 'INFO' : 'FAIL'} ${name}`);
    if (item.version) console.log(`  ${item.version}`);
    if (item.path) console.log(`  ${item.path}`);
    if (name === 'codex' && item.auth) console.log(`  ${item.auth}`);
  }
  console.log(result.ok ? 'R1 DOCTOR PASS' : 'R1 DOCTOR FAIL');
}

process.exitCode = result.ok ? 0 : 1;