import { describe, expect, it } from 'vitest';
import { validateWWAWManifest } from './wwawValidator';

describe('wwawValidator', () => {
  it('passes a compliant WWAW MVP-1.0 manifest with wildcard CORS header', () => {
    const report = validateWWAWManifest(
      '/agent-manifest.json',
      {
        spec_version: 'wwaw-mvp-1.0',
        name: 'CivicGrid',
        version: '1.0.0',
        cors_enabled: true,
        front_agent: {
          id: 'civicgrid-front',
          name: 'CivicGrid Coordinator',
          role: 'front_agent',
          tools: [
            {
              name: 'submit_aid_request',
              inputSchema: { type: 'object', properties: {} },
            },
          ],
        },
        networks: [{ id: 'mutual-aid-dispatch', entry_agent: 'civicgrid-front', agents: [] }],
        byok: { client_side_only: true },
      },
      '*',
    );

    expect(report.valid).toBe(true);
    expect(report.specVersion).toBe('wwaw-mvp-1.0');
    expect(report.toolCount).toBe(1);
    expect(report.networkCount).toBe(1);
    expect(report.checks.every((c) => c.status === 'pass')).toBe(true);
  });

  it('fails an invalid manifest missing front_agent and networks', () => {
    const report = validateWWAWManifest(
      'https://broken.example/agent-manifest.json',
      { name: 'Broken Site' },
      null,
    );

    expect(report.valid).toBe(false);
    expect(report.checks.some((c) => c.id === 'front-agent' && c.status === 'fail')).toBe(true);
    expect(report.checks.some((c) => c.id === 'networks' && c.status === 'fail')).toBe(true);
  });

  it('fails when root JSON is not an object', () => {
    const report = validateWWAWManifest('https://bad.example/m.json', ['not', 'an', 'object'], null);
    expect(report.valid).toBe(false);
    expect(report.checks[0]?.id).toBe('json-object');
  });
});
