import {
  AgentRunResult,
  AidResource,
  DispatchTicket,
  InferenceProvider,
  LogisticsMatch,
  ParsedIntake,
  PriorityTier,
  ResourceCategory,
  TraceEvent,
  TriageAssessment,
  ZoneId,
} from './types';

const CATEGORY_KEYWORDS: Record<ResourceCategory, string[]> = {
  medical: [
    'insulin',
    'medical',
    'medicine',
    'clinic',
    'first-aid',
    'trauma',
    'glucometer',
    'rx',
    'elder',
    'elderly',
    'diabetic',
    'dialysis',
  ],
  food: [
    'food',
    'meal',
    'meals',
    'pantry',
    'formula',
    'infant',
    'baby',
    'water',
    'groceries',
    'hungry',
  ],
  shelter: [
    'shelter',
    'cot',
    'cots',
    'blanket',
    'blankets',
    'warm',
    'warming',
    'heating',
    'displaced',
    'bed',
    'beds',
    'overnight',
  ],
  power: ['power', 'battery', 'generator', 'blackout', 'electricity', 'charger', 'lifepo4'],
  transport: ['transport', 'shuttle', 'ride', 'van', 'wheelchair', 'pickup', 'ev', 'drive'],
};

const URGENCY_KEYWORDS = [
  'urgent',
  'immediately',
  'emergency',
  'critical',
  'outage',
  'elderly',
  'infant',
  'dialysis',
  'tonight',
  'asap',
  'life',
];

const COURIERS_BY_ZONE: Record<ZoneId, string> = {
  'Zone A': 'Maya Lin (EV Cargo #04)',
  'Zone B': 'Devon Brooks (Cold-Chain Bike #11)',
  'Zone C': 'Priya Patel (Community Van #02)',
  'Zone D': 'Samir Haddad (4x4 Utility #07)',
};

function makeTraceId(): string {
  return `tr-${Math.random().toString(36).slice(2, 9)}`;
}

export function parseIntakeRequest(rawText: string, zoneOverride?: ZoneId): ParsedIntake {
  const lower = rawText.toLowerCase();

  // Score each category by keyword hits
  let bestCategory: ResourceCategory = 'food';
  let bestHits = -1;
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS) as Array<
    [ResourceCategory, string[]]
  >) {
    const hits = words.reduce((acc, w) => (lower.includes(w) ? acc + 1 : acc), 0);
    if (hits > bestHits) {
      bestHits = hits;
      bestCategory = cat;
    }
  }

  // Override transport if explicitly asking for ride/shuttle/wheelchair transport
  if (
    lower.includes('transport') ||
    lower.includes('shuttle') ||
    (lower.includes('wheelchair') && lower.includes('clinic'))
  ) {
    bestCategory = 'transport';
  }

  // Detect Zone
  let zone: ZoneId = zoneOverride ?? 'Zone A';
  if (!zoneOverride) {
    if (lower.includes('zone b') || lower.includes('b ')) zone = 'Zone B';
    else if (lower.includes('zone c') || lower.includes('northside')) zone = 'Zone C';
    else if (lower.includes('zone d') || lower.includes('harbor')) zone = 'Zone D';
    else if (lower.includes('zone a')) zone = 'Zone A';
  }

  // Extract people count
  const peopleMatch = lower.match(/(\d+)\s*(people|person|residents|families|patients|elderly|elders)/);
  const peopleImpacted = peopleMatch ? Math.max(1, parseInt(peopleMatch[1], 10)) : 2;

  const needsColdChain =
    lower.includes('insulin') || lower.includes('cold-chain') || lower.includes('cold chain');
  const needsAccessibleTransport =
    lower.includes('wheelchair') || lower.includes('accessible');

  const urgencyKeywords = URGENCY_KEYWORDS.filter((k) => lower.includes(k));
  const requestedUnits =
    bestCategory === 'shelter' || bestCategory === 'food'
      ? Math.max(1, Math.min(peopleImpacted, 10))
      : Math.max(1, Math.ceil(peopleImpacted / 2));

  return {
    rawText,
    category: bestCategory,
    zone,
    peopleImpacted,
    needsColdChain,
    needsAccessibleTransport,
    urgencyKeywords,
    requestedUnits,
  };
}

