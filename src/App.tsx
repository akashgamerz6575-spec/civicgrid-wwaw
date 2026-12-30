import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Box,
  Cpu,
  Globe,
  KeyRound,
  Send,
  Shield,
  Ticket,
  RotateCcw,
} from 'lucide-react';
import {
  AidResource,
  BYOKConfig,
  DispatchTicket,
  ResourceCategory,
  TraceEvent,
  WebMCPToolRegistration,
} from './core/types';
import { INITIAL_RESOURCES, SCENARIO_PRESETS } from './core/initialData';
import { runDeterministicPipeline } from './core/deterministicEngine';
import { generateBYOKBriefing, loadBYOKConfig, saveBYOKConfig } from './core/byokClient';
import { webmcpBridge } from './core/webmcpBridge';
import { validateWWAWManifest } from './core/wwawValidator';
import { AgentTopology } from './components/AgentTopology';
import { SpecInspector } from './components/SpecInspector';
import { BYOKPanel } from './components/BYOKPanel';

type ActiveTab = 'ops' | 'inspector' | 'byok';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('ops');
  const [resources, setResources] = useState<AidResource[]>(INITIAL_RESOURCES);
  const [tickets, setTickets] = useState<DispatchTicket[]>([]);
  const [trace, setTrace] = useState<TraceEvent[]>([]);
  const [assistantSummary, setAssistantSummary] = useState<string>(
    'CivicGrid Coordinator standing by. Pick a crisis scenario or describe a neighborhood need to watch front_agent orchestrate intake, triage, logistics, and dispatch in your browser.'
  );
  const [requestText, setRequestText] = useState(SCENARIO_PRESETS[0].prompt);
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | 'all'>('all');
  const [running, setRunning] = useState(false);
  const [byokConfig, setByokConfig] = useState<BYOKConfig>(() => loadBYOKConfig());
  const [webmcpTools, setWebmcpTools] = useState<WebMCPToolRegistration[]>([]);

  const resourcesRef = useRef(resources);
  resourcesRef.current = resources;

  const nativeWebMCP = useMemo(() => webmcpBridge.isNativeWebMCPAvailable(), []);

  useEffect(() => {
    saveBYOKConfig(byokConfig);
  }, [byokConfig]);

  const executeAidWorkflow = async (text: string) => {
    if (!text.trim()) return;
    setRunning(true);

    const result = runDeterministicPipeline(
      text.trim(),
      resourcesRef.current,
      byokConfig.provider
    );

    let finalSummary = result.assistantSummary;
    const finalTrace = [...result.trace];

    if (byokConfig.provider !== 'deterministic') {
      const byokResp = await generateBYOKBriefing(
        byokConfig,
        'You are CivicGrid Front Agent. Summarize the multi-agent dispatch outcome in 2 concise operational sentences.',
        `Request: ${text}\nOutcome: ${result.assistantSummary}`
      );
      if (byokResp.text) {
        finalSummary = byokResp.text;
      } else if (byokResp.error) {
        finalTrace.push({
          id: `tr-byok-${Date.now()}`,
          timestamp: new Date().toISOString(),
          agentId: 'civicgrid-front',
          agentLabel: 'BYOK Router Fallback',
          action: 'byok_fallback',
          summary: `BYOK provider returned "${byokResp.error}"; completed safely via Deterministic Browser Engine.`,
          durationMs: 5,
          status: 'warning',
        });
      }
    }

    setResources(result.updatedResources);
    setTrace(finalTrace);
    setAssistantSummary(finalSummary);
    if (result.ticket) {
      setTickets((prev) => [result.ticket!, ...prev]);
    }
    setRunning(false);
    return result;
  };

  // Register WebMCP tools on mount
  useEffect(() => {
    const registered = webmcpBridge.registerTools([
      {
        name: 'submit_aid_request',
        description:
          'Parse and route a community mutual-aid request through intake, triage, logistics, and dispatch.',
        inputSchema: {
          type: 'object',
          properties: { requestText: { type: 'string' } },
          required: ['requestText'],
        },
        execute: async (args) => {
          const text = String(args.requestText ?? '');
          const res = await executeAidWorkflow(text);
          return {
            summary: res?.assistantSummary ?? 'Empty request',
            ticketId: res?.ticket?.id ?? null,
          };
        },
      },
      {
        name: 'search_mutual_aid_resources',
        description: 'Search live mutual-aid inventory across local and federated neighborhood hubs.',
        inputSchema: {
          type: 'object',
          properties: { category: { type: 'string' }, zone: { type: 'string' } },
        },
        execute: async (args) => {
          const cat = String(args.category ?? 'all');
          const matches = resourcesRef.current.filter(
            (r) => (cat === 'all' || r.category === cat) && r.available > 0
          );
          return { count: matches.length, resources: matches };
        },
      },
      {
        name: 'reserve_resource_allocation',
        description: 'Reserve units from a mutual-aid resource item.',
        inputSchema: {
          type: 'object',
          properties: {
            resourceId: { type: 'string' },
            quantity: { type: 'number' },
          },
          required: ['resourceId', 'quantity'],
        },
        execute: async (args) => {
          const id = String(args.resourceId ?? '');
          const qty = Math.max(1, Number(args.quantity ?? 1));
          const target = resourcesRef.current.find((r) => r.id === id);
          if (!target || target.available < qty) {
            return { reserved: false, reason: 'Insufficient stock or unknown resourceId' };
          }
          setResources((prev) =>
            prev.map((r) => (r.id === id ? { ...r, available: r.available - qty } : r))
          );
          return { reserved: true, resourceId: id, quantity: qty };
        },
      },
      {
        name: 'query_peer_hub',
        description: 'Fetch and validate a peer hub WWAW agent-manifest.json over CORS.',
        inputSchema: {
          type: 'object',
          properties: { manifestUrl: { type: 'string' } },
          required: ['manifestUrl'],
        },
        execute: async (args) => {
          const url = String(args.manifestUrl ?? '/agent-manifest.json');
          const res = await fetch(url, { mode: 'cors' });
          const data = await res.json();
          const report = validateWWAWManifest(data, res.headers.get('access-control-allow-origin'));
          return {
            manifestName: report.manifestName,
            valid: report.valid,
            score: report.score,
          };
        },
      },
    ]);
    setWebmcpTools(registered);
  }, []);

  const filteredResources = useMemo(
    () =>
      resources.filter((r) => categoryFilter === 'all' || r.category === categoryFilter),
    [resources, categoryFilter]
  );

  const resetBoard = () => {
    setResources(INITIAL_RESOURCES);
    setTickets([]);
    setTrace([]);
    setAssistantSummary(
      'Board reset to initial neighborhood hub stock levels. Ready for new aid dispatch.'
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Shield size={20} />
          </div>
          <div>
            <h1 className="brand-title">CivicGrid</h1>
            <p className="brand-sub">
              Open Agentic Mutual-Aid Mesh · WWAW MVP Spec + WebMCP
            </p>
          </div>
        </div>

        <div className="status-pills">
          <span className="pill green">WWAW /agent-manifest.json</span>
          <span className="pill cyan">
            <Cpu size={13} />
            {nativeWebMCP ? 'WebMCP Native' : 'WebMCP Runtime Fallback'}
          </span>
          <span className="pill amber">
            <KeyRound size={13} />
            {byokConfig.provider === 'deterministic'
              ? 'Zero-Key Engine'
              : `BYOK: ${byokConfig.provider}`}
          </span>
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Primary sections">
        <button
          type="button"
          className={`nav-tab ${activeTab === 'ops' ? 'active' : ''}`}
          onClick={() => setActiveTab('ops')}
        >
          <Activity size={15} />
          Operations &amp; Agent Mesh
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'inspector' ? 'active' : ''}`}
          onClick={() => setActiveTab('inspector')}
        >
          <Globe size={15} />
          WWAW Spec Inspector &amp; Peer Tester
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'byok' ? 'active' : ''}`}
          onClick={() => setActiveTab('byok')}
        >
          <KeyRound size={15} />
          BYOK &amp; WebMCP ({webmcpTools.length})
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'ops' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <AgentTopology trace={trace} />

            <div className="ops-grid">
              {/* Left Column: Intake + Trace */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <Send size={16} color="#10b981" />
                      Citizen &amp; Coordinator Aid Intake
                    </h2>
                    <button type="button" className="btn secondary" onClick={resetBoard}>
                      <RotateCcw size={14} />
                      Reset Stock
                    </button>
                  </div>

                  <div className="preset-row">
                    {SCENARIO_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="preset-btn"
                        onClick={() => {
                          setRequestText(preset.prompt);
                          void executeAidWorkflow(preset.prompt);
                        }}
                      >
                        <span className="preset-badge">{preset.badge}</span>
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    className="textarea"
                    rows={3}
                    value={requestText}
                    onChange={(e) => setRequestText(e.target.value)}
                    placeholder="Describe aid needed, neighborhood zone (Zone A-D), and people impacted..."
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      Runs 100% in-browser via <code>front_agent</code> →{' '}
                      <code>intake</code> → <code>triage</code> → <code>logistics</code> →{' '}
                      <code>dispatch</code>
                    </span>
                    <button
                      type="button"
                      className="btn primary"
                      disabled={running || !requestText.trim()}
                      onClick={() => void executeAidWorkflow(requestText)}
                    >
                      <Send size={14} />
                      {running ? 'Dispatching...' : 'Run Agent Mesh'}
                    </button>
                  </div>

                  <div className="ticket-card">
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#34d399', marginBottom: '0.2rem' }}>
                      COORDINATOR OUTCOME
                    </div>
                    <div style={{ fontSize: '0.86rem' }}>{assistantSummary}</div>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <Activity size={16} color="#38bdf8" />
                      Live Multi-Agent Execution Trace
                    </h2>
                    <span className="pill">{trace.length} steps</span>
                  </div>

                  {trace.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      Click any scenario preset above or submit a request to inspect live
                      agent-to-agent handoffs and tool calls.
                    </p>
                  ) : (
                    <div className="trace-list">
                      {trace.map((ev) => (
                        <div key={ev.id} className="trace-item">
                          <div className="trace-head">
                            <span className="trace-agent">{ev.agentLabel}</span>
                            <span className="trace-meta">
                              {ev.toolName ? `tool:${ev.toolName} · ` : ''}
                              {ev.durationMs}ms
                            </span>
                          </div>
                          <p className="trace-summary">{ev.summary}</p>
                          {(ev.toolArgs || ev.toolResult) && (
                            <details style={{ marginTop: '0.35rem' }}>
                              <summary
                                style={{
                                  fontSize: '0.74rem',
                                  color: 'var(--text-muted)',
                                  cursor: 'pointer',
                                }}
                              >
                                Inspect JSON payload
                              </summary>
                              <div className="code-block">
                                {JSON.stringify(
                                  { args: ev.toolArgs, result: ev.toolResult },
                                  null,
                                  2
                                )}
                              </div>
                            </details>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Live Mutual-Aid Resource Board + Dispatch Tickets */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <Box size={16} color="#10b981" />
                      Live Mutual-Aid Resource Board
                    </h2>
                    <select
                      className="select"
                      style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.78rem' }}
                      value={categoryFilter}
                      onChange={(e) =>
                        setCategoryFilter(e.target.value as ResourceCategory | 'all')
                      }
                    >
                      <option value="all">All Categories</option>
                      <option value="medical">Medical</option>
                      <option value="food">Food &amp; Water</option>
                      <option value="shelter">Shelter &amp; Warmth</option>
                      <option value="power">Backup Power</option>
                      <option value="transport">Accessible Transport</option>
                    </select>
                  </div>

                  <div className="resource-list">
                    {filteredResources.map((res) => {
                      const pct = Math.round((res.available / res.capacity) * 100);
                      return (
                        <div key={res.id} className="resource-card">
                          <div className="resource-top">
                            <span className="resource-name">{res.name}</span>
                            <span className={`pill ${res.available > 5 ? 'green' : 'amber'}`}>
                              {res.available}/{res.capacity} {res.unit}
                            </span>
                          </div>
                          <div className="resource-meta">
                            <span>{res.hubName}</span>
                            <span>·</span>
                            <span>{res.zone}</span>
                            {res.coldChain && <span>· Cold-Chain</span>}
                            {res.accessible && <span>· Accessible</span>}
                            {res.peerManifestUrl && <span>· Federated WWAW Peer</span>}
                          </div>
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <Ticket size={16} color="#f59e0b" />
                      Active Dispatch Tickets
                    </h2>
                    <span className="pill">{tickets.length} issued</span>
                  </div>

                  {tickets.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      No dispatch tickets issued yet. Run an aid request to reserve stock and
                      assign a volunteer courier.
                    </p>
                  ) : (
                    <div className="resource-list">
                      {tickets.map((tk) => (
                        <div key={tk.id} className="ticket-card">
                          <div className="resource-top">
                            <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                              {tk.id} · {tk.resourceName}
                            </span>
                            <span className="pill amber">
                              {tk.priority} ({tk.severityScore}/100)
                            </span>
                          </div>
                          <div className="resource-meta" style={{ marginTop: '0.25rem' }}>
                            <span>
                              Allocated: {tk.quantityAllocated} {tk.unit}
                            </span>
                            <span>·</span>
                            <span>To: {tk.zone}</span>
                            <span>·</span>
                            <span>Courier: {tk.courierAssigned}</span>
                            <span>·</span>
                            <span>ETA: {tk.etaMinutes}m</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'inspector' && <SpecInspector />}

        {activeTab === 'byok' && (
          <BYOKPanel
            config={byokConfig}
            onChange={setByokConfig}
            webmcpTools={webmcpTools}
            nativeWebMCP={nativeWebMCP}
          />
        )}
      </main>

      <footer className="footer-bar">
        <span>
          CivicGrid · Built by <strong>Team Goat</strong> (akashgamerz6575@gmail.com) ·
          Apache-2.0 Open Source
        </span>
        <span>
          Public Manifest:{' '}
          <a href="/agent-manifest.json" target="_blank" rel="noreferrer">
            /agent-manifest.json
          </a>
        </span>
      </footer>
    </div>
  );
};

export default App;
