import { describe, expect, it } from 'vitest';
import {
  confirmReservedTicket,
  releaseReservedTicket,
  runDispatchPipeline,
} from './dispatchEngine';
import { INITIAL_INVENTORY } from './initialLedger';

describe('dispatchEngine', () => {
  it('routes two different valid inputs to distinct categories, zones, hubs, and stock mutations', () => {
    const medicalRun = runDispatchPipeline(
      {
        requestText:
          'Urgent: 6 insulin cold-packs needed in Zone B for diabetic residents; requires cold_chain.',
      },
      INITIAL_INVENTORY,
    );

    const powerRun = runDispatchPipeline(
      {
        requestText: '2 portable battery power stations needed in Zone A for medical nebulizer.',
      },
      INITIAL_INVENTORY,
    );

    expect(medicalRun.intake.category).toBe('medical');
    expect(medicalRun.triage.priority).toBe('P1');
    expect(medicalRun.status).toBe('needs_review');
    expect(medicalRun.ticket?.slices[0]?.resourceId).toBe('RES-MED-01');
    expect(medicalRun.ticket?.slices[0]?.unitsAllocated).toBe(6);

    expect(powerRun.intake.category).toBe('power');
    expect(powerRun.triage.priority).toBe('P3');
    expect(powerRun.status).toBe('dispatched');
    expect(powerRun.ticket?.slices[0]?.resourceId).toBe('RES-PWR-01');
    expect(powerRun.ticket?.slices[0]?.unitsAllocated).toBe(2);

    const medItem = medicalRun.updatedInventory.find((i) => i.id === 'RES-MED-01');
    expect(medItem?.availableUnits).toBe(6);
    expect(medItem?.reservedUnits).toBe(6);

    const pwrItem = powerRun.updatedInventory.find((i) => i.id === 'RES-PWR-01');
    expect(pwrItem?.availableUnits).toBe(3);
    expect(pwrItem?.reservedUnits).toBe(0);
  });

  it('performs split-hub allocation across Zone D and Zone C for 14 thermal cots', () => {
    const result = runDispatchPipeline(
      {
        requestText:
          '14 thermal cots needed urgently in Zone D warming center for elderly residents with mobility_access.',
      },
      INITIAL_INVENTORY,
    );

    expect(result.status).toBe('needs_review');
    expect(result.logistics.splitHubUsed).toBe(true);
    expect(result.logistics.totalAllocated).toBe(14);
    expect(result.logistics.shortfall).toBe(0);
    expect(result.logistics.matchedSlices).toHaveLength(2);
    expect(result.logistics.matchedSlices[0]?.zone).toBe('Zone D');
    expect(result.logistics.matchedSlices[0]?.unitsAllocated).toBe(6);
    expect(result.logistics.matchedSlices[1]?.zone).toBe('Zone C');
    expect(result.logistics.matchedSlices[1]?.unitsAllocated).toBe(8);
  });

  it('confirms or releases a reserved ticket cleanly', () => {
    const plan = runDispatchPipeline(
      {
        requestText: 'Urgent 4 insulin cold-packs needed in Zone B with cold_chain.',
      },
      INITIAL_INVENTORY,
    );

    expect(plan.status).toBe('needs_review');
    expect(plan.ticket).not.toBeNull();
    if (!plan.ticket) return;

    const released = releaseReservedTicket(plan.updatedInventory, plan.ticket);
    expect(released.ticket.status).toBe('released');
    const restoredMed = released.inventory.find((i) => i.id === 'RES-MED-01');
    expect(restoredMed?.availableUnits).toBe(12);
    expect(restoredMed?.reservedUnits).toBe(0);

    const confirmed = confirmReservedTicket(plan.updatedInventory, plan.ticket);
    expect(confirmed.ticket.status).toBe('dispatched');
    const committedMed = confirmed.inventory.find((i) => i.id === 'RES-MED-01');
    expect(committedMed?.availableUnits).toBe(8);
    expect(committedMed?.reservedUnits).toBe(0);
  });

  it('fails gracefully on empty or underspecified input', () => {
    const result = runDispatchPipeline({ requestText: 'hi' }, INITIAL_INVENTORY);
    expect(result.status).toBe('failed');
    expect(result.ticket).toBeNull();
    expect(result.errorMessage).toBeDefined();
  });

  it('fails when requested category has zero remaining stock', () => {
    const emptyMedical = INITIAL_INVENTORY.map((item) =>
      item.category === 'medical' ? { ...item, availableUnits: 0 } : item,
    );
    const result = runDispatchPipeline(
      { requestText: 'Need 3 insulin kits in Zone B' },
      emptyMedical,
    );
    expect(result.status).toBe('failed');
    expect(result.logistics.totalAllocated).toBe(0);
  });
});
