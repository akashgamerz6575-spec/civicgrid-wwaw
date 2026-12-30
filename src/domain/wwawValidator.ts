import type { WWAWCheckResult, WWAWValidationReport } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateWWAWManifest(
  url: string,
  rawJson: unknown,
  corsHeader: string | null,
): WWAWValidationReport {
  const checks: WWAWCheckResult[] = [];

  if (!isRecord(rawJson)) {
    return {
      url,
      valid: false,
      specVersion: null,
      siteName: null,
      frontAgentId: null,
      toolCount: 0,
      networkCount: 0,
      peerCount: 0,
      corsHeader,
      checks: [
        {
          id: 'json-object',
          label: 'JSON Object Root',
          status: 'fail',
          detail: 'Manifest root must be a JSON object.',
        },
      ],
      rawSummary: { tools: [], networks: [], peers: [] },
    };
  }

  const specVersion = typeof rawJson['spec_version'] === 'string' ? rawJson['spec_version'] : null;
  const siteName = typeof rawJson['name'] === 'string' ? rawJson['name'] : null;

  checks.push({
    id: 'spec-version',
    label: 'WWAW Spec Version',
    status: specVersion && specVersion.startsWith('wwaw-') ? 'pass' : 'fail',
    detail: specVersion ? `Found spec_version="${specVersion}".` : 'Missing spec_version.',
  });

  checks.push({
    id: 'site-identity',
    label: 'Site Identity (name + version)',
    status: siteName && typeof rawJson['version'] === 'string' ? 'pass' : 'fail',
    detail: siteName
      ? `Name="${siteName}", version="${String(rawJson['version'] ?? 'missing')}".`
      : 'Missing required name or version field.',
  });

  const frontAgent = rawJson['front_agent'];
  let frontAgentId: string | null = null;
  const toolNames: string[] = [];

  if (isRecord(frontAgent)) {
    frontAgentId = typeof frontAgent['id'] === 'string' ? frontAgent['id'] : null;
    const roleOk = frontAgent['role'] === 'front_agent';
    const tools = Array.isArray(frontAgent['tools']) ? frontAgent['tools'] : [];

    for (const tool of tools) {
      if (isRecord(tool) && typeof tool['name'] === 'string') {
        toolNames.push(tool['name']);
      }
    }

    checks.push({
      id: 'front-agent',
      label: 'Front Agent Definition',
      status: frontAgentId && roleOk ? 'pass' : 'fail',
      detail:
        frontAgentId && roleOk
          ? `front_agent="${frontAgentId}" with role="front_agent".`
          : 'front_agent must include id and role="front_agent".',
    });

    const allSchemasValid =
      tools.length > 0 &&
      tools.every(
        (t) =>
          isRecord(t) &&
          typeof t['name'] === 'string' &&
          isRecord(t['inputSchema']) &&
          t['inputSchema']['type'] === 'object',
      );

    checks.push({
      id: 'tool-schemas',
      label: 'Tool JSON Schemas',
      status: allSchemasValid ? 'pass' : tools.length > 0 ? 'warn' : 'fail',
      detail: `${tools.length} tool(s) declared${allSchemasValid ? ' with valid object inputSchema.' : '; check inputSchema.type="object".'}`,
    });
  } else {
    checks.push({
      id: 'front-agent',
      label: 'Front Agent Definition',
      status: 'fail',
      detail: 'Missing front_agent object.',
    });
    checks.push({
      id: 'tool-schemas',
      label: 'Tool JSON Schemas',
      status: 'fail',
      detail: 'Cannot validate tools without front_agent.',
    });
  }

  const networks = Array.isArray(rawJson['networks']) ? rawJson['networks'] : [];
  const networkIds: string[] = [];
  for (const net of networks) {
    if (isRecord(net) && typeof net['id'] === 'string') {
      networkIds.push(net['id']);
    }
  }

  checks.push({
    id: 'networks',
    label: 'Agent Networks',
    status: networks.length > 0 ? 'pass' : 'fail',
    detail:
      networks.length > 0
        ? `${networks.length} network(s): ${networkIds.join(', ')}.`
        : 'At least one entry in networks[] is required.',
  });

  const peers = Array.isArray(rawJson['peer_manifests']) ? rawJson['peer_manifests'] : [];
  const peerNames: string[] = [];
  for (const peer of peers) {
    if (isRecord(peer) && typeof peer['id'] === 'string') {
      peerNames.push(peer['id']);
    }
  }

  const corsOk =
    corsHeader === '*' ||
    (typeof corsHeader === 'string' && corsHeader.length > 0) ||
    rawJson['cors_enabled'] === true;

  checks.push({
    id: 'cors-header',
    label: 'CORS Cross-Origin Header',
    status: corsHeader === '*' ? 'pass' : corsOk ? 'warn' : 'fail',
    detail: corsHeader
      ? `HTTP Access-Control-Allow-Origin: ${corsHeader}`
      : rawJson['cors_enabled'] === true
        ? 'Manifest declares cors_enabled=true (HTTP header not exposed on same-origin or blocked).'
        : 'Missing Access-Control-Allow-Origin header.',
  });

  const byok = isRecord(rawJson['byok']) ? rawJson['byok'] : null;
  checks.push({
    id: 'byok-client',
    label: 'BYOK Client-Side Support',
    status: byok && byok['client_side_only'] === true ? 'pass' : 'warn',
    detail:
      byok && byok['client_side_only'] === true
        ? 'Client-side BYOK configured.'
        : 'Optional byok.client_side_only metadata not declared.',
  });

  const hasFail = checks.some((c) => c.status === 'fail');

  return {
    url,
    valid: !hasFail,
    specVersion,
    siteName,
    frontAgentId,
    toolCount: toolNames.length,
    networkCount: networkIds.length,
    peerCount: peerNames.length,
    corsHeader,
    checks,
    rawSummary: {
      tools: toolNames,
      networks: networkIds,
      peers: peerNames,
    },
  };
}
