import { z } from 'zod';
import type { AidRequestInput, ZoneId } from '../domain/types';

export type ByokProvider = 'deterministic' | 'otari' | 'openai' | 'anthropic' | 'ollama';

export interface ByokConfig {
  provider: ByokProvider;
  apiKey: string;
  endpointUrl: string;
  model: string;
}

const BYOK_STORAGE_KEY = 'civicgrid_byok_v1';

export const DEFAULT_BYOK_CONFIG: ByokConfig = {
  provider: 'deterministic',
  apiKey: '',
  endpointUrl: 'https://api.openai.com/v1/chat/completions',
  model: 'gpt-4o-mini',
};

const LlmExtractionSchema = z.object({
  zone: z.enum(['Zone A', 'Zone B', 'Zone C', 'Zone D']).optional(),
  units: z.number().int().min(1).max(200).optional(),
  notes: z.string().optional(),
});

export function loadByokConfig(): ByokConfig {
  try {
    const raw = window.localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return DEFAULT_BYOK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ByokConfig>;
    return {
      provider: parsed.provider ?? 'deterministic',
      apiKey: parsed.apiKey ?? '',
      endpointUrl: parsed.endpointUrl ?? DEFAULT_BYOK_CONFIG.endpointUrl,
      model: parsed.model ?? DEFAULT_BYOK_CONFIG.model,
    };
  } catch {
    return DEFAULT_BYOK_CONFIG;
  }
}

export function saveByokConfig(config: ByokConfig): void {
  try {
    window.localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ByokEnhancementResult {
  input: AidRequestInput;
  usedLiveModel: boolean;
  providerLabel: string;
  warning?: string;
}

export async function enhanceRequestWithByok(
  input: AidRequestInput,
  config: ByokConfig,
): Promise<ByokEnhancementResult> {
  if (config.provider === 'deterministic') {
    return {
      input,
      usedLiveModel: false,
      providerLabel: 'Deterministic Local Engine',
    };
  }

  if (config.provider !== 'ollama' && !config.apiKey.trim()) {
    return {
      input,
      usedLiveModel: false,
      providerLabel: `${config.provider} (no key -> local fallback)`,
      warning: 'No API key configured; executed with deterministic local engine.',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const systemPrompt =
      'Extract JSON with optional keys "zone" ("Zone A"|"Zone B"|"Zone C"|"Zone D") and "units" (integer 1-200) from the mutual-aid request. Respond with JSON only.';

    const isAnthropic = config.provider === 'anthropic';
    const url =
      config.provider === 'ollama'
        ? config.endpointUrl || 'http://localhost:11434/v1/chat/completions'
        : isAnthropic
          ? 'https://api.anthropic.com/v1/messages'
          : config.endpointUrl || 'https://api.openai.com/v1/chat/completions';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (isAnthropic) {
      headers['x-api-key'] = config.apiKey.trim();
      headers['anthropic-version'] = '2023-06-01';
    } else if (config.apiKey.trim()) {
      headers['Authorization'] = `Bearer ${config.apiKey.trim()}`;
    }

    const body = isAnthropic
      ? JSON.stringify({
          model: config.model || 'claude-3-5-haiku-latest',
          max_tokens: 180,
          system: systemPrompt,
          messages: [{ role: 'user', content: input.requestText }],
        })
      : JSON.stringify({
          model: config.model || 'gpt-4o-mini',
          temperature: 0,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: input.requestText },
          ],
        });

    const resp = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    });

    if (!resp.ok) {
      return {
        input,
        usedLiveModel: false,
        providerLabel: `${config.provider} (HTTP ${resp.status} -> fallback)`,
        warning: `Provider returned HTTP ${resp.status}; fell back to deterministic solver.`,
      };
    }

    const data = (await resp.json()) as Record<string, unknown>;
    let textContent = '';

    if (isAnthropic && Array.isArray(data['content'])) {
      const first = data['content'][0] as Record<string, unknown> | undefined;
      textContent = typeof first?.['text'] === 'string' ? first['text'] : '';
    } else if (Array.isArray(data['choices'])) {
      const first = data['choices'][0] as Record<string, unknown> | undefined;
      const msg = first?.['message'] as Record<string, unknown> | undefined;
      textContent = typeof msg?.['content'] === 'string' ? msg['content'] : '';
    }

    const jsonMatch = /\{[\s\S]*\}/.exec(textContent);
    if (!jsonMatch) {
      return {
        input,
        usedLiveModel: false,
        providerLabel: `${config.provider} (invalid JSON -> fallback)`,
        warning: 'Model output was not valid JSON; fell back to deterministic solver.',
      };
    }

    const validated = LlmExtractionSchema.safeParse(JSON.parse(jsonMatch[0]));
    if (!validated.success) {
      return {
        input,
        usedLiveModel: false,
        providerLabel: `${config.provider} (schema rejected -> fallback)`,
        warning: 'Model JSON failed schema validation; fell back to deterministic solver.',
      };
    }

    const nextZone: ZoneId | undefined = input.zoneOverride ?? validated.data.zone;
    const nextUnits: number | undefined = input.unitsOverride ?? validated.data.units;

    return {
      input: {
        requestText: input.requestText,
        zoneOverride: nextZone,
        unitsOverride: nextUnits,
      },
      usedLiveModel: true,
      providerLabel: `${config.provider} (${config.model})`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    return {
      input,
      usedLiveModel: false,
      providerLabel: `${config.provider} (error -> fallback)`,
      warning: `BYOK call failed (${msg}); fell back to deterministic solver.`,
    };
  } finally {
    window.clearTimeout(timer);
  }
}
