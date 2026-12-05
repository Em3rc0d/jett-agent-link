import fs from 'node:fs';
import path from 'node:path';
import { sha256 } from './canonical.mjs';
import { ArtifactPolicyError } from './errors.mjs';

function fileHash(file) { return fs.existsSync(file) && fs.statSync(file).isFile() ? sha256(fs.readFileSync(file)) : null; }

export function artifactBaseline(workspace, scenario) {
  return Object.fromEntries(Object.entries(scenario.artifacts).map(([id, artifact]) => [id, fileHash(path.resolve(workspace, artifact.path))]));
}

export function createArtifactManifest(scenario) {
  return {
    schema_version: '0.2',
    scenario_hash: scenario.scenario_hash,
    artifacts: Object.fromEntries(Object.entries(scenario.artifacts).map(([id, artifact]) => [id, {
      artifact_id: id, path: artifact.path, owner_role: artifact.owner, revision: 0, sha256: null,
      content_type: artifact.content_type ?? null, produced_by_turn: null, status: null, history: [],
    }])),
  };
}

export function auditArtifacts({ workspace, scenario, roleId, turnId, baseline, manifest }) {
  const next = structuredClone(manifest);
  const changes = [];
  for (const [id, artifact] of Object.entries(scenario.artifacts)) {
    const before = baseline[id] ?? null;
    const after = fileHash(path.resolve(workspace, artifact.path));
    if (before === after) continue;
    if (artifact.owner !== roleId) throw new ArtifactPolicyError('ARTIFACT_OWNERSHIP_VIOLATION', `${roleId} changed ${id}, owned by ${artifact.owner}`, { artifact_id: id, before, after });
    const record = next.artifacts[id];
    if (record.sha256 && record.sha256 !== before) throw new ArtifactPolicyError('MANIFEST_DRIFT', `baseline for ${id} does not match manifest`);
    if (record.revision > 0) record.history.push({ revision: record.revision, sha256: record.sha256, status: 'superseded' });
    record.revision += 1;
    record.sha256 = after;
    record.produced_by_turn = turnId;
    record.status = after === null ? 'rejected' : 'candidate';
    changes.push({ artifact_id: id, before, after, revision: record.revision });
  }
  return { manifest: next, changes };
}
