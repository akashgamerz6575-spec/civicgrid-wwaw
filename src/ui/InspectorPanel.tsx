import { useState } from 'react';
import type {
  AgentTraceStep,
  DispatchTicket,
  WWAWValidationReport,
} from '../domain/types';
import type { WebMCPRegistrationStatus } from '../services/webmcpBridge';
import type { InspectorTab } from '../state/dispatchReducer';

interface InspectorPanelProps {
  activeTab: InspectorTab;
  trace: AgentTraceStep[];
  tickets: DispatchTicket[];
  webmcpStatus: WebMCPRegistrationStatus;
  wwawReport: WWAWValidationReport | null;
  wwawError: string | null;
  wwawLoading: boolean;
  onSelectTab: (tab: InspectorTab) => void;
  onValidateUrl: (url: string) => void;
  onReleaseTicket: (ticketId: string) => void;
}

const PRESET_MANIFESTS = [
  { label: 'CivicGrid Self', url: '/agent-manifest.json' },
  { label: 'Food Pantry', url: '/agents/food-pantry.json' },
  { label: 'Medical Triage', url: '/agents/medical-triage.json' },
  { label: 'Shelter Hub', url: '/agents/shelter-warmth.json' },
];

export function InspectorPanel({
  activeTab,
  trace,
  tickets,
  webmcpStatus,
  wwawReport,
  wwawError,
  wwawLoading,
  onSelectTab,
  onValidateUrl,
  onReleaseTicket,
}: InspectorPanelProps) {
  const [manifestUrl, setManifestUrl] = useState('/agent-manifest.json');

  return (
    <>
      <div className="tab-strip" role="tablist" aria-label="Inspector views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'trace'}
          className="tab-btn"
          onClick={() => onSelectTab('trace')}
          data-testid="tab-trace"
        >
          TRACE ({trace.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'wwaw'}
          className="tab-btn"
          onClick={() => onSelectTab('wwaw')}
          data-testid="tab-wwaw"
        >
          WWAW SPEC
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tickets'}
          className="tab-btn"
          onClick={() => onSelectTab('tickets')}
          data-testid="tab-tickets"
        >
          TICKETS ({tickets.length})
        </button>
      </div>

      <div className="pane-body">
        {activeTab === 'trace' && (
          <>
            <div className="trace-card">
              <div className="trace-head">
                <span className="field-label">WebMCP Runtime</span>
                <span className="badge badge-pass">{webmcpStatus.mode}</span>
              </div>
              <span className="mono-tag">
                Tools: {webmcpStatus.registeredToolNames.join(', ')}
              </span>
            </div>

            {trace.length === 0 ? (
              <div className="trace-card">
                <strong>No dispatch run yet</strong>
                <span className="mono-tag">
                  Submit an aid request or pick a preloaded scenario to inspect the 4-stage agent
                  handoff trace.
                </span>
              </div>
            ) : (
              trace.map((step, idx) => (
                <div key={step.stage} className="trace-card" data-testid={`trace-${step.stage}`}>
                  <div className="trace-head">
                    <strong>
                      {idx + 1}. {step.label}
                    </strong>
                    <span
                      className={`badge ${
                        step.status === 'ok'
                          ? 'badge-pass'
                          : step.status === 'warn'
                            ? 'badge-warn'
                            : 'badge-fail'
                      }`}
                    >
                      {step.status} · {step.durationMs}ms
                    </span>
                  </div>
                  <span>{step.summary}</span>
                  <pre className="trace-payload">{JSON.stringify(step.payload, null, 2)}</pre>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'wwaw' && (
          <>
            <div className="field">
              <label className="field-label" htmlFor="wwaw-url-input">
                Manifest URL (HTTPS / Local)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="wwaw-url-input"
                  className="input mono"
                  style={{ flex: 1, minWidth: 0 }}
                  value={manifestUrl}
                  onChange={(e) => setManifestUrl(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={wwawLoading}
                  onClick={() => onValidateUrl(manifestUrl)}
                  data-testid="validate-manifest-btn"
                >
                  {wwawLoading ? 'Checking...' : 'Validate'}
                </button>
              </div>
            </div>

            <div className="filter-strip">
              {PRESET_MANIFESTS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  className="filter-btn"
                  onClick={() => {
                    setManifestUrl(p.url);
                    onValidateUrl(p.url);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {wwawError && (
              <div className="banner banner-error" role="alert">
                <strong>Fetch / Parse Error</strong>
                <span>{wwawError}</span>
              </div>
            )}

            {wwawReport && (
              <>
                <div
                  className={`banner ${wwawReport.valid ? 'banner-ok' : 'banner-error'}`}
                  data-testid="wwaw-report-summary"
                >
                  <div className="trace-head">
                    <strong>{wwawReport.siteName ?? wwawReport.url}</strong>
                    <span className={`badge ${wwawReport.valid ? 'badge-pass' : 'badge-fail'}`}>
                      {wwawReport.valid ? 'COMPLIANT' : 'NON-COMPLIANT'}
                    </span>
                  </div>
                  <span className="mono-tag">
                    spec={wwawReport.specVersion ?? 'none'} · tools={wwawReport.toolCount} ·
                    networks={wwawReport.networkCount} · cors={wwawReport.corsHeader ?? 'none'}
                  </span>
                </div>

                <div className="scenario-list">
                  {wwawReport.checks.map((c) => (
                    <div key={c.id} className="check-row">
                      <div>
                        <div>
                          <strong>{c.label}</strong>
                        </div>
                        <div className="mono-tag">{c.detail}</div>
                      </div>
                      <span
                        className={`badge ${
                          c.status === 'pass'
                            ? 'badge-pass'
                            : c.status === 'warn'
                              ? 'badge-warn'
                              : 'badge-fail'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'tickets' && (
          <>
            {tickets.length === 0 ? (
              <div className="trace-card">
                <strong>No dispatch tickets</strong>
                <span className="mono-tag">
                  Reservations and confirmed dispatches appear here with rollback controls.
                </span>
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.ticketId} className="trace-card">
                  <div className="trace-head">
                    <strong className="mono">
                      {t.ticketId} · {t.priority} · {t.targetZone}
                    </strong>
                    <span
                      className={`badge ${
                        t.status === 'dispatched'
                          ? 'badge-pass'
                          : t.status === 'reserved'
                            ? 'badge-warn'
                            : 'badge-fail'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <span>{t.requestSummary}</span>
                  <span className="mono-tag">
                    {t.totalUnits} units · {t.courierId}
                  </span>
                  {t.status === 'reserved' && (
                    <div className="btn-row">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onReleaseTicket(t.ticketId)}
                      >
                        Release Stock
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        )}
      </div>
    </>
  );
}
