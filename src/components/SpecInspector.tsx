import React, { useState } from 'react';
import { validateWWAWManifest } from '../core/wwawValidator';
import { ValidationReport } from '../core/types';
import { CheckCircle2, AlertTriangle, XCircle, Globe, ShieldCheck } from 'lucide-react';

const BUILTIN_ENDPOINTS = [
  { label: 'CivicGrid (/agent-manifest.json)', url: '/agent-manifest.json' },
  { label: 'Northside Food Pantry', url: '/agents/food-pantry.json' },
  { label: 'Mercy Medical Triage', url: '/agents/medical-triage.json' },
  { label: 'Harbor Shelter & Warmth', url: '/agents/shelter-warmth.json' },
];

export const SpecInspector: React.FC = () => {
  const [urlInput, setUrlInput] = useState('/agent-manifest.json');
  const [rawJson, setRawJson] = useState('');
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const inspectUrl = async (targetUrl: string) => {
    setLoading(true);
    setFetchError(null);
    setUrlInput(targetUrl);
    try {
      const res = await fetch(targetUrl, { mode: 'cors' });
      const corsHeader = res.headers.get('access-control-allow-origin');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const data = await res.json();
      setRawJson(JSON.stringify(data, null, 2));
      setReport(validateWWAWManifest(data, corsHeader ?? 'same-origin / not exposed'));
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? `${err.message} — Ensure the target server sends Access-Control-Allow-Origin: *`
          : 'Failed to fetch manifest'
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  const inspectRawJson = () => {
    setFetchError(null);
    try {
      const parsed = JSON.parse(rawJson);
      setReport(validateWWAWManifest(parsed, null));
    } catch (err) {
      setFetchError(err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON');
      setReport(null);
    }
  };

  return (
    <div className="two-col">
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Globe size={16} color="#38bdf8" />
            WWAW Spec Inspector & Cross-Origin Peer Tester
          </h2>
          <span className="pill cyan">Reusable Community Tool</span>
        </div>

        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Fetch any external <code>agent-manifest.json</code> over HTTPS + CORS or paste raw JSON
          to verify Worldwide Agentic Web (WWAW) MVP compliance.
        </p>

        <div className="preset-row">
          {BUILTIN_ENDPOINTS.map((ep) => (
            <button
              key={ep.url}
              type="button"
              className="preset-btn"
              onClick={() => void inspectUrl(ep.url)}
            >
              {ep.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            className="input"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/agent-manifest.json"
          />
          <button
            type="button"
            className="btn primary"
            disabled={loading}
            onClick={() => void inspectUrl(urlInput)}
          >
            {loading ? 'Fetching...' : 'Inspect URL'}
          </button>
        </div>

        <textarea
          className="textarea"
          rows={11}
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
          placeholder="Or paste raw agent-manifest.json here and click Validate JSON..."
          style={{ fontFamily: 'var(--mono)', fontSize: '0.76rem' }}
        />

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn secondary" onClick={inspectRawJson}>
            Validate Pasted JSON
          </button>
        </div>

        {fetchError && (
          <div className="pill red" style={{ borderRadius: 8, padding: '0.6rem 0.8rem' }}>
            {fetchError}
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <ShieldCheck size={16} color="#10b981" />
            Compliance Report
          </h2>
          {report && (
            <span className={`pill ${report.valid ? 'green' : 'red'}`}>
              Score: {report.score}/100 ({report.valid ? 'PASS' : 'FAIL'})
            </span>
          )}
        </div>

        {!report ? (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Select one of the CivicGrid or peer hub endpoints on the left (or paste an external
            URL) to run a live WWAW MVP compliance audit.
          </p>
        ) : (
          <>
            <div className="resource-meta">
              <span>
                Site: <strong>{report.manifestName}</strong>
              </span>
              <span>
                Spec: <strong>{report.specVersion}</strong>
              </span>
              <span>
                Networks: <strong>{report.networkCount}</strong>
              </span>
              <span>
                Agents: <strong>{report.agentCount}</strong>
              </span>
              <span>
                Tools: <strong>{report.toolCount}</strong>
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {report.checks.map((c) => (
                <div key={c.id} className="check-row">
                  {c.status === 'pass' && <CheckCircle2 size={16} color="#10b981" />}
                  {c.status === 'warn' && <AlertTriangle size={16} color="#f59e0b" />}
                  {c.status === 'fail' && <XCircle size={16} color="#ef4444" />}
                  <div>
                    <div style={{ fontSize: '0.83rem', fontWeight: 700 }}>{c.label}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {c.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {report.tools.length > 0 && (
              <div>
                <h3 style={{ margin: '0.4rem 0', fontSize: '0.85rem' }}>
                  Discovered Front-Agent Tools
                </h3>
                <div className="code-block">
                  {JSON.stringify(report.tools, null, 2)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