export function triageIntake(intake: ParsedIntake): TriageAssessment {
  let score = 35;

  if (intake.category === 'medical') score += 30;
  else if (intake.category === 'shelter' || intake.category === 'power') score += 20;
  else if (intake.category === 'transport') score += 18;
  else score += 12;

  if (intake.needsColdChain) score += 15;
  if (intake.needsAccessibleTransport) score += 10;
  score += Math.min(20, intake.urgencyKeywords.length * 7);
  score += Math.min(10, intake.peopleImpacted * 2);

  const severityScore = Math.min(100, score);
  let priority: PriorityTier = 'P4';
  if (severityScore >= 80) priority = 'P1';
  else if (severityScore >= 60) priority = 'P2';
  else if (severityScore >= 40) priority = 'P3';

  const rationale = [
    `Category=${intake.category}`,
    `Impacted=${intake.peopleImpacted}`,
    intake.needsColdChain ? 'Cold-chain required' : null,
    intake.needsAccessibleTransport ? 'Accessibility required' : null,
    intake.urgencyKeywords.length > 0
      ? `Urgency signals: ${intake.urgencyKeywords.join(', ')}`
      : 'Standard priority',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    priority,
    severityScore,
    rationale,
    recommendedUnits: intake.requestedUnits,
  };
}

export function matchLogisticsResource(
  intake: ParsedIntake,
  triage: TriageAssessment,
  resources: AidResource[]
): LogisticsMatch | null {
  const candidates = resources.filter((r) => r.available > 0);
  if (candidates.length === 0) return null;

  let best: LogisticsMatch | null = null;

  for (const res of candidates) {
    let score = 0;
    if (res.category === intake.category) score += 50;
    if (res.zone === intake.zone) score += 25;
    if (intake.needsColdChain && res.coldChain) score += 20;
    if (intake.needsAccessibleTransport && res.accessible) score += 20;
    if (res.available >= triage.recommendedUnits) score += 15;

    // Bonus for specific keyword match in resource name
    const resNameLower = res.name.toLowerCase();
    if (intake.rawText.toLowerCase().includes('formula') && resNameLower.includes('formula')) {
      score += 25;
    }
    if (intake.rawText.toLowerCase().includes('insulin') && resNameLower.includes('insulin')) {
      score += 25;
    }

    if (!best || score > best.matchScore) {
      best = {
        resource: res,
        unitsToAllocate: Math.min(res.available, triage.recommendedUnits),
        exactZoneMatch: res.zone === intake.zone,
        federatedPeerUsed: Boolean(res.peerManifestUrl),
        matchScore: score,
      };
    }
  }

  return best;
}

