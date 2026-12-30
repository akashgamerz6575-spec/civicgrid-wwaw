import type { ByokConfig, ByokProvider } from '../services/byokClient';

interface ByokDrawerProps {
  config: ByokConfig;
  onChange: (next: ByokConfig) => void;
  onClose: () => void;
}

export function ByokDrawer({ config, onChange, onClose }: ByokDrawerProps) {
  return (
    <section className="byok-drawer" aria-label="Client-side BYOK LLM Configuration">
      <div className="byok-grid">
        <div className="field">
          <label className="field-label" htmlFor="byok-provider">
            Inference Provider (Client-Side Only)
          </label>
          <select
            id="byok-provider"
            className="select"
            value={config.provider}
            onChange={(e) =>
              onChange({ ...config, provider: e.target.value as ByokProvider })
            }
          >
            <option value="deterministic">Deterministic Local Solver (Zero-Key)</option>
            <option value="otari">Mozilla Otari Router (BYOK)</option>
            <option value="openai">OpenAI Compatible (BYOK)</option>
            <option value="anthropic">Anthropic Messages (BYOK)</option>
            <option value="ollama">Ollama Localhost</option>
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="byok-model">
            Model ID
          </label>
          <input
            id="byok-model"
            className="input mono"
            value={config.model}
            disabled={config.provider === 'deterministic'}
            onChange={(e) => onChange({ ...config, model: e.target.value })}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="byok-key">
            API Key (localStorage only)
          </label>
          <input
            id="byok-key"
            type="password"
            className="input mono"
            placeholder={config.provider === 'deterministic' ? 'Not required' : 'sk-...'}
            value={config.apiKey}
            disabled={config.provider === 'deterministic' || config.provider === 'ollama'}
            onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
          />
        </div>

        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </section>
  );
}
