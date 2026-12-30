# CivicGrid — Open Agentic Mutual-Aid Mesh

**CivicGrid** is a browser-native, WWAW-compliant multi-agent mutual-aid exchange built for the **Open Agentic Web Challenge** (Tracks: *Machine Learning / AI*, *Web*, *Social Good*).

## Problem

During neighborhood emergencies (power outages, heat/cold waves, supply disruptions), local food pantries, mobile medical units, and shelters operate in disconnected silos. Citizens and volunteer coordinators struggle to match urgent needs against real-time stock, while centralized AI platforms lock coordination behind proprietary servers and API paywalls.

## Solution

CivicGrid turns mutual-aid coordination into an **Open Agentic Website** running 100% in the browser:

- **WWAW-Compliant Public Manifest (`/agent-manifest.json`)**: Declares `front_agent`, the 4-specialist `mutual-aid-dispatch` network, JSON Schema tool definitions, and federated peer manifests (`/agents/food-pantry.json`, `/agents/medical-triage.json`, `/agents/shelter-warmth.json`) with `Access-Control-Allow-Origin: *` CORS headers.
- **Dual-Mode Inference (Zero-Key + BYOK)**: Works out of the box with a **Zero-Key Deterministic Browser Engine** for instant testing, and supports **BYOK** via **Mozilla Otari**, **OpenAI**, **Anthropic**, or local **Ollama** (stored strictly in `localStorage`).
- **WebMCP Integration**: Registers operational tools via `navigator.modelContext.registerTool` with graceful browser-runtime fallback.
- **Built-In WWAW Spec Inspector & Cross-Origin Peer Tester**: Validate any external `agent-manifest.json` URL, inspect CORS headers, and audit tool schemas directly in the app.

## Local Setup

```bash
npm install
npm test
npm run dev
```

Production build:

```bash
npm run build
```

## Deployment (Vercel / Netlify)

Both `vercel.json` and `public/_headers` are pre-configured to serve `/agent-manifest.json`, `/agents/*.json`, and JS assets with:

```
Access-Control-Allow-Origin: *
Content-Type: application/json; charset=utf-8
```

Deploy directly to Vercel (`vercel --prod`) or Netlify (`netlify deploy --prod`).

## Team & License

- **Team**: `Goat`
- **Contact**: `akashgamerz6575@gmail.com`
- **License**: Apache-2.0 (`LICENSE`)