export function runDeterministicPipeline(
  rawText: string,
  currentResources: AidResource[],
  inferenceMode: InferenceProvider = 'deterministic',
  zoneOverride?: ZoneId
): AgentRunResult {
  const now = () => new Date().toISOString();
  const trace: TraceEvent[] = [];

  // Step 1: front_agent receives request
  const intake = parseIntakeRequest(rawText, zoneOverride);
  trace.push({
    id: makeTraceId(),
    timestamp: now(),
    agentId: 'civicgrid-front',
    agentLabel: 'CivicGrid Front Agent',
    action: 'route_request',
    toolName: 'submit_aid_request',
    toolArgs: { requestText: rawText, detectedZone: intake.zone },
    toolResult: { routedTo: 'intake_agent', network: 'mutual-aid-dispatch' },
    summary: `Accepted request and routed to intake_agent (${intake.zone}).`,
    durationMs: 14,
    status: 'completed',
  });

  // Step 2: intake_agent structures constraints
  trace.push({
    id: makeTraceId(),
    timestamp: now(),
    agentId: 'intake_agent',
    agentLabel: 'Intake & Constraint Parser',
    action: 'extract_constraints',
    toolArgs: { rawText },
    toolResult: {
      category: intake.category,
      zone: intake.zone,
      peopleImpacted: intake.peopleImpacted,
      needsColdChain: intake.needsColdChain,
      needsAccessibleTransport: intake.needsAccessibleTransport,
    },
    summary: `Structured ${intake.category} request for ${intake.peopleImpacted} person(s) in ${intake.zone}.`,
    durationMs: 22,
    status: 'completed',
  });

  // Step 3: triage_agent scores severity
  const triage = triageIntake(intake);
  trace.push({
    id: makeTraceId(),
    timestamp: now(),
    agentId: 'triage_agent',
    agentLabel: 'Severity & Priority Triage',
    action: 'score_priority',
    toolResult: {
      priority: triage.priority,
      severityScore: triage.severityScore,
      recommendedUnits: triage.recommendedUnits,
    },
    summary: `Assigned ${triage.priority} (severity ${triage.severityScore}/100): ${triage.rationale}.`,
    durationMs: 18,
    status: triage.priority === 'P1' ? 'warning' : 'completed',
  });

  // Step 4: logistics_agent searches local + federated peer hubs
  const match = matchLogisticsResource(intake, triage, currentResources);
  if (!match) {
    trace.push({
      id: makeTraceId(),
      timestamp: now(),
      agentId: 'logistics_agent',
      agentLabel: 'Inventory & Peer Hub Matcher',
      action: 'search_inventory',
      toolName: 'search_mutual_aid_resources',
      toolArgs: { category: intake.category, zone: intake.zone },
      toolResult: { matched: false, reason: 'No available stock across hubs' },
      summary: 'No matching inventory currently available across local or peer hubs.',
      durationMs: 26,
      status: 'error',
    });

    return {
      intake,
      triage,
      match: null,
      ticket: null,
      trace,
      updatedResources: currentResources,
      assistantSummary: `Triaged as ${triage.priority} (${triage.severityScore}/100), but no available inventory was found for ${intake.category}.`,
    };
  }

  trace.push({
    id: makeTraceId(),
    timestamp: now(),
    agentId: 'logistics_agent',
    agentLabel: 'Inventory & Peer Hub Matcher',
    action: match.federatedPeerUsed ? 'query_peer_hub' : 'search_local_hub',
    toolName: match.federatedPeerUsed ? 'query_peer_hub' : 'search_mutual_aid_resources',
    toolArgs: {
      category: intake.category,
      zone: intake.zone,
      peerManifestUrl: match.resource.peerManifestUrl ?? 'local',
    },
    toolResult: {
      resourceId: match.resource.id,
      hubName: match.resource.hubName,
      available: match.resource.available,
      unitsToAllocate: match.unitsToAllocate,
      matchScore: match.matchScore,
    },
    summary: `Matched ${match.unitsToAllocate} ${match.resource.unit} of "${match.resource.name}" at ${match.resource.hubName}${match.federatedPeerUsed ? ' (via WWAW peer manifest)' : ''}.`,
    durationMs: 34,
    status: 'completed',
  });

  // Step 5: dispatch_agent reserves inventory & creates ticket
  const updatedResources = currentResources.map((r) =>
    r.id === match.resource.id
      ? { ...r, available: Math.max(0, r.available - match.unitsToAllocate) }
      : r
  );

  const etaMinutes = match.exactZoneMatch ? 18 : 34;
  const ticket: DispatchTicket = {
    id: `DSP-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: now(),
    requestSummary: rawText.slice(0, 120),
    category: intake.category,
    zone: intake.zone,
    priority: triage.priority,
    severityScore: triage.severityScore,
    peopleImpacted: intake.peopleImpacted,
    resourceId: match.resource.id,
    resourceName: match.resource.name,
    hubName: match.resource.hubName,
    quantityAllocated: match.unitsToAllocate,
    unit: match.resource.unit,
    courierAssigned: COURIERS_BY_ZONE[intake.zone],
    etaMinutes,
    federatedPeerUsed: match.federatedPeerUsed,
    inferenceMode,
    status: 'dispatched',
  };

  trace.push({
    id: makeTraceId(),
    timestamp: now(),
    agentId: 'dispatch_agent',
    agentLabel: 'Volunteer & Courier Dispatcher',
    action: 'reserve_and_dispatch',
    toolName: 'reserve_resource_allocation',
    toolArgs: {
      resourceId: match.resource.id,
      quantity: match.unitsToAllocate,
      destinationZone: intake.zone,
    },
    toolResult: {
      ticketId: ticket.id,
      courier: ticket.courierAssigned,
      etaMinutes: ticket.etaMinutes,
    },
    summary: `Issued ticket ${ticket.id}: allocated ${ticket.quantityAllocated} ${ticket.unit} via ${ticket.courierAssigned} (ETA ${ticket.etaMinutes}m).`,
    durationMs: 21,
    status: 'completed',
  });

  const assistantSummary = `[${ticket.priority} · Ticket ${ticket.id}] Dispatched ${ticket.quantityAllocated} ${ticket.unit} of ${ticket.resourceName} from ${ticket.hubName} to ${ticket.zone} via ${ticket.courierAssigned} (ETA ${ticket.etaMinutes} min).`;

  return {
    intake,
    triage,
    match,
    ticket,
    trace,
    updatedResources,
    assistantSummary,
  };
}
