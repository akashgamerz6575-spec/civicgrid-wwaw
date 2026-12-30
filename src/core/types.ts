export type ResourceCategory = 'food' | 'medical' | 'shelter' | 'power' | 'transport';
export type ZoneId = 'Zone A' | 'Zone B' | 'Zone C' | 'Zone D';
export type PriorityTier = 'P1' | 'P2' | 'P3' | 'P4';
export type InferenceProvider = 'deterministic' | 'otari' | 'openai' | 'anthropic' | 'ollama';

export type AgentNodeId =
  | 'civicgrid-front'
  | 'intake_agent'
  | 'triage_agent'
  | 'logistics_agent'
  | 'dispatch_agent'
  | 'peer_hub';

export interface AidResource {
  id: string;
  name: string;
  category: ResourceCategory;
  hubName: string;
  zone: ZoneId;
  available: number;
  capacity: number;
  unit: string;
  coldChain?: boolean;
  accessible?: boolean;
  peerManifestUrl?: string;
}

export interface DispatchTicket {
  id: string;
  createdAt: string;
  requestSummary: string;
  category: ResourceCategory;
  zone: ZoneId;
  priority: PriorityTier;
  severityScore: number;
  peopleImpacted: number;
  resourceId: string;
  resourceName: string;
  hubName: string;
  quantityAllocated: number;
  unit: string;
  courierAssigned: string;
  etaMinutes: number;
  federatedPeerUsed: boolean;
  inferenceMode: InferenceProvider;
  status: 'dispatched' | 'queued';
}

export interface TraceEvent {
  id: string;
  timestamp: string;
  agentId: AgentNodeId;
  agentLabel: string;
  action: string;
  toolName?: string;
  toolArgs?: Record<string, unknown>;
  toolResult?: Record<string, unknown>;
  summary: string;
  durationMs: number;
  status: 'completed' | 'warning' | 'error';
}

export interface ParsedIntake {
  rawText: string;
  category: ResourceCategory;
  zone: ZoneId;
  peopleImpacted: number;
  needsColdChain: boolean;
  needsAccessibleTransport: boolean;
  urgencyKeywords: string[];
  requestedUnits: number;
}

export interface TriageAssessment {
  priority: PriorityTier;
  severityScore: number;
  rationale: string;
  recommendedUnits: number;
}

export interface LogisticsMatch {
  resource: AidResource;
  unitsToAllocate: number;
  exactZoneMatch: boolean;
  federatedPeerUsed: boolean;
  matchScore: number;
}

export interface AgentRunResult {
  intake: ParsedIntake;
  triage: TriageAssessment;
  match: LogisticsMatch | null;
  ticket: DispatchTicket | null;
  trace: TraceEvent[];
  updatedResources: AidResource[];
  assistantSummary: string;
}

export interface BYOKConfig {
  provider: InferenceProvider;
  endpoint: string;
  model: string;
  apiKey: string;
}

export interface WWAWToolSchema {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface WWAWManifest {
  spec_version?: string;
  name?: string;
  tagline?: string;
  description?: string;
  version?: string;
  license?: string;
  cors_enabled?: boolean;
  front_agent?: {
    id?: string;
    name?: string;
    role?: string;
    description?: string;
    capabilities?: string[];
    tools?: WWAWToolSchema[];
  };
  networks?: Array<{
    id?: string;
    name?: string;
    description?: string;
    entry_agent?: string;
    agents?: Array<{
      id?: string;
      name?: string;
      role?: string;
      description?: string;
    }>;
    edges?: Array<{
      from: string;
      to: string;
      condition?: string;
    }>;
  }>;
  peer_manifests?: Array<{
    id: string;
    name: string;
    manifest_url: string;
  }>;
  webmcp?: {
    enabled?: boolean;
    api?: string;
    fallback?: string;
  };
  byok?: {
    client_side_only?: boolean;
    supported_providers?: string[];
  };
}

export interface ValidationCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface ValidationReport {
  valid: boolean;
  score: number;
  manifestName: string;
  specVersion: string;
  corsHeader: string | null;
  frontAgentName: string | null;
  networkCount: number;
  agentCount: number;
  toolCount: number;
  tools: WWAWToolSchema[];
  checks: ValidationCheck[];
}

export interface WebMCPToolRegistration {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  registeredVia: 'navigator.modelContext' | 'browser-runtime-fallback';
  lastInvokedAt?: string;
}
