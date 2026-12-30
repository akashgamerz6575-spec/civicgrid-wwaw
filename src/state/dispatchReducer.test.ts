import { describe, expect, it } from 'vitest';
import { runDispatchPipeline } from '../domain/dispatchEngine';
import { INITIAL_INVENTORY } from '../domain/initialLedger';
import { dispatchReducer, INITIAL_STATE } from './dispatchReducer';

describe('dispatchReducer', () => {
  it('transitions idle -> running -> needs_review -> dispatched on confirm', () => {
    const s1 = dispatchReducer(INITIAL_STATE, { type: 'START_DISPATCH' });
    expect(s1.workflowStatus).toBe('running');

    const plan = runDispatchPipeline(
      { requestText: 'Urgent 5 insulin cold-packs needed in Zone B with cold_chain.' },
      s1.inventory,
    );
    const s2 = dispatchReducer(s1, { type: 'RESOLVE_DISPATCH', result: plan });
    expect(s2.workflowStatus).toBe('needs_review');
    expect(s2.activeTicket?.status).toBe('reserved');

    const s3 = dispatchReducer(s2, { type: 'CONFIRM_ACTIVE_TICKET' });
    expect(s3.workflowStatus).toBe('dispatched');
    expect(s3.activeTicket?.status).toBe('dispatched');
  });

  it('releases a reserved ticket and restores inventory to initial counts', () => {
    const plan = runDispatchPipeline(
      { requestText: 'Urgent 4 insulin cold-packs needed in Zone B with cold_chain.' },
      INITIAL_INVENTORY,
    );
    const s1 = dispatchReducer(INITIAL_STATE, { type: 'RESOLVE_DISPATCH', result: plan });
    const ticketId = s1.activeTicket?.ticketId;
    expect(ticketId).toBeDefined();
    if (!ticketId) return;

    const s2 = dispatchReducer(s1, { type: 'RELEASE_TICKET', ticketId });
    expect(s2.workflowStatus).toBe('idle');
    expect(s2.inventory.find((i) => i.id === 'RES-MED-01')?.availableUnits).toBe(12);
  });

  it('resets ledger cleanly', () => {
    const plan = runDispatchPipeline(
      { requestText: '2 portable battery power stations needed in Zone A.' },
      INITIAL_INVENTORY,
    );
    const s1 = dispatchReducer(INITIAL_STATE, { type: 'RESOLVE_DISPATCH', result: plan });
    const s2 = dispatchReducer(s1, { type: 'RESET_LEDGER' });
    expect(s2.workflowStatus).toBe('idle');
    expect(s2.tickets).toHaveLength(0);
    expect(s2.inventory).toEqual(INITIAL_INVENTORY);
  });
});
