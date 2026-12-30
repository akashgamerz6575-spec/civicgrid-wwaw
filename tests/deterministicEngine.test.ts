import { describe, it, expect } from 'vitest';
import { INITIAL_RESOURCES } from '../src/core/initialData';
import {
  parseIntakeRequest,
  runDeterministicPipeline,
  triageIntake,
} from '../src/core/deterministicEngine';

describe('Deterministic Multi-Agent Engine', () => {
  it('parses and triages a P1 cold-chain insulin request in Zone B', () => {
    const prompt =
      'Urgent: 2 elderly residents in Zone B need cold-chain insulin kits immediately due to power outage.';
    const intake = parseIntakeRequest(prompt);
    expect(intake.category).toBe('medical');
    expect(intake.zone).toBe('Zone B');
    expect(intake.peopleImpacted).toBe(2);
    expect(intake.needsColdChain).toBe(true);

    const triage = triageIntake(intake);
    expect(triage.priority).toBe('P1');
    expect(triage.severityScore).toBeGreaterThanOrEqual(80);
  });

  it('runs the full 5-step agent pipeline and decrements live inventory', () => {
    const prompt =
      '6 people displaced by heating failure in Zone D need accessible warming cots and thermal blankets tonight.';
    const result = runDeterministicPipeline(prompt, INITIAL_RESOURCES, 'deterministic');

    expect(result.trace).toHaveLength(5);
    expect(result.trace.map((t) => t.agentId)).toEqual([
      'civicgrid-front',
      'intake_agent',
      'triage_agent',
      'logistics_agent',
      'dispatch_agent',
    ]);

    expect(result.ticket).not.toBeNull();
    expect(result.ticket?.category).toBe('shelter');
    expect(result.ticket?.zone).toBe('Zone D');
    expect(result.ticket?.quantityAllocated).toBe(6);

    const originalCots = INITIAL_RESOURCES.find((r) => r.id === 'res-shelter-cots')!;
    const updatedCots = result.updatedResources.find((r) => r.id === 'res-shelter-cots')!;
    expect(updatedCots.available).toBe(originalCots.available - 6);
  });

  it('matches wheelchair-accessible transport in Zone A', () => {
    const prompt =
      'Need wheelchair-accessible transport for 1 patient in Zone A to reach dialysis clinic.';
    const result = runDeterministicPipeline(prompt, INITIAL_RESOURCES, 'deterministic');

    expect(result.intake.category).toBe('transport');
    expect(result.ticket?.resourceId).toBe('res-transport-van');
    expect(result.ticket?.zone).toBe('Zone A');
  });

  it('handles zero-stock conditions gracefully without crashing', () => {
    const emptyResources = INITIAL_RESOURCES.map((r) => ({ ...r, available: 0 }));
    const result = runDeterministicPipeline(
      'Need food in Zone C for 3 people',
      emptyResources,
      'deterministic'
    );

    expect(result.ticket).toBeNull();
    expect(result.match).toBeNull();
    expect(result.trace.some((t) => t.status === 'error')).toBe(true);
  });
});
