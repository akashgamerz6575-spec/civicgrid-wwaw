# Product Brief: CivicGrid

## 1. User & Moment
**Maya Lin**, a volunteer Neighborhood Mutual-Aid Dispatch Coordinator at the **Zone B Community Hub** during a 36-hour winter power outage. She is receiving incoming SMS and radio requests (insulin cold-packs, infant formula, portable battery stations, cots) and must allocate limited local stock—or pull from three federated neighborhood hubs—without double-booking supplies or losing track of cold-chain and accessibility constraints.

## 2. Core Loop
1. **Input**: Maya types an unstructured aid request (or selects a preloaded crisis scenario, optionally overriding the target zone or headcount) and clicks **Run Dispatch**.
2. **System Computation**: CivicGrid runs a 4-stage browser-native multi-agent pipeline (`intake_agent` -> `triage_agent` -> `logistics_agent` -> `dispatch_agent`) backed by a deterministic constraint solver (and optional BYOK LLM enhancement):
   - Extracts category, headcount, zone, and special constraints (`cold_chain`, `infant_safe`, `mobility_access`, `medical`).
   - Scores severity (`0–100`) and priority tier (`P1`–`P4`).
   - Matches local zone stock and federated peer hub stock, computing proximity penalties and split-hub allocations if a single hub cannot fulfill the full quantity.
   - Transitions the workflow to `dispatched` (when auto-reservable) or `needs_review` (when stock is split/partial, P1 critical, or LLM output requires confirmation).
3. **User Action Next**: Maya inspects the reserved units in the **Live Resource & Allocation Ledger**, confirms or cancels/releases the reservation, or switches to the **WWAW Inspector** tab to verify a peer hub's `agent-manifest.json` and CORS headers before federating.

## 3. The Hard Thing
1. **Constraint-Based Crisis Dispatch & Atomic Inventory Reservation Engine**: Pure TypeScript solver that parses unstructured crisis requests, enforces capability constraints (e.g., cold-chain storage for insulin), ranks candidate resources across zones and peer hubs by proximity and stock sufficiency, supports split-hub fulfillment, and executes atomic reservations with conflict detection and full rollback on release/cancel.
2. **WWAW MVP-1.0 Manifest & CORS Validator + WebMCP Bridge**: Real browser-side validator that fetches any `agent-manifest.json` URL, verifies required WWAW fields (`spec_version`, `front_agent`, `networks`, `tools`, JSON Schema inputs), checks `Access-Control-Allow-Origin` headers, and registers CivicGrid's own tools via `navigator.modelContext.registerTool` (with a runtime registry fallback).

*Gate Check*: If every LLM call is deleted, the entire constraint-based intake parser, severity triage scorer, multi-hub inventory reservation/rollback engine, WWAW manifest/CORS validator, and WebMCP tool registry remain 100% functional and valuable.

## 4. The Obvious Version vs. CivicGrid
**The obvious AI version**: A dark-mode chat window with a prompt box, fake `setTimeout` "Agent is thinking..." messages, hardcoded JSON responses, and decorative KPI cards.

**3 concrete mechanics differences**:
1. **Atomic Inventory Reservation Ledger**: Every dispatch mutates real unit counts (`available`, `reserved`, `dispatched`) across zones and peer hubs with conflict checks and instant release/rollback—not static chat text.
2. **Typed Workflow State Machine (`idle | running | needs_review | dispatched | failed`)**: Partial stock, P1 medical/cold-chain dispatches, or untrusted BYOK LLM outputs pause at `needs_review` so a human coordinator explicitly approves or cancels before final commitment.
3. **Live WWAW Spec & CORS Validator**: Real `fetch()` inspection of local and external `agent-manifest.json` endpoints checking schema compliance, tool definitions, and CORS headers, paired with live `navigator.modelContext.registerTool` exposure.

## 5. Signature Interaction
**Live Zone Dispatch Ledger with Instant Stock Reservation & Agent Trace**: Submitting or selecting a request immediately highlights matched resource rows in the central ledger, shows exact reserved vs. available units, displays any split-hub shortfall resolution, and lets the coordinator commit or release stock with one click while stepping through each agent's structured handoff payload.

## 6. Out of Scope
- Server-side database persistence or multi-user real-time sync (all state lives in browser memory + `localStorage`).
- User accounts, login walls, or server-side LLM API proxies (BYOK keys remain strictly client-side).
- Live SMS/Twilio webhooks, real-time GPS courier map tracking, or payment processing.
