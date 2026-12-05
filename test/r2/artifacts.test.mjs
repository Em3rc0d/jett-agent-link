import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { artifactBaseline, auditArtifacts, compileScenario, createArtifactManifest, ArtifactPolicyError } from '../../src/r2/index.mjs';
import { capabilityEvidence, scenario } from './helpers.mjs';

test('detects artifact ownership violations and records valid revisions', (t) => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'jett-artifact-'));
  t.after(() => fs.rmSync(workspace, { recursive: true }));
  const compiled = compileScenario(scenario(), capabilityEvidence);
  const manifest = createArtifactManifest(compiled);
  const baseline = artifactBaseline(workspace, compiled);
  fs.writeFileSync(path.join(workspace, 'review.txt'), 'unauthorized');
  assert.throws(() => auditArtifacts({ workspace, scenario: compiled, roleId: 'developer', turnId: 'turn-1', baseline, manifest }), ArtifactPolicyError);
  fs.rmSync(path.join(workspace, 'review.txt'));
  fs.writeFileSync(path.join(workspace, 'output.txt'), 'deterministic');
  const result = auditArtifacts({ workspace, scenario: compiled, roleId: 'developer', turnId: 'turn-1', baseline, manifest });
  assert.equal(result.manifest.artifacts.output.revision, 1);
  assert.equal(result.manifest.artifacts.output.owner_role, 'developer');
  assert.equal(result.manifest.artifacts.output.sha256.length, 64);
});
