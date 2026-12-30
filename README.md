# CivicGrid: Mutual-Aid Dispatch Ledger and WWAW Spec Inspector

CivicGrid helps neighborhood mutual-aid dispatchers triage crisis requests and allocate live hub inventory across federated clinics, pantries, and shelters directly in the browser. It runs a deterministic four-stage constraint solver with optional client-side BYOK keys, exposes a WWAW-compliant `public/agent-manifest.json`, and validates external agent manifests over CORS.

**[Live demo](https://civicgrid-wwaw.vercel.app)** · **[Demo video](https://github.com/akashgamerz6575-spec/civicgrid-wwaw/releases/download/v1.0.0/civicgrid_demo.mp4)**

![CivicGrid dispatch ledger after running the P1 Insulin Cold-Chain scenario with live stock reservation and 4-stage agent trace](demo/screenshots/dispatch-ledger.png)

## Architecture

```mermaid
flowchart LR
  user([Dispatcher]) -->|"Aid request + zone override"| ui["Ledger UI<br/>src/ui/IntakePanel.tsx"]
  ui -->|"RUN_DISPATCH / CONFIRM_TICKET"| state["Workflow State<br/>src/state/dispatchReducer.ts"]
  state -->|"Pure solve"| domain["Constraint Solver<br/>src/domain/dispatchEngine.ts"]
  ui -->|"Optional BYOK key"| byok["BYOK Router<br/>src/services/byokClient.ts"]
  byok -->|"HTTPS JSON"| llm[["Otari / OpenAI / Anthropic / Ollama"]]
  ui -->|"Manifest URL"| fetcher["Manifest Fetcher<br/>src/services/manifestFetcher.ts"]
  fetcher -->|"HTTP + CORS"| manifests[["public/agent-manifest.json & peers"]]
  fetcher --> validator["WWAW Validator<br/>src/domain/wwawValidator.ts"]
  domain -->|"Held stock + trace"| state
  state -->|"Updated ledger + tickets"| ui
```

## How it works

1. **Intake and constraint parsing.** Parses free-text or preloaded crisis requests into required category, unit count, target zone, and handling constraints (`cold_chain`, `sterile`, `mobility_access`, `backup_power`). See `src/domain/dispatchEngine.ts`.
2. **Severity triage and coordinator gate.** Scores urgency (`P1`–`P4`) from request signals and holds `P1` critical dispatches in `needs_review` until the dispatcher clicks Confirm Dispatch or Release Stock. See `src/state/dispatchReducer.ts`.
3. **Cross-hub inventory reservation.** Matches stock across `CivicGrid Central` and three federated peer manifests (`public/agents/*.json`), splitting across hubs with distance penalties only when a single hub cannot cover the request. See `src/domain/dispatchEngine.ts`.
4. **WWAW Spec Inspector and WebMCP.** Fetches any external `agent-manifest.json`, checks CORS headers and tool JSON schemas (`src/domain/wwawValidator.ts`), and registers all four tools on `navigator.modelContext` when available (`src/services/webmcpBridge.ts`).

![WWAW Spec Inspector validating /agent-manifest.json with schema and CORS checks](demo/screenshots/wwaw-inspector.png)

## Quick start

Requires Node.js 20+ and npm.

```bash
git clone https://github.com/akashgamerz6575-spec/civicgrid-wwaw.git
cd civicgrid-wwaw
npm install
npm run dev   # http://localhost:5173
```

No environment variables are required; optional BYOK keys (Mozilla Otari, OpenAI, Anthropic, Ollama) are stored in browser `localStorage` only.

Run typecheck, lint, unit tests, production build, and Playwright + Axe checks:

```bash
npm run verify
```

## Known limits

- Hub inventory starts from a labeled sample ledger in `src/domain/initialLedger.ts` and persists in browser `localStorage`; there is no shared multi-user backend database.
- Same-origin manifest checks in `src/services/manifestFetcher.ts` cannot inspect `Access-Control-Allow-Origin` when the browser elides CORS headers on same-origin responses.

## License and team

Apache-2.0, see [LICENSE](LICENSE).
Built by **Team Goat** · [akashgamerz6575@gmail.com](mailto:akashgamerz6575@gmail.com)
