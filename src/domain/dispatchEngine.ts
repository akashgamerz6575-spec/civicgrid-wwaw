import type {
  AgentTraceStep,
  AidRequestInput,
  AllocationSlice,
  CapabilityFlag,
  DispatchPlanResult,
  DispatchTicket,
  IntakeResult,
  LogisticsResult,
  PriorityTier,
  ResourceCategory,
  ResourceItem,
  TriageResult,
  ZoneId,
} from './types';

const ZONE_ORDER: Record<ZoneId, number> = {
  'Zone A': 0,
  'Zone B': 1,
  'Zone C': 2,
  'Zone D': 3,
};

const CATEGORY_KEYWORDS: Array<{ category: ResourceCategory; words: string[] }> = [
  {
    category: 'medical',
    words: ['insulin', 'medical', 'triage', 'first-aid', 'trauma', 'clinic', 'epipen', 'oxygen'],
  },
  {
    category: 'food',
    words: ['formula', 'food', 'meal', 'water', 'pantry', 'groceries', 'nutrition', 'baby'],
  },
  {
    category: 'shelter',
    words: ['cot', 'cots', 'blanket', 'blankets', 'shelter', 'warmth', 'warming', 'tent'],
  },
  {
    category: 'power',
    words: ['power', 'battery', 'generator', 'solar', 'nebulizer', 'outage', 'kwh', 'charging'],
  },
  {
    category: 'transport',
    words: ['transport', 'van', 'ride', 'bike', 'evacuate', 'courier', 'wheelchair'],
  },
];

const CAPABILITY_KEYWORDS: Array<{ flag: CapabilityFlag; words: string[] }> = [
  { flag: 'cold_chain', words: ['cold_chain', 'cold-chain', 'insulin', 'refrigerat', 'chilled'] },
  { flag: 'infant_safe', words: ['infant', 'formula', 'baby', 'newborn'] },
  { flag: 'mobility_access', words: ['mobility_access', 'ada', 'wheelchair', 'elderly', 'accessible'] },
  { flag: 'sterile', words: ['sterile', 'trauma', 'wound', 'medical'] },
  { flag: 'backup_power', words: ['backup_power', 'nebulizer', 'cpap', 'battery'] },
];

const URGENCY_WORDS = [
  'urgent',
  'urgently',
  'critical',
  'emergency',
  'immediate',
  'diabetic',
  'infant',
  'elderly',
  'outage',
  'no power',
];

const COURIERS_BY_ZONE: Record<ZoneId, string> = {
  'Zone A': 'COURIER-A04 (Cargo Van)',
  'Zone B': 'COURIER-B11 (Cold-Chain E-Bike)',
  'Zone C': 'COURIER-C07 (Hub Shuttle)',
  'Zone D': 'COURIER-D02 (ADA Van)',
};

export function zoneDistance(a: ZoneId, b: ZoneId): number {
  return Math.abs(ZONE_ORDER[a] - ZONE_ORDER[b]);
}

function extractZone(text: string, override?: ZoneId): ZoneId {
  if (override) {
    return override;
  }
  const match = /\bzone\s*([abcd])\b/i.exec(text);
  if (match && match[1]) {
    const letter = match[1].toUpperCase();
    if (letter === 'A') return 'Zone A';
    if (letter === 'B') return 'Zone B';
    if (letter === 'C') return 'Zone C';
    if (letter === 'D') return 'Zone D';
  }
  return 'Zone A';
}

function extractUnits(text: string, override?: number): number {
  if (typeof override === 'number' && Number.isFinite(override) && override >= 1) {
    return Math.floor(override);
  }
  const unitMatch = /\b(\d{1,3})\s*(?:units?|kits?|packs?|boxes?|cases?|cots?|stations?|runs?|insulin)\b/i.exec(
    text,
  );
  if (unitMatch && unitMatch[1]) {
    const parsed = Number.parseInt(unitMatch[1], 10);
    if (parsed >= 1) return parsed;
  }
  const genericNum = /\b(\d{1,3})\b/.exec(text);
  if (genericNum && genericNum[1]) {
    const parsed = Number.parseInt(genericNum[1], 10);
    if (parsed >= 1 && parsed <= 200) return parsed;
  }
  return 2;
}

function extractHeadcount(text: string, unitsFallback: number): number {
  const familyMatch = /\b(\d{1,3})\s*(?:families|people|residents|patients|households)\b/i.exec(
    text,
  );
  if (familyMatch && familyMatch[1]) {
    return Math.max(1, Number.parseInt(familyMatch[1], 10));
  }
  return Math.max(1, unitsFallback);
}

