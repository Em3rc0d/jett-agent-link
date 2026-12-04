import fs from 'node:fs';
import path from 'node:path';
import { sha256 } from './canonical.mjs';

function walk(dir, root = dir, out = {}) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    const relative = path.relative(root, absolute).replaceAll('\\', '/');
    if (entry.isDirectory()) walk(absolute, root, out);
    else if (entry.isFile()) out[relative] = sha256(fs.readFileSync(absolute));
  }
  return out;
}

export function snapshotWorkspace(workspace) {
  return walk(workspace);
}

export function diffSnapshots(before, after) {
  const paths = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed = [];
  for (const file of [...paths].sort()) {
    const a = before[file] ?? null;
    const b = after[file] ?? null;
    if (a !== b) changed.push({ path: file, before: a, after: b });
  }
  return changed;
}

export function auditWorkspaceChange({ before, after, allowedPaths }) {
  const changed = diffSnapshots(before, after);
  const allowed = new Set(allowedPaths);
  const unauthorized = changed.filter((item) => !allowed.has(item.path));
  return { changed, unauthorized, ok: unauthorized.length === 0 };
}

export function buildArtifactManifest({ scenario, workspace, previous = {} }) {
  const snapshot = snapshotWorkspace(workspace);
  const next = structuredClone(previous);

  for (const [artifactId, def] of Object.entries(scenario.artifacts)) {
    const currentHash = snapshot[def.path] ?? null;
    const prior = next[artifactId] ?? null;
    if (!currentHash) {
      if (!prior) {
        next[artifactId] = {
          artifact_id: artifactId,
          path: def.path,
          owner_role: def.owner,
          revision: 0,
          sha256: null,
          status: def.optional ? 'candidate' : 'missing',
          history: [],
        };
      }
      continue;
    }

    if (!prior || prior.sha256 !== currentHash) {
      const revision = prior ? prior.revision + 1 : 1;
      const history = prior?.history ? [...prior.history] : [];
      if (prior?.sha256) history.push({ revision: prior.revision, sha256: prior.sha256, status: 'superseded' });
      next[artifactId] = {
        artifact_id: artifactId,
        path: def.path,
        owner_role: def.owner,
        revision,
        sha256: currentHash,
        status: 'accepted',
        history,
      };
    }
  }

  return next;
}
