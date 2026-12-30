# CivicGrid Architecture

## 1. Why CivicGrid Stands Out

Most early Open Agentic Web prototypes are single-page chatbots or static e-commerce demos that only work when a developer supplies an API key. **CivicGrid** is engineered to excel across all four Stage 2 judging criteria:

1. **Zero-Friction Judge Experience + Full BYOK**: Ships with a real **Zero-Key Deterministic Browser Engine** (`src/core/deterministicEngine.ts`) that parses constraints, computes P1–P4 triage scores, matches local/federated inventory, and mutates live board state with zero API keys—while also supporting **Mozilla Otari**, **OpenAI**, **Anthropic**, and local **Ollama** strictly client-side (`localStorage`).
2. **True WWAW Spec Compliance + Federated Peer Manifests**: Exposes `/agent-manifest.json` and three federated peer hub manifests (`/agents/food-pantry.json`, `/agents/medical-triage.json`, `/agents/shelter-warmth.json`) with permissive `Access-Control-Allow-Origin: *` headers configured for Vercel (`vercel.json`) and Netlify (`public/_headers`).
3. **Reusable Community Tooling Built-In**: Includes a **WWAW Spec Inspector & Cross-Origin Peer Tester** (`src/components/SpecInspector.tsx` + `src/core/wwawValidator.ts`) that any developer or judge can use to audit *any* external `agent-manifest.json` URL and inspect its CORS headers, `front_agent`, `networks`, and tool schemas.
4. **WebMCP Native + Universal Fallback**: Registers CivicGrid's 4 operational tools via `navigator.modelContext.registerTool` (`src/core/webmcpBridge.ts`) when running in a WebMCP-enabled browser, with seamless fallback to the in-page browser runtime.

---

## 2. Multi-Agent Pipeline (`mutual-aid-dispatch`)

```
Citizen / Coordinator Request
        │
        ▼
┌───────────────────┐
│  civicgrid-front  │  (WWAW front_agent — routes & orchestrates)
└────────┬──────────┘
         ▼
┌───────────────────┐
│   intake_agent    │  (Extracts category, zone, headcount, cold-chain/accessibility)
└────────┬──────────┘
         ▼
┌───────────────────┐
│   triage_agent    │  (Computes P1-P4 priority & severity score 0-100)
└────────┬──────────┘
         ▼
┌───────────────────┐
│  logistics_agent  │  (Matches local stock & federated WWAW peer manifests)
└────────┬──────────┘
         ▼
┌───────────────────┐
│  dispatch_agent   │  (Reserves inventory, assigns courier, emits ticket)
└───────────────────┘
```

---

## 3. Module Map

- `public/agent-manifest.json` — Root WWAW MVP manifest (`front_agent`, `networks`, `peer_manifests`, `webmcp`, `byok`).
- `public/agents/*.json` — Federated peer hub manifests (Food Pantry, Medical Triage, Shelter & Warmth).
- `src/core/deterministicEngine.ts` — Browser-native 5-stage deterministic multi-agent engine.
- `src/core/wwawValidator.ts` — Reusable WWAW MVP specification validator & CORS header checker.
- `src/core/webmcpBridge.ts` — `navigator.modelContext.registerTool` integration with universal fallback.
- `src/core/byokClient.ts` — Client-only inference client (Mozilla Otari, OpenAI, Anthropic, Ollama).
- `src/components/AgentTopology.tsx` — Live multi-agent network execution visualizer.
- `src/components/SpecInspector.tsx` — Interactive WWAW Spec Inspector & Cross-Origin Peer Tester UI.
- `src/components/BYOKPanel.tsx` — BYOK router configuration & WebMCP tool registry viewer.
