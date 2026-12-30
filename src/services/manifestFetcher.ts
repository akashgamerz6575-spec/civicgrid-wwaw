import type { WWAWValidationReport } from '../domain/types';
import { validateWWAWManifest } from '../domain/wwawValidator';

export interface ManifestFetchResult {
  report: WWAWValidationReport;
  rawJsonText: string;
  httpStatus: number;
}

export async function fetchAndValidateManifest(url: string): Promise<ManifestFetchResult> {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new Error('Enter a manifest URL such as /agent-manifest.json');
  }

  const response = await fetch(trimmed, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  const corsHeader = response.headers.get('access-control-allow-origin');
  const rawText = await response.text();

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`Response from ${trimmed} (HTTP ${response.status}) is not valid JSON.`);
  }

  const report = validateWWAWManifest(trimmed, parsed, corsHeader);
  return {
    report,
    rawJsonText: JSON.stringify(parsed, null, 2),
    httpStatus: response.status,
  };
}
