import { useCallback, useEffect, useReducer, useState } from 'react';
import { runDispatchPipeline } from './domain/dispatchEngine';
import { PRELOADED_SCENARIOS } from './domain/initialLedger';
import type {
  AidRequestInput,
  PreloadedScenario,
  WWAWValidationReport,
  ZoneId,
} from './domain/types';
import {
  enhanceRequestWithByok,
  loadByokConfig,
  saveByokConfig,
  type ByokConfig,
} from './services/byokClient';
import { fetchAndValidateManifest } from './services/manifestFetcher';
import { registerCivicGridWebMCP, type WebMCPRegistrationStatus } from './services/webmcpBridge';
import {
  dispatchReducer,
  loadPersistedState,
  persistState,
} from './state/dispatchReducer';
import { ByokDrawer } from './ui/ByokDrawer';
import { InspectorPanel } from './ui/InspectorPanel';
import { IntakePanel } from './ui/IntakePanel';
import { ResourceLedger } from './ui/ResourceLedger';

type MobilePane = 'intake' | 'ledger' | 'inspector';

export function App() {
  const [state, dispatch] = useReducer(dispatchReducer, undefined, loadPersistedState);

  const [requestText, setRequestText] = useState(
    PRELOADED_SCENARIOS[0]?.requestText ?? '',
  );
  const [zoneOverride, setZoneOverride] = useState<ZoneId | ''>(
    PRELOADED_SCENARIOS[0]?.zoneOverride ?? '',
  );
  const [unitsOverride, setUnitsOverride] = useState('');
  const [mobilePane, setMobilePane] = useState<MobilePane>('intake');

  const [byokOpen, setByokOpen] = useState(false);
  const [byokConfig, setByokConfig] = useState<ByokConfig>(loadByokConfig);
  const [providerNotice, setProviderNotice] = useState<string | null>(null);

  const [wwawReport, setWwawReport] = useState<WWAWValidationReport | null>(null);
  const [wwawError, setWwawError] = useState<string | null>(null);
  const [wwawLoading, setWwawLoading] = useState(false);

  const [webmcpStatus] = useState<WebMCPRegistrationStatus>(() => {
    const hasNative =
      typeof navigator !== 'undefined' &&
      typeof (navigator as unknown as { modelContext?: { registerTool?: unknown } }).modelContext
        ?.registerTool === 'function';
    return {
      nativeApiAvailable: hasNative,
      registeredToolNames: [
        'submit_aid_request',
        'search_mutual_aid_resources',
        'reserve_resource_allocation',
        'query_peer_hub',
      ],
      mode: hasNative ? 'navigator.modelContext' : 'browser-runtime-fallback',
    };
  });

  useEffect(() => {
    persistState(state);
  }, [state]);

  const handleValidateManifest = useCallback(async (url: string) => {
    setWwawLoading(true);
    setWwawError(null);
    try {
      const res = await fetchAndValidateManifest(url);
      setWwawReport(res.report);
    } catch (err) {
      setWwawReport(null);
      setWwawError(err instanceof Error ? err.message : 'Failed to fetch manifest.');
    } finally {
      setWwawLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAndValidateManifest('/agent-manifest.json')
      .then((res) => {
        if (active) {
          setWwawReport(res.report);
          setWwawError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setWwawError(err instanceof Error ? err.message : 'Failed to fetch manifest.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const executeDispatch = useCallback(
    async (input: AidRequestInput) => {
      dispatch({ type: 'START_DISPATCH' });
      setProviderNotice(null);
      try {
        const enhanced = await enhanceRequestWithByok(input, byokConfig);
        if (enhanced.warning) {
          setProviderNotice(enhanced.warning);
        }
        const plan = runDispatchPipeline(
          enhanced.input,
          state.inventory,
          new Date().toISOString(),
        );
        dispatch({ type: 'RESOLVE_DISPATCH', result: plan });
        setMobilePane('ledger');
      } catch (err) {
        dispatch({
          type: 'FAIL_DISPATCH',
          errorMessage: err instanceof Error ? err.message : 'Dispatch pipeline failed.',
        });
      }
    },
    [byokConfig, state.inventory],
  );

  useEffect(() => {
    registerCivicGridWebMCP(async (toolName, args) => {
      if (toolName === 'submit_aid_request') {
        const reqText = typeof args['requestText'] === 'string' ? args['requestText'] : '';
        const z = args['zone'] as ZoneId | undefined;
        await executeDispatch({ requestText: reqText, zoneOverride: z });
        return { ok: true };
      }
      if (toolName === 'search_mutual_aid_resources') {
        return { inventory: state.inventory };
      }
      if (toolName === 'query_peer_hub' && typeof args['manifestUrl'] === 'string') {
        const res = await fetchAndValidateManifest(args['manifestUrl']);
        return res.report;
      }
      return { ok: true };
    });
  }, [executeDispatch, state.inventory]);

  const handleRunFromForm = () => {
    const parsedUnits = unitsOverride.trim()
      ? Number.parseInt(unitsOverride.trim(), 10)
      : undefined;
    void executeDispatch({
      requestText,
      zoneOverride: zoneOverride || undefined,
      unitsOverride:
        typeof parsedUnits === 'number' && Number.isFinite(parsedUnits)
          ? parsedUnits
          : undefined,
    });
  };

  const handleSelectScenario = (sc: PreloadedScenario) => {
    setRequestText(sc.requestText);
    setZoneOverride(sc.zoneOverride ?? '');
    setUnitsOverride('');
    void executeDispatch({
      requestText: sc.requestText,
      zoneOverride: sc.zoneOverride,
    });
  };

  const handleByokChange = (next: ByokConfig) => {
    setByokConfig(next);
    saveByokConfig(next);
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-block">
          <h1 className="brand-title">CivicGrid</h1>
          <span className="brand-spec">WWAW-MVP-1.0 // MUTUAL-AID DISPATCH LEDGER</span>
        </div>

        <div className="top-controls">
          <span
            className="status-pill"
            data-status={state.workflowStatus}
            aria-live="polite"
            data-testid="workflow-status"
          >
            {state.workflowStatus.replace('_', ' ')}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            aria-expanded={byokOpen}
            onClick={() => setByokOpen((v) => !v)}
          >
            BYOK: {byokConfig.provider.toUpperCase()}
          </button>
        </div>
      </header>

      {byokOpen && (
        <ByokDrawer
          config={byokConfig}
          onChange={handleByokChange}
          onClose={() => setByokOpen(false)}
        />
      )}

      {providerNotice && (
        <div className="byok-drawer mono-tag" role="status">
          {providerNotice}
        </div>
      )}

      <nav className="mobile-nav" aria-label="Workspace sections">
        <button
          type="button"
          className="mobile-nav-btn"
          aria-pressed={mobilePane === 'intake'}
          onClick={() => setMobilePane('intake')}
        >
          01 INTAKE
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          aria-pressed={mobilePane === 'ledger'}
          onClick={() => setMobilePane('ledger')}
        >
          02 LEDGER
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          aria-pressed={mobilePane === 'inspector'}
          onClick={() => setMobilePane('inspector')}
        >
          03 TRACE / WWAW
        </button>
      </nav>

      <main className="workspace-grid" data-testid="workspace">
        <section
          className="pane"
          data-mobile-hidden={mobilePane !== 'intake'}
          aria-label="Dispatch Intake"
        >
          <div className="pane-header">
            <h2 className="pane-title">01 / Dispatch Intake</h2>
            <span className="mono-tag">4-AGENT PIPELINE</span>
          </div>
          <IntakePanel
            requestText={requestText}
            zoneOverride={zoneOverride}
            unitsOverride={unitsOverride}
            isRunning={state.workflowStatus === 'running'}
            scenarios={PRELOADED_SCENARIOS}
            onChangeRequestText={setRequestText}
            onChangeZoneOverride={setZoneOverride}
            onChangeUnitsOverride={setUnitsOverride}
            onRunDispatch={handleRunFromForm}
            onSelectScenario={handleSelectScenario}
            onResetLedger={() => dispatch({ type: 'RESET_LEDGER' })}
          />
        </section>

        <section
          className="pane"
          data-mobile-hidden={mobilePane !== 'ledger'}
          aria-label="Zone Resource Ledger"
        >
          <div className="pane-header">
            <h2 className="pane-title">02 / Zone Resource Ledger</h2>
            <span className="mono-tag">{state.inventory.length} HUB STOCK LINES</span>
          </div>
          <ResourceLedger
            inventory={state.inventory}
            categoryFilter={state.categoryFilter}
            workflowStatus={state.workflowStatus}
            activeTicket={state.activeTicket}
            lastLogistics={state.lastLogistics}
            errorMessage={state.errorMessage}
            onChangeCategoryFilter={(cat) =>
              dispatch({ type: 'SET_CATEGORY_FILTER', category: cat })
            }
            onConfirmActiveTicket={() => dispatch({ type: 'CONFIRM_ACTIVE_TICKET' })}
            onReleaseTicket={(ticketId) => dispatch({ type: 'RELEASE_TICKET', ticketId })}
          />
        </section>

        <section
          className="pane"
          data-mobile-hidden={mobilePane !== 'inspector'}
          aria-label="Agent Trace and WWAW Inspector"
        >
          <div className="pane-header">
            <h2 className="pane-title">03 / Agent Trace &amp; WWAW</h2>
            <span className="mono-tag">CORS + WEBMCP</span>
          </div>
          <InspectorPanel
            activeTab={state.inspectorTab}
            trace={state.trace}
            tickets={state.tickets}
            webmcpStatus={webmcpStatus}
            wwawReport={wwawReport}
            wwawError={wwawError}
            wwawLoading={wwawLoading}
            onSelectTab={(tab) => dispatch({ type: 'SET_INSPECTOR_TAB', tab })}
            onValidateUrl={(url) => void handleValidateManifest(url)}
            onReleaseTicket={(ticketId) => dispatch({ type: 'RELEASE_TICKET', ticketId })}
          />
        </section>
      </main>
    </div>
  );
}

export default App;