export function parseIntake(input: AidRequestInput): IntakeResult {
  const trimmed = input.requestText.trim();
  const lower = trimmed.toLowerCase();

  let matchedCategory: ResourceCategory = 'food';
  let bestScore = 0;
  for (const entry of CATEGORY_KEYWORDS) {
    let score = 0;
    for (const word of entry.words) {
      if (lower.includes(word)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      matchedCategory = entry.category;
    }
  }

  const requiredCapabilities: CapabilityFlag[] = [];
  for (const cap of CAPABILITY_KEYWORDS) {
    if (cap.words.some((w) => lower.includes(w))) {
      requiredCapabilities.push(cap.flag);
    }
  }

  const urgencyKeywords = URGENCY_WORDS.filter((w) => lower.includes(w));
  const unitsNeeded = extractUnits(trimmed, input.unitsOverride);
  const targetZone = extractZone(trimmed, input.zoneOverride);
  const headcount = extractHeadcount(trimmed, unitsNeeded);

  const confidence: IntakeResult['confidence'] =
    bestScore >= 2 ? 'high' : bestScore === 1 ? 'medium' : 'low';

  return {
    requestText: trimmed,
    category: matchedCategory,
    unitsNeeded,
    targetZone,
    headcount,
    requiredCapabilities,
    urgencyKeywords,
    confidence,
  };
}

export function computeTriage(intake: IntakeResult): TriageResult {
  let score = 30;
  if (intake.category === 'medical') score += 30;
  if (intake.category === 'power') score += 20;
  if (intake.category === 'shelter') score += 18;
  if (intake.category === 'food') score += 15;

  score += Math.min(25, intake.urgencyKeywords.length * 10);
  if (intake.requiredCapabilities.includes('cold_chain')) score += 12;
  if (intake.requiredCapabilities.includes('infant_safe')) score += 10;
  if (intake.requiredCapabilities.includes('mobility_access')) score += 8;

  const severityScore = Math.min(100, Math.max(10, score));
  let priority: PriorityTier = 'P4';
  if (severityScore >= 80) priority = 'P1';
  else if (severityScore >= 60) priority = 'P2';
  else if (severityScore >= 40) priority = 'P3';

  const requiresReview = priority === 'P1' || intake.confidence === 'low';
  const reviewReason =
    priority === 'P1'
      ? 'P1 critical dispatch requires coordinator verification before courier release.'
      : intake.confidence === 'low'
        ? 'Low intake category confidence; confirm matched resource type.'
        : undefined;

  return {
    priority,
    severityScore,
    requiresReview,
    reviewReason,
    rationale: `Scored ${severityScore}/100 (${priority}) from category=${intake.category}, urgency_signals=${intake.urgencyKeywords.length}, capabilities=[${intake.requiredCapabilities.join(', ') || 'none'}].`,
  };
}

export function solveLogistics(
  intake: IntakeResult,
  inventory: ResourceItem[],
): LogisticsResult {
  const categoryMatches = inventory.filter(
    (item) => item.category === intake.category && item.availableUnits > 0,
  );

  // Prefer items satisfying all required capabilities; fall back to partial capability match if none
  const strictMatches = categoryMatches.filter((item) =>
    intake.requiredCapabilities.every((cap) => item.capabilities.includes(cap)),
  );
  const candidates = strictMatches.length > 0 ? strictMatches : categoryMatches;

  const sorted = [...candidates].sort((a, b) => {
    const distDiff = zoneDistance(a.zone, intake.targetZone) - zoneDistance(b.zone, intake.targetZone);
    if (distDiff !== 0) return distDiff;
    if (a.isFederatedPeer !== b.isFederatedPeer) {
      return a.isFederatedPeer ? 1 : -1;
    }
    return b.availableUnits - a.availableUnits;
  });

  let remaining = intake.unitsNeeded;
  const matchedSlices: AllocationSlice[] = [];

  for (const item of sorted) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, item.availableUnits);
    if (take > 0) {
      matchedSlices.push({
        resourceId: item.id,
        resourceName: item.name,
        hubId: item.hubId,
        hubName: item.hubName,
        zone: item.zone,
        unitsAllocated: take,
        distancePenalty: zoneDistance(item.zone, intake.targetZone),
        isFederatedPeer: item.isFederatedPeer,
      });
      remaining -= take;
    }
  }

  const totalAllocated = matchedSlices.reduce((sum, s) => sum + s.unitsAllocated, 0);
  const shortfall = Math.max(0, intake.unitsNeeded - totalAllocated);
  const splitHubUsed = matchedSlices.length > 1;

  const rationale =
    matchedSlices.length === 0
      ? `No available inventory in category "${intake.category}".`
      : splitHubUsed
        ? `Split-hub allocation across ${matchedSlices.length} hubs (${totalAllocated}/${intake.unitsNeeded} units; shortfall ${shortfall}).`
        : `Single-hub allocation from ${matchedSlices[0]?.hubName ?? 'unknown'} (${totalAllocated}/${intake.unitsNeeded} units).`;

  return {
    matchedSlices,
    totalAllocated,
    shortfall,
    splitHubUsed,
    rationale,
  };
}

