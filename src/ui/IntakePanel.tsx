import type { PreloadedScenario, ZoneId } from '../domain/types';

interface IntakePanelProps {
  requestText: string;
  zoneOverride: ZoneId | '';
  unitsOverride: string;
  isRunning: boolean;
  scenarios: PreloadedScenario[];
  onChangeRequestText: (value: string) => void;
  onChangeZoneOverride: (value: ZoneId | '') => void;
  onChangeUnitsOverride: (value: string) => void;
  onRunDispatch: () => void;
  onSelectScenario: (scenario: PreloadedScenario) => void;
  onResetLedger: () => void;
}

export function IntakePanel({
  requestText,
  zoneOverride,
  unitsOverride,
  isRunning,
  scenarios,
  onChangeRequestText,
  onChangeZoneOverride,
  onChangeUnitsOverride,
  onRunDispatch,
  onSelectScenario,
  onResetLedger,
}: IntakePanelProps) {
  return (
    <div className="pane-body">
      <div className="field">
        <label className="field-label" htmlFor="aid-request-input">
          Incoming Aid Request
        </label>
        <textarea
          id="aid-request-input"
          className="textarea"
          value={requestText}
          onChange={(e) => onChangeRequestText(e.target.value)}
          placeholder="Describe aid needed, units, zone (A-D), and constraints (e.g., cold_chain, infant_safe, mobility_access)..."
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="zone-override-select">
            Zone Override
          </label>
          <select
            id="zone-override-select"
            className="select"
            value={zoneOverride}
            onChange={(e) => onChangeZoneOverride(e.target.value as ZoneId | '')}
          >
            <option value="">Auto-detect</option>
            <option value="Zone A">Zone A</option>
            <option value="Zone B">Zone B</option>
            <option value="Zone C">Zone C</option>
            <option value="Zone D">Zone D</option>
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="units-override-input">
            Units Override
          </label>
          <input
            id="units-override-input"
            className="input mono"
            type="number"
            min={1}
            max={200}
            placeholder="Auto"
            value={unitsOverride}
            onChange={(e) => onChangeUnitsOverride(e.target.value)}
          />
        </div>
      </div>

      <div className="btn-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={isRunning}
          onClick={onRunDispatch}
          data-testid="run-dispatch-btn"
        >
          {isRunning ? 'Running Pipeline...' : 'Run Dispatch'}
        </button>
        <button type="button" className="btn" onClick={onResetLedger}>
          Reset Ledger
        </button>
      </div>

      <div className="field">
        <span className="field-label">Preloaded Crisis Scenarios (Sample Data)</span>
        <div className="scenario-list">
          {scenarios.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className="scenario-btn"
              onClick={() => onSelectScenario(sc)}
            >
              <span className="scenario-top">
                <span className="scenario-title">{sc.label}</span>
                <span className="mono-tag">{sc.tag}</span>
              </span>
              <span className="mono-tag">{sc.requestText.slice(0, 74)}...</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
