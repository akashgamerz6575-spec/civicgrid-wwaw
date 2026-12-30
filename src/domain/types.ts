export type ZoneId = 'Zone A' | 'Zone B' | 'Zone C' | 'Zone D';

export type ResourceCategory = 'food' | 'medical' | 'shelter' | 'power' | 'transport';

export type CapabilityFlag =
  | 'cold_chain'
  | 'infant_safe'
  | 'mobility_access'
  | 'sterile'
  | 'backup_power';

export type PriorityTier = 'P1' | 'P2' | 'P3' | 'P4';

export type WorkflowStatus = 'idle' | 'running' | 'needs_review' | 'dispatched' | 'failed';

export type AgentStageId =
  | 'intake_agent'
  | 'triage_agent'
  | 'logistics_agent'
  | 'dispatch_agent';

export interface ResourceItem {
  id: string;
  name: string;
  category: ResourceCategory;
  hubId: string;
  hubName: string;
  zone: ZoneId;
  availableUnits: number;
  reservedUnits: number;
  totalUnits: number;
  capabilities: CapabilityFlag[];
  isFederatedPeer: boolean;
  manifestUrl?: string;
}

export interface AidRequestInput {
  requestText: string;
  zoneOverride?: ZoneId;
  unitsOverride?: number;
}

export interface IntakeResult {
  requestText: string;
  category: ResourceCategory;
  unitsNeeded: number;
  targetZone: ZoneId;
  headcount: number;
  requiredCapabilities: CapabilityFlag[];
  urgencyKeywords: string[];
  confidence: 'high' | 'medium' | 'low';
}

export interface TriageResult {
  priority: PriorityTier;
  severityScore: number;
  requiresReview: boolean;
  reviewReason?: string;
  rationale: string;
}

export interface AllocationSlice {
  resourceId: string;
  resourceName: string;
  hubId: string;
  hubName: string;
  zone: ZoneId;
  unitsAllocated: number;
  distancePenalty: number;
  isFederatedPeer: boolean;
}

export interface LogisticsResult {
  matchedSlices: AllocationSlice[];
  totalAllocated: number;
  shortfall: number;
  splitHubUsed: boolean;
  rationale: string;
}

export interface DispatchTicket {
  ticketId: string;
  createdAtIso: string;
  requestSummary: string;
  category: ResourceCategory;
  priority: PriorityTier;
  severityScore: number;
  targetZone: ZoneId;
  totalUnits: number;
  slices: AllocationSlice[];
  status: 'reserved' | 'dispatched' | 'released';
  courierId: string;
}

export interface AgentTraceStep {
  stage: AgentStageId;
  label: string;
  status: 'ok' | 'warn' | 'error';
  durationMs: number;
  summary: string;
  payload: Record<string, unknown>;
}

export interface DispatchPlanResult {
  status: 'needs_review' | 'dispatched' | 'failed';
  intake: IntakeResult;
  triage: TriageResult;
  logistics: LogisticsResult;
  ticket: DispatchTicket | null;
  updatedInventory: ResourceItem[];
  trace: AgentTraceStep[];
  errorMessage?: string;
}

export interface WWAWCheckResult {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface WWAWValidationReport {
  url: string;
  valid: boolean;
  specVersion: string | null;
  siteName: string | null;
  frontAgentId: string | null;
  toolCount: number;
  networkCount: number;
  peerCount: number;
  corsHeader: string | null;
  checks: WWAWCheckResult[];
  rawSummary: {
    tools: string[];
    networks: string[];
    peers: string[];
  };
}

export interface PreloadedScenario {
  id: string;
  label: string;
  tag: string;
  zoneOverride?: ZoneId;
  requestText: string;
}
