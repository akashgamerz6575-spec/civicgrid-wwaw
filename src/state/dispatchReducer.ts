import { confirmReservedTicket, releaseReservedTicket } from '../domain/dispatchEngine';
import { INITIAL_INVENTORY } from '../domain/initialLedger';
import type {
  AgentTraceStep,
  DispatchPlanResult,
  DispatchTicket,
  IntakeResult,
  LogisticsResult,
  ResourceCategory,
  ResourceItem,
  TriageResult,
  WorkflowStatus,
} from '../domain/types';

export type InspectorTab = 'trace' | 'wwaw' | 'tickets';

export interface CivicGridState {
  workflowStatus: WorkflowStatus;
  inventory: ResourceItem[];
  tickets: DispatchTicket[];
  activeTicket: DispatchTicket | null;
  trace: AgentTraceStep[];
  lastIntake: IntakeResult | null;
  lastTriage: TriageResult | null;
  lastLogistics: LogisticsResult | null;
  errorMessage: string | null;
  categoryFilter: ResourceCategory | 'all';
  inspectorTab: InspectorTab;
}

export const INITIAL_STATE: CivicGridState = {
  workflowStatus: 'idle',
  inventory: INITIAL_INVENTORY,
  tickets: [],
  activeTicket: null,
  trace: [],
  lastIntake: null,
  lastTriage: null,
  lastLogistics: null,
  errorMessage: null,
  categoryFilter: 'all',
  inspectorTab: 'trace',
};

export type CivicGridAction =
  | { type: 'START_DISPATCH' }
  | { type: 'RESOLVE_DISPATCH'; result: DispatchPlanResult }
  | { type: 'FAIL_DISPATCH'; errorMessage: string }
  | { type: 'CONFIRM_ACTIVE_TICKET' }
  | { type: 'RELEASE_TICKET'; ticketId: string }
  | { type: 'SET_CATEGORY_FILTER'; category: ResourceCategory | 'all' }
  | { type: 'SET_INSPECTOR_TAB'; tab: InspectorTab }
  | { type: 'RESET_LEDGER' };

export function dispatchReducer(
  state: CivicGridState,
  action: CivicGridAction,
): CivicGridState {
  switch (action.type) {
    case 'START_DISPATCH':
      return {
        ...state,
        workflowStatus: 'running',
        errorMessage: null,
      };

    case 'RESOLVE_DISPATCH': {
      const { result } = action;
      const nextTickets = result.ticket
        ? [result.ticket, ...state.tickets].slice(0, 25)
        : state.tickets;
      return {
        ...state,
        workflowStatus: result.status,
        inventory: result.updatedInventory,
        tickets: nextTickets,
        activeTicket: result.ticket,
        trace: result.trace,
        lastIntake: result.intake,
        lastTriage: result.triage,
        lastLogistics: result.logistics,
        errorMessage: result.errorMessage ?? null,
      };
    }

    case 'FAIL_DISPATCH':
      return {
        ...state,
        workflowStatus: 'failed',
        errorMessage: action.errorMessage,
      };

    case 'CONFIRM_ACTIVE_TICKET': {
      if (!state.activeTicket || state.activeTicket.status !== 'reserved') {
        return state;
      }
      const { inventory, ticket } = confirmReservedTicket(state.inventory, state.activeTicket);
      return {
        ...state,
        workflowStatus: 'dispatched',
        inventory,
        activeTicket: ticket,
        tickets: state.tickets.map((t) => (t.ticketId === ticket.ticketId ? ticket : t)),
      };
    }

    case 'RELEASE_TICKET': {
      const target = state.tickets.find((t) => t.ticketId === action.ticketId);
      if (!target || target.status !== 'reserved') {
        return state;
      }
      const { inventory, ticket } = releaseReservedTicket(state.inventory, target);
      const isActive = state.activeTicket?.ticketId === ticket.ticketId;
      return {
        ...state,
        workflowStatus: isActive ? 'idle' : state.workflowStatus,
        inventory,
        activeTicket: isActive ? ticket : state.activeTicket,
        tickets: state.tickets.map((t) => (t.ticketId === ticket.ticketId ? ticket : t)),
      };
    }

    case 'SET_CATEGORY_FILTER':
      return {
        ...state,
        categoryFilter: action.category,
      };

    case 'SET_INSPECTOR_TAB':
      return {
        ...state,
        inspectorTab: action.tab,
      };

    case 'RESET_LEDGER':
      return {
        ...INITIAL_STATE,
        categoryFilter: state.categoryFilter,
        inspectorTab: state.inspectorTab,
      };

    default:
      return state;
  }
}

const STORAGE_KEY = 'civicgrid_ledger_v1';

export function loadPersistedState(): CivicGridState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<CivicGridState>;
    if (!Array.isArray(parsed.inventory) || !Array.isArray(parsed.tickets)) {
      return INITIAL_STATE;
    }
    return {
      ...INITIAL_STATE,
      ...parsed,
      workflowStatus:
        parsed.workflowStatus === 'running' ? 'idle' : (parsed.workflowStatus ?? 'idle'),
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function persistState(state: CivicGridState): void {
  try {
    const payload = {
      workflowStatus: state.workflowStatus,
      inventory: state.inventory,
      tickets: state.tickets,
      activeTicket: state.activeTicket,
      trace: state.trace,
      lastIntake: state.lastIntake,
      lastTriage: state.lastTriage,
      lastLogistics: state.lastLogistics,
      errorMessage: state.errorMessage,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota failures
  }
}