export function applyTicketReservation(
  inventory: ResourceItem[],
  slices: AllocationSlice[],
  mode: 'reserve' | 'commit' | 'release',
): ResourceItem[] {
  const sliceMap = new Map<string, number>();
  for (const slice of slices) {
    sliceMap.set(slice.resourceId, (sliceMap.get(slice.resourceId) ?? 0) + slice.unitsAllocated);
  }

  return inventory.map((item) => {
    const qty = sliceMap.get(item.id);
    if (!qty) return item;

    if (mode === 'reserve') {
      const actual = Math.min(qty, item.availableUnits);
      return {
        ...item,
        availableUnits: item.availableUnits - actual,
        reservedUnits: item.reservedUnits + actual,
      };
    }

    if (mode === 'commit') {
      const releaseFromReserved = Math.min(qty, item.reservedUnits);
      return {
        ...item,
        reservedUnits: item.reservedUnits - releaseFromReserved,
      };
    }

    // release back to available
    const restore = Math.min(qty, item.reservedUnits);
    return {
      ...item,
      availableUnits: item.availableUnits + restore,
      reservedUnits: item.reservedUnits - restore,
    };
  });
}

export function runDispatchPipeline(
  input: AidRequestInput,
  inventory: ResourceItem[],
  nowIso = '2026-12-30T12:00:00.000Z',
): DispatchPlanResult {
  const trimmed = input.requestText.trim();
  const intake = parseIntake(input);
  const triage = computeTriage(intake);

  if (trimmed.length < 5) {
    return {
      status: 'failed',
      intake,
      triage,
      logistics: {
        matchedSlices: [],
        totalAllocated: 0,
        shortfall: intake.unitsNeeded,
        splitHubUsed: false,
        rationale: 'Request text must be at least 5 characters.',
      },
      ticket: null,
      updatedInventory: inventory,
      trace: [
        {
          stage: 'intake_agent',
          label: 'Intake & Constraint Parser',
          status: 'error',
          durationMs: 2,
          summary: 'Rejected empty or underspecified aid request.',
          payload: { error: 'MIN_LENGTH_5', length: trimmed.length },
        },
      ],
      errorMessage: 'Aid request is too short. Describe the resource, quantity, and zone.',
    };
  }

  const logistics = solveLogistics(intake, inventory);

  if (logistics.totalAllocated === 0) {
    return {
      status: 'failed',
      intake,
      triage,
      logistics,
      ticket: null,
      updatedInventory: inventory,
      trace: [
        {
          stage: 'intake_agent',
          label: 'Intake & Constraint Parser',
          status: 'ok',
          durationMs: 4,
          summary: `Parsed ${intake.unitsNeeded}x ${intake.category} for ${intake.targetZone}.`,
          payload: { ...intake },
        },
        {
          stage: 'triage_agent',
          label: 'Severity & Priority Triage',
          status: 'ok',
          durationMs: 3,
          summary: `${triage.priority} (${triage.severityScore}/100)`,
          payload: { ...triage },
        },
        {
          stage: 'logistics_agent',
          label: 'Inventory & Peer Hub Matcher',
          status: 'error',
          durationMs: 5,
          summary: `0 units available in ${intake.category}.`,
          payload: { ...logistics },
        },
      ],
      errorMessage: `No available stock in "${intake.category}". Release existing reservations or choose another category.`,
    };
  }

  const needsReview =
    triage.requiresReview || logistics.splitHubUsed || logistics.shortfall > 0;
  const status: DispatchPlanResult['status'] = needsReview ? 'needs_review' : 'dispatched';

  const updatedInventory = applyTicketReservation(
    inventory,
    logistics.matchedSlices,
    needsReview ? 'reserve' : 'reserve',
  );

  // If auto-dispatched immediately, commit reservation (units leave available & reserved -> dispatched)
  const finalInventory =
    status === 'dispatched'
      ? applyTicketReservation(updatedInventory, logistics.matchedSlices, 'commit')
      : updatedInventory;

  const ticketNumber = Math.abs(
    trimmed.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7),
  )
    .toString(36)
    .toUpperCase()
    .slice(0, 5)
    .padStart(5, '0');

  const ticket: DispatchTicket = {
    ticketId: `CG-${ticketNumber}`,
    createdAtIso: nowIso,
    requestSummary: trimmed.slice(0, 96),
    category: intake.category,
    priority: triage.priority,
    severityScore: triage.severityScore,
    targetZone: intake.targetZone,
    totalUnits: logistics.totalAllocated,
    slices: logistics.matchedSlices,
    status: status === 'dispatched' ? 'dispatched' : 'reserved',
    courierId: COURIERS_BY_ZONE[intake.targetZone],
  };

  const reviewDetails: string[] = [];
  if (triage.reviewReason) reviewDetails.push(triage.reviewReason);
  if (logistics.splitHubUsed) reviewDetails.push('Split-hub fulfillment across multiple zones.');
  if (logistics.shortfall > 0) reviewDetails.push(`Shortfall of ${logistics.shortfall} units.`);

  const trace: AgentTraceStep[] = [
    {
      stage: 'intake_agent',
      label: 'Intake & Constraint Parser',
      status: intake.confidence === 'low' ? 'warn' : 'ok',
      durationMs: 4,
      summary: `${intake.unitsNeeded}u ${intake.category} -> ${intake.targetZone} (${intake.requiredCapabilities.join(', ') || 'standard'})`,
      payload: {
        category: intake.category,
        unitsNeeded: intake.unitsNeeded,
        targetZone: intake.targetZone,
        requiredCapabilities: intake.requiredCapabilities,
        confidence: intake.confidence,
      },
    },
    {
      stage: 'triage_agent',
      label: 'Severity & Priority Triage',
      status: triage.priority === 'P1' ? 'warn' : 'ok',
      durationMs: 3,
      summary: `${triage.priority} (${triage.severityScore}/100)`,
      payload: {
        priority: triage.priority,
        severityScore: triage.severityScore,
        requiresReview: triage.requiresReview,
      },
    },
    {
      stage: 'logistics_agent',
      label: 'Inventory & Peer Hub Matcher',
      status: logistics.shortfall > 0 || logistics.splitHubUsed ? 'warn' : 'ok',
      durationMs: 6,
      summary: logistics.rationale,
      payload: {
        totalAllocated: logistics.totalAllocated,
        shortfall: logistics.shortfall,
        splitHubUsed: logistics.splitHubUsed,
        slices: logistics.matchedSlices,
      },
    },
    {
      stage: 'dispatch_agent',
      label: 'Volunteer & Courier Dispatcher',
      status: needsReview ? 'warn' : 'ok',
      durationMs: 3,
      summary: needsReview
        ? `Held ${ticket.ticketId} for coordinator review (${reviewDetails.join(' ')})`
        : `Dispatched ${ticket.ticketId} via ${ticket.courierId}`,
      payload: {
        ticketId: ticket.ticketId,
        ticketStatus: ticket.status,
        courierId: ticket.courierId,
      },
    },
  ];

  return {
    status,
    intake,
    triage,
    logistics,
    ticket,
    updatedInventory: finalInventory,
    trace,
  };
}

export function confirmReservedTicket(
  inventory: ResourceItem[],
  ticket: DispatchTicket,
): { inventory: ResourceItem[]; ticket: DispatchTicket } {
  if (ticket.status !== 'reserved') {
    return { inventory, ticket };
  }
  return {
    inventory: applyTicketReservation(inventory, ticket.slices, 'commit'),
    ticket: { ...ticket, status: 'dispatched' },
  };
}

export function releaseReservedTicket(
  inventory: ResourceItem[],
  ticket: DispatchTicket,
): { inventory: ResourceItem[]; ticket: DispatchTicket } {
  if (ticket.status !== 'reserved') {
    return { inventory, ticket };
  }
  return {
    inventory: applyTicketReservation(inventory, ticket.slices, 'release'),
    ticket: { ...ticket, status: 'released' },
  };
}
