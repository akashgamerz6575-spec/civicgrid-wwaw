export interface WebMCPToolSpec {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

interface NavigatorWithModelContext extends Navigator {
  modelContext?: {
    registerTool?: (tool: {
      name: string;
      description: string;
      inputSchema: Record<string, unknown>;
      execute: (args: Record<string, unknown>) => Promise<unknown>;
    }) => void;
  };
}

export interface WebMCPRegistrationStatus {
  nativeApiAvailable: boolean;
  registeredToolNames: string[];
  mode: 'navigator.modelContext' | 'browser-runtime-fallback';
}

const CIVICGRID_TOOLS: WebMCPToolSpec[] = [
  {
    name: 'submit_aid_request',
    description:
      'Parse and route a community mutual-aid request through intake, triage, logistics, and dispatch.',
    inputSchema: {
      type: 'object',
      properties: {
        requestText: { type: 'string' },
        zone: { type: 'string', enum: ['Zone A', 'Zone B', 'Zone C', 'Zone D'] },
      },
      required: ['requestText'],
    },
  },
  {
    name: 'search_mutual_aid_resources',
    description: 'Search live mutual-aid inventory across local and federated neighborhood hubs.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['food', 'medical', 'shelter', 'power', 'transport', 'all'],
        },
        zone: { type: 'string' },
      },
    },
  },
  {
    name: 'reserve_resource_allocation',
    description: 'Reserve units from a mutual-aid resource item and generate a dispatch ticket.',
    inputSchema: {
      type: 'object',
      properties: {
        resourceId: { type: 'string' },
        quantity: { type: 'number', minimum: 1 },
        destinationZone: { type: 'string' },
      },
      required: ['resourceId', 'quantity', 'destinationZone'],
    },
  },
  {
    name: 'query_peer_hub',
    description: 'Fetch and validate a peer hub WWAW agent-manifest.json over HTTPS + CORS.',
    inputSchema: {
      type: 'object',
      properties: {
        manifestUrl: { type: 'string', format: 'uri' },
      },
      required: ['manifestUrl'],
    },
  },
];

export function registerCivicGridWebMCP(
  onInvoke: (toolName: string, args: Record<string, unknown>) => Promise<unknown>,
): WebMCPRegistrationStatus {
  const nav = typeof navigator !== 'undefined' ? (navigator as NavigatorWithModelContext) : null;
  const registerFn = nav?.modelContext?.registerTool;
  const nativeApiAvailable = typeof registerFn === 'function';

  if (nativeApiAvailable && registerFn) {
    for (const tool of CIVICGRID_TOOLS) {
      try {
        registerFn({
          ...tool,
          execute: (args) => onInvoke(tool.name, args),
        });
      } catch {
        // Ignore duplicate registration on HMR
      }
    }
  }

  return {
    nativeApiAvailable,
    registeredToolNames: CIVICGRID_TOOLS.map((t) => t.name),
    mode: nativeApiAvailable ? 'navigator.modelContext' : 'browser-runtime-fallback',
  };
}
