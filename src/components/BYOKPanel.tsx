import React, { useState } from 'react';
import { BYOKConfig, InferenceProvider, WebMCPToolRegistration } from '../core/types';
import { PROVIDER_DEFAULTS } from '../core/initialData';
import { testBYOKConnection } from '../core/byokClient';
import { KeyRound, Cpu, CheckCircle2, AlertTriangle } from 'lucide-react';

interface BYOKPanelProps {
  config: BYOKConfig;
  onChange: (next: BYOKConfig) => void;
  webmcpTools: WebMCPToolRegistration[];
  nativeWebMCP: boolean;
}

export const BYOKPanel: React.FC<BYOKPanelProps> = ({
  config,
  onChange,
  webmcpTools,
  nativeWebMCP,
}) => {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleProviderChange = (provider: InferenceProvider) => {
    const defaults = PROVIDER_DEFAULTS[provider];
    onChange({
      ...config,
      provider,
      endpoint: defaults.endpoint,
      model: defaults.model,
    });
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    const res = await testBYOKConnection(config);
    setTestResult({ ok: res.ok, message: `${res.message} (${res.latencyMs}ms)` });
    setTesting(false);
  };

  const providerMeta = PROVIDER_DEFAULTS[config.provider];

  return (
    <div className="two-col">
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <KeyRound size={16} color="#f59e0b" />
            BYOK & Inference Router Configuration
          </h2>
          <span className="pill green">Client-Side Only (localStorage)</span>
        </div>

        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          CivicGrid runs with zero server secrets. Use the built-in{' '}
          <strong>Zero-Key Deterministic Engine</strong> or connect your own{' '}
          <strong>Mozilla Otari</strong>, OpenAI, Anthropic, or local Ollama endpoint.
        </p>

        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          Inference Provider
          <select
            className="select"
            style={{ marginTop: '0.3rem' }}
            value={config.provider}
            onChange={(e) => handleProviderChange(e.target.value as InferenceProvider)}
          >
            {(Object.keys(PROVIDER_DEFAULTS) as InferenceProvider[]).map((key) => (
              <option key={key} value={key}>
                {PROVIDER_DEFAULTS[key].label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          Endpoint URL
          <input
            className="input"
            style={{ marginTop: '0.3rem', fontFamily: 'var(--mono)', fontSize: '0.78rem' }}
            value={config.endpoint}
            disabled={config.provider === 'deterministic'}
            onChange={(e) => onChange({ ...config, endpoint: e.target.value })}
          />
        </label>

        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          Model ID
          <input
            className="input"
            style={{ marginTop: '0.3rem', fontFamily: 'var(--mono)', fontSize: '0.78rem' }}
            value={config.model}
            disabled={config.provider === 'deterministic'}
            onChange={(e) => onChange({ ...config, model: e.target.value })}
          />
        </label>

        {providerMeta.requiresKey && (
          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>
            API Key (stored only in your browser localStorage)
            <input
              type="password"
              className="input"
              style={{ marginTop: '0.3rem', fontFamily: 'var(--mono)', fontSize: '0.78rem' }}
              value={config.apiKey}
              placeholder="sk-... or otari-..."
              onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
            />
          </label>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button type="button" className="btn primary" disabled={testing} onClick={handleTest}>
            {testing ? 'Testing...' : 'Test Inference Connection'}
          </button>
          {config.provider !== 'deterministic' && (
            <button
              type="button"
              className="btn secondary"
              onClick={() => handleProviderChange('deterministic')}
            >
              Reset to Zero-Key Mode
            </button>
          )}
        </div>

        {testResult && (
          <div className="check-row">
            {testResult.ok ? (
              <CheckCircle2 size={16} color="#10b981" />
            ) : (
              <AlertTriangle size={16} color="#f59e0b" />
            )}
            <span style={{ fontSize: '0.82rem' }}>{testResult.message}</span>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Cpu size={16} color="#38bdf8" />
            WebMCP Tool Registry
          </h2>
          <span className={`pill ${nativeWebMCP ? 'green' : 'cyan'}`}>
            {nativeWebMCP
              ? 'navigator.modelContext Active'
              : 'Browser Runtime Fallback Active'}
          </span>
        </div>

        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          CivicGrid registers its operational tools via{' '}
          <code>navigator.modelContext.registerTool</code> when running in a WebMCP-enabled browser,
          with automatic fallback to the in-page browser agent runtime.
        </p>

        <div className="resource-list">
          {webmcpTools.map((t) => (
            <div key={t.name} className="resource-card">
              <div className="resource-top">
                <span className="resource-name" style={{ fontFamily: 'var(--mono)' }}>
                  {t.name}
                </span>
                <span className="pill cyan">{t.registeredVia}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {t.description}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
