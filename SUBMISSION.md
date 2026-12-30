# Devpost Submission Packet — CivicGrid

- **Hackathon**: Open Agentic Web Challenge (`https://cognizant-agenticweb.devpost.com/`)
- **Team Name**: `Goat`
- **Registration Email**: `akashgamerz6575@gmail.com`
- **Tracks**: Machine Learning / AI, Web, Social Good
- **License**: Apache-2.0

---

## Ready-to-Paste Devpost Answers

### Project Title
CivicGrid — Open Agentic Mutual-Aid Mesh & WWAW Spec Inspector

### Elevator Pitch
A browser-native, WWAW-compliant multi-agent mutual-aid exchange that triages community crisis requests, matches live neighborhood inventory across federated peer manifests, and includes a built-in WWAW Spec Inspector.

### What It Does
CivicGrid enables neighborhoods, food pantries, mobile medical units, and shelters to coordinate emergency aid directly in the browser using open web standards:
1. Exposes a public `/agent-manifest.json` and federated peer hub manifests (`/agents/*.json`) over HTTPS + CORS (`Access-Control-Allow-Origin: *`).
2. Runs a 5-agent browser pipeline (`civicgrid-front` → `intake_agent` → `triage_agent` → `logistics_agent` → `dispatch_agent`) that parses requests, scores P1–P4 severity, matches local or peer inventory, and issues live dispatch tickets.
3. Registers its tools via WebMCP (`navigator.modelContext.registerTool`) with automatic browser-runtime fallback.
4. Works immediately with **zero API keys** via its Deterministic Browser Engine, or with user-supplied **BYOK** keys (Mozilla Otari, OpenAI, Anthropic, Ollama) stored strictly in `localStorage`.
5. Provides a reusable **WWAW Spec Inspector & Cross-Origin Peer Tester** tab to validate any external `agent-manifest.json` URL.

### How We Built It
Built with React 18, TypeScript, Vite, and Vitest. Core modules separate the deterministic multi-agent engine, WWAW schema/CORS validator, WebMCP bridge, and client-side BYOK router. Deployment configs (`vercel.json` and `public/_headers`) enforce permissive CORS headers for cross-origin agent discovery.

---

## 2-Minute Demo Script

1. **0:00–0:25 — Problem & First Load**: Open CivicGrid live URL. Point out the top status pills (`WWAW /agent-manifest.json`, `WebMCP`, `Zero-Key Engine`) and the live Mutual-Aid Resource Board.
2. **0:25–0:55 — Multi-Agent Dispatch**: Click the **"Insulin Cold-Chain (Zone B)"** preset. Show the `WWAW Multi-Agent Network Topology` lighting up (`Coordinator` → `Intake Parser` → `Priority Triage` → `Peer & Stock Match` → `Courier Dispatch`), the live JSON tool trace, and the stock decrement + new `P1` Dispatch Ticket.
3. **0:55–1:30 — Reusable WWAW Spec Inspector**: Switch to **WWAW Spec Inspector & Peer Tester**. Click `CivicGrid (/agent-manifest.json)` and `Mercy Medical Triage` to show live HTTP fetch, CORS check, 100/100 compliance score, and discovered tool schemas.
4. **1:30–1:55 — BYOK & WebMCP**: Switch to **BYOK & WebMCP**, show Mozilla Otari / OpenAI / Anthropic / Ollama client-side configuration and the 4 registered WebMCP tools. Close with Apache-2.0 open-source repo & Team Goat.

---

## Manual Submission Checklist
- [ ] Push `projects/open-agentic-web-challenge` to a public GitHub repository.
- [ ] Deploy to Vercel or Netlify and verify `GET /agent-manifest.json` returns HTTP 200 with `Access-Control-Allow-Origin: *`.
- [ ] Capture 3–4 screenshots of the live app (Operations Mesh, Spec Inspector, BYOK & WebMCP).
- [ ] Record and upload a <2-minute demo video to YouTube.
- [ ] Submit on Devpost (`https://cognizant-agenticweb.devpost.com/`) using Team `Goat` / `akashgamerz6575@gmail.com`.
