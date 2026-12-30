import type {
  DispatchTicket,
  LogisticsResult,
  ResourceCategory,
  ResourceItem,
  WorkflowStatus,
} from '../domain/types';

interface ResourceLedgerProps {
  inventory: ResourceItem[];
  categoryFilter: ResourceCategory | 'all';
  workflowStatus: WorkflowStatus;
  activeTicket: DispatchTicket | null;
  lastLogistics: LogisticsResult | null;
  errorMessage: string | null;
  onChangeCategoryFilter: (cat: ResourceCategory | 'all') => void;
  onConfirmActiveTicket: () => void;
  onReleaseTicket: (ticketId: string) => void;
}

const CATEGORIES: Array<ResourceCategory | 'all'> = [
  'all',
  'medical',
  'food',
  'shelter',
  'power',
  'transport',
];

export function ResourceLedger({
  inventory,
  categoryFilter,
  workflowStatus,
  activeTicket,
  lastLogistics,
  errorMessage,
  onChangeCategoryFilter,
  onConfirmActiveTicket,
  onReleaseTicket,
}: ResourceLedgerProps) {
  const filtered =
    categoryFilter === 'all'
      ? inventory
      : inventory.filter((item) => item.category === categoryFilter);

  const matchedIds = new Set(activeTicket?.slices.map((s) => s.resourceId) ?? []);

  return (
    <div className="pane-body">
      <div className="filter-strip" role="group" aria-label="Filter resources by category">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className="filter-btn"
            aria-pressed={categoryFilter === cat}
            onClick={() => onChangeCategoryFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {errorMessage && (
        <div className="banner banner-error" role="alert" data-testid="dispatch-error-banner">
          <strong>Dispatch Blocked</strong>
          <span>{errorMessage}</span>
        </div>
      )}

      {activeTicket && workflowStatus === 'needs_review' && (
        <div className="banner banner-warn" data-testid="review-banner">
          <div className="trace-head">
            <strong>
              Reservation Held: {activeTicket.ticketId} ({activeTicket.priority})
            </strong>
            <span className="mono">{activeTicket.totalUnits} units</span>
          </div>
          <span>
            {lastLogistics?.rationale} Courier: <span className="mono">{activeTicket.courierId}</span>
          </span>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-ok btn-sm"
              onClick={onConfirmActiveTicket}
              data-testid="confirm-dispatch-btn"
            >
              Confirm Dispatch
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onReleaseTicket(activeTicket.ticketId)}
              data-testid="release-stock-btn"
            >
              Release Stock
            </button>
          </div>
        </div>
      )}

      {activeTicket && workflowStatus === 'dispatched' && (
        <div className="banner banner-ok" data-testid="dispatched-banner">
          <div className="trace-head">
            <strong>
              Dispatched: {activeTicket.ticketId} ({activeTicket.priority})
            </strong>
            <span className="mono">{activeTicket.totalUnits} units</span>
          </div>
          <span>
            Assigned to <span className="mono">{activeTicket.courierId}</span> for{' '}
            <span className="mono">{activeTicket.targetZone}</span>.
          </span>
        </div>
      )}

      <div className="ledger-wrap">
        <table className="ledger-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Resource &amp; Hub</th>
              <th>Zone</th>
              <th>Avail / Resv / Tot</th>
              <th>Capabilities</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const isMatched = matchedIds.has(item.id);
              return (
                <tr
                  key={item.id}
                  className={isMatched ? 'ledger-row-matched' : undefined}
                  data-testid={`ledger-row-${item.id}`}
                >
                  <td className="mono">{item.id}</td>
                  <td>
                    <div>
                      <strong>{item.name}</strong>
                    </div>
                    <div className="mono-tag">
                      {item.hubName} {item.isFederatedPeer ? '[PEER]' : '[LOCAL]'}
                    </div>
                  </td>
                  <td className="mono">{item.zone}</td>
                  <td className="stock-cell" data-testid={`stock-${item.id}`}>
                    {item.availableUnits} / {item.reservedUnits} / {item.totalUnits}
                  </td>
                  <td>
                    <div className="cap-list">
                      {item.capabilities.length > 0 ? (
                        item.capabilities.map((cap) => (
                          <span key={cap} className="cap-chip">
                            {cap}
                          </span>
                        ))
                      ) : (
                        <span className="mono-tag">standard</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
