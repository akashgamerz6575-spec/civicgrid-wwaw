import { AidResource, BYOKConfig } from './types';

export const INITIAL_RESOURCES: AidResource[] = [
  {
    id: 'res-med-insulin',
    name: 'Cold-Chain Insulin & Glucometer Kits',
    category: 'medical',
    hubName: 'Mercy Mobile Medical Triage',
    zone: 'Zone B',
    available: 18,
    capacity: 24,
    unit: 'kits',
    coldChain: true,
    peerManifestUrl: '/agents/medical-triage.json',
  },
  {
    id: 'res-med-trauma',
    name: 'First-Aid & Trauma Field Packs',
    category: 'medical',
    hubName: 'CivicGrid Central Depot',
    zone: 'Zone A',
    available: 32,
    capacity: 40,
    unit: 'packs',
  },
  {
    id: 'res-food-meals',
    name: 'Family Emergency Meal Boxes (72h)',
    category: 'food',
    hubName: 'Northside Community Pantry',
    zone: 'Zone C',
    available: 45,
    capacity: 60,
    unit: 'boxes',
    peerManifestUrl: '/agents/food-pantry.json',
  },
  {
    id: 'res-food-formula',
    name: 'Infant Formula & Potable Water Cases',
    category: 'food',
    hubName: 'Northside Community Pantry',
    zone: 'Zone C',
    available: 20,
    capacity: 30,
    unit: 'cases',
    peerManifestUrl: '/agents/food-pantry.json',
  },
  {
    id: 'res-shelter-cots',
    name: 'Accessible Warming Cots & Thermal Blankets',
    category: 'shelter',
    hubName: 'Harbor Shelter & Warmth Hub',
    zone: 'Zone D',
    available: 28,
    capacity: 36,
    unit: 'beds',
    accessible: true,
    peerManifestUrl: '/agents/shelter-warmth.json',
  },
  {
    id: 'res-power-battery',
    name: 'Portable LiFePO4 Backup Power Stations (1kWh)',
    category: 'power',
    hubName: 'Harbor Shelter & Warmth Hub',
    zone: 'Zone B',
    available: 10,
    capacity: 14,
    unit: 'units',
    peerManifestUrl: '/agents/shelter-warmth.json',
  },
  {
    id: 'res-transport-van',
    name: 'Wheelchair-Accessible EV Medical Shuttle',
    category: 'transport',
    hubName: 'CivicGrid Volunteer Fleet',
    zone: 'Zone A',
    available: 5,
    capacity: 6,
    unit: 'trips',
    accessible: true,
  },
];

export interface ScenarioPreset {
  id: string;
  label: string;
  badge: string;
  prompt: string;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'insulin-zone-b',
    label: 'Insulin Cold-Chain (Zone B)',
    badge: 'P1 Medical',
    prompt:
      'Urgent: 2 elderly residents in Zone B need cold-chain insulin kits immediately due to a localized power outage.',
  },
  {
    id: 'shelter-outage',
    label: 'Warming Shelter (6 People)',
    badge: 'Shelter',
    prompt:
      '6 people displaced by heating failure in Zone D need accessible warming cots and thermal blankets tonight.',
  },
  {
    id: 'pantry-formula',
    label: 'Infant Formula & Meals',
    badge: 'Cross-Hub Food',
    prompt:
      '4 families in Zone C need infant formula and potable water cases plus emergency meal boxes.',
  },
  {
    id: 'accessible-shuttle',
    label: 'Accessible Clinic Shuttle',
    badge: 'Transport',
    prompt:
      'Need wheelchair-accessible transport for 1 patient in Zone A to reach dialysis clinic within 45 minutes.',
  },
];

export const DEFAULT_BYOK_CONFIG: BYOKConfig = {
  provider: 'deterministic',
  endpoint: '',
  model: 'deterministic-civicgrid-v1',
  apiKey: '',
};

export const PROVIDER_DEFAULTS: Record<
  BYOKConfig['provider'],
  { label: string; endpoint: string; model: string; requiresKey: boolean }
> = {
  deterministic: {
    label: 'Zero-Key Deterministic Engine (Built-In)',
    endpoint: 'browser://local-engine',
    model: 'deterministic-civicgrid-v1',
    requiresKey: false,
  },
  otari: {
    label: 'Mozilla Otari Router (BYOK)',
    endpoint: 'https://api.otari.mozilla.org/v1/chat/completions',
    model: 'otari/default-router',
    requiresKey: true,
  },
  openai: {
    label: 'OpenAI / Compatible (BYOK)',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    requiresKey: true,
  },
  anthropic: {
    label: 'Anthropic Claude (BYOK)',
    endpoint: 'https://api.anthropic.com/v1/messages',
    model: 'claude-3-5-haiku-latest',
    requiresKey: true,
  },
  ollama: {
    label: 'Local Ollama (Zero-Cloud)',
    endpoint: 'http://localhost:11434/api/chat',
    model: 'llama3.2',
    requiresKey: false,
  },
};
