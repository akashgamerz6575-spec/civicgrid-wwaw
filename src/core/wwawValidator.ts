import { ValidationCheck, ValidationReport, WWAWManifest, WWAWToolSchema } from './types';

/**
 * Validates any parsed JSON object against the Worldwide Agentic Web (WWAW) MVP Specification.
 */
export function validateWWAWManifest(
  raw: unknown,
  corsHeader: string | null = null
): ValidationReport {
  const checks: ValidationCheck[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      score: 0,
      manifestName: 'Invalid JSON',
      specVersion: 'unknown',
      corsHeader,
      frontAgentName: null,
      networkCount: 0,
      agentCount: 0,
      toolCount: 0,
      tools: [],
      checks: [
        {
          id: 'root-object',
          label: 'Valid JSON Object',
          status: 'fail',
          detail: 'Manifest root must be a JSON object.',
        },
      ],
    };
  }

  const manifest = raw as WWAWManifest;
  const manifestName = typeof manifest.name === 'string' && manifest.name.trim()
    ? manifest.name.trim()
    : 'Unnamed Agentic Site';
  const specVersion = typeof manifest.spec_version === 'string' && manifest.spec_version.trim()
    ? manifest.spec_version.trim()
    : 'unspecified';

  // 1. Site metadata
  const hasMetadata = Boolean(manifest.name && manifest.description);
  checks.push({
    id: 'metadata',
    label: 'Site Identity (name & description)',
    status: hasMetadata ? 'pass' : 'fail',
    detail: hasMetadata
      ? `Identified "${manifestName}" (${specVersion}).`
      : 'Missing required "name" or "description" field.',
  });

  // 2. front_agent check
  const frontAgent = manifest.front_agent;
  const hasFrontAgent = Boolean(
    frontAgent && (frontAgent.id || frontAgent.name) && frontAgent.description
  );
  checks.push({
    id: 'front-agent',
    label: 'WWAW front_agent Definition',
    status: hasFrontAgent ? 'pass' : 'fail',
    detail: hasFrontAgent
      ? `Entry agent "${frontAgent?.name || frontAgent?.id}" declared.`
      : 'Missing "front_agent" with id/name and description.',
  });

  // 3. Tools & JSON Schemas
  const tools: WWAWToolSchema[] = Array.isArray(frontAgent?.tools) ? frontAgent.tools : [];
  const validTools = tools.filter((t) => Boolean(t && t.name));
  const toolsWithSchemas = validTools.filter(
    (t) => t.inputSchema && typeof t.inputSchema === 'object'
  );
  checks.push({
    id: 'tools',
    label: 'Tool Declarations & JSON Schemas',
    status:
      validTools.length === 0
        ? 'warn'
        : toolsWithSchemas.length === validTools.length
          ? 'pass'
          : 'warn',
    detail:
      validTools.length === 0
        ? 'No tools declared on front_agent (recommended for WebMCP/MCP interoperability).'
        : `${validTools.length} tool(s) declared; ${toolsWithSchemas.length} include inputSchema.`,
  });

  // 4. Networks / multi-agent topology
  const networks = Array.isArray(manifest.networks) ? manifest.networks : [];
  const agentCount = networks.reduce(
    (acc, net) => acc + (Array.isArray(net.agents) ? net.agents.length : 0),
    0
  );
  checks.push({
    id: 'networks',
    label: 'Agent Networks Topology',
    status: networks.length > 0 && agentCount > 0 ? 'pass' : networks.length > 0 ? 'warn' : 'fail',
    detail:
      networks.length > 0
        ? `${networks.length} network(s) with ${agentCount} specialist/coordinator agent(s).`
        : 'Missing "networks" array describing agent topology.',
  });

  // 5. BYOK / Client-side inference readiness
  const hasByok = Boolean(manifest.byok?.supported_providers?.length);
  checks.push({
    id: 'byok',
    label: 'BYOK / Client-Side Inference Declaration',
    status: hasByok ? 'pass' : 'warn',
    detail: hasByok
      ? `Supports: ${manifest.byok?.supported_providers?.join(', ')}.`
      : 'No "byok" metadata declared; external callers cannot auto-detect router support.',
  });

  // 6. CORS Header check (when fetched over HTTP)
  if (corsHeader !== null) {
    const corsOk = corsHeader === '*' || corsHeader.includes('http');
    checks.push({
      id: 'cors',
      label: 'Cross-Origin CORS Header (Access-Control-Allow-Origin)',
      status: corsOk ? 'pass' : 'warn',
      detail: corsOk
        ? `Header present: Access-Control-Allow-Origin: ${corsHeader}`
        : 'CORS header not visible in browser fetch (may be same-origin or missing Access-Control-Allow-Origin: *).',
    });
  } else {
    checks.push({
      id: 'cors',
      label: 'Cross-Origin CORS Metadata',
      status: manifest.cors_enabled ? 'pass' : 'warn',
      detail: manifest.cors_enabled
        ? 'Manifest declares cors_enabled: true.'
        : 'Paste a live URL to inspect HTTP Access-Control-Allow-Origin headers.',
    });
  }

  // Compute 0-100 score
  const weights: Record<ValidationCheck['status'], number> = {
    pass: 1,
    warn: 0.5,
    fail: 0,
  };
  const total = checks.reduce((sum, c) => sum + weights[c.status], 0);
  const score = Math.round((total / checks.length) * 100);
  const hasHardFailure = checks.some((c) => c.status === 'fail');

  return {
    valid: !hasHardFailure,
    score,
    manifestName,
    specVersion,
    corsHeader,
    frontAgentName: frontAgent?.name || frontAgent?.id || null,
    networkCount: networks.length,
    agentCount,
    toolCount: validTools.length,
    tools: validTools,
    checks,
  };
}
