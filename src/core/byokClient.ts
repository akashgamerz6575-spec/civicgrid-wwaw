import { BYOKConfig } from './types';
import { DEFAULT_BYOK_CONFIG } from './initialData';

const STORAGE_KEY = 'civicgrid_byok_config_v1';

export function loadBYOKConfig(): BYOKConfig {
  if (typeof localStorage === 'undefined') return DEFAULT_BYOK_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BYOK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BYOKConfig>;
    return {
      ...DEFAULT_BYOK_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_BYOK_CONFIG;
  }
}

export function saveBYOKConfig(config: BYOKConfig): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export interface BYOKTestResult {
  ok: boolean;
  message: string;
  latencyMs: number;
}

/**
 * Generates an enhanced coordinator briefing using the user's BYOK LLM provider.
 * Falls back cleanly if deterministic mode is selected or if a browser CORS/key error occurs.
 */
export async function generateBYOKBriefing(
  config: BYOKConfig,
  systemContext: string,
  userPrompt: string
): Promise<{ text: string | null; error?: string }> {
  if (config.provider === 'deterministic') {
    return { text: null };
  }

  try {
    if (config.provider === 'anthropic') {
      const res = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: 220,
          system: systemContext,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!res.ok) {
        return { text: null, error: `Anthropic HTTP ${res.status}` };
      }
      const data = (await res.json()) as { content?: Array<{ text?: string }> };
      return { text: data.content?.[0]?.text ?? null };
    }

    if (config.provider === 'ollama') {
      const res = await fetch(config.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: config.model,
          stream: false,
          messages: [
            { role: 'system', content: systemContext },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        return { text: null, error: `Ollama HTTP ${res.status}` };
      }
      const data = (await res.json()) as { message?: { content?: string } };
      return { text: data.message?.content ?? null };
    }

    // OpenAI-compatible (Mozilla Otari or OpenAI)
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (config.apiKey.trim()) {
      headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    }

    const res = await fetch(config.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        max_tokens: 220,
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemContext },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      return { text: null, error: `${config.provider} HTTP ${res.status}` };
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return { text: data.choices?.[0]?.message?.content ?? null };
  } catch (err) {
    return {
      text: null,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function testBYOKConnection(config: BYOKConfig): Promise<BYOKTestResult> {
  const start = performance.now();
  if (config.provider === 'deterministic') {
    return {
      ok: true,
      message: 'Zero-Key Deterministic Browser Engine is active and ready.',
      latencyMs: Math.round(performance.now() - start),
    };
  }

  const res = await generateBYOKBriefing(
    config,
    'You are a concise CivicGrid health-check responder.',
    'Reply with "OK" if you can read this.'
  );
  const latencyMs = Math.round(performance.now() - start);
  if (res.text) {
    return {
      ok: true,
      message: `Connected to ${config.provider} (${config.model}). Response: ${res.text.slice(0, 60)}`,
      latencyMs,
    };
  }
  return {
    ok: false,
    message: `Could not reach ${config.provider}: ${res.error ?? 'Unknown error'}. Deterministic fallback remains active.`,
    latencyMs,
  };
}
