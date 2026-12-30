import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateWWAWManifest } from '../src/core/wwawValidator';

function loadPublicJson(relPath: string): unknown {
  const fullPath = resolve(process.cwd(), 'public', relPath);
  return JSON.parse(readFileSync(fullPath, 'utf-8'));
}

describe('WWAW Spec Validator', () => {
  it('validates CivicGrid /agent-manifest.json with 100% score when CORS * is present', () => {
    const manifest = loadPublicJson('agent-manifest.json');
    const report = validateWWAWManifest(manifest, '*');

    expect(report.valid).toBe(true);
    expect(report.score).toBe(100);
    expect(report.manifestName).toBe('CivicGrid');
    expect(report.networkCount).toBeGreaterThanOrEqual(1);
    expect(report.agentCount).toBe(4);
    expect(report.toolCount).toBe(4);
  });

  it('validates all federated peer hub manifests in public/agents/', () => {
    const peerFiles = [
      'agents/food-pantry.json',
      'agents/medical-triage.json',
      'agents/shelter-warmth.json',
    ];

    for (const file of peerFiles) {
      const manifest = loadPublicJson(file);
      const report = validateWWAWManifest(manifest, '*');
      expect(report.valid).toBe(true);
      expect(report.toolCount).toBeGreaterThanOrEqual(1);
      expect(report.networkCount).toBeGreaterThanOrEqual(1);
    }
  });

  it('fails validation when front_agent and networks are missing', () => {
    const report = validateWWAWManifest({ name: 'Broken Site', description: 'No agents' }, null);
    expect(report.valid).toBe(false);
    expect(report.score).toBeLessThan(60);
    expect(report.checks.some((c) => c.id === 'front-agent' && c.status === 'fail')).toBe(true);
  });

  it('rejects non-object JSON roots cleanly', () => {
    const report = validateWWAWManifest(['not', 'an', 'object'], null);
    expect(report.valid).toBe(false);
    expect(report.score).toBe(0);
  });
});
