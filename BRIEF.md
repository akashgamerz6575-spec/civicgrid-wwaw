# Hackathon Build Brief: Open Agentic Web Challenge

- **Hackathon**: Open Agentic Web Challenge
- **Platform**: Devpost ([cognizant-agenticweb.devpost.com](https://cognizant-agenticweb.devpost.com/))
- **Organizers & Partners**: Cognizant (Cognizant AI Lab), MIT Media Lab (Project NANDA), Mozilla (Otari), AWS
- **Submission Deadline**: January 11, 2027 at 8:00 AM PST (16:00 UTC / 9:30 PM IST)
- **Registration Metadata**:
  - **Team Name**: `Goat`
  - **Registration Email**: `akashgamerz6575@gmail.com`
  - **Mode**: Solo (`min_team_size: 1`, global eligibility)

---

## 1. Core Problem Statement & Tracks

The **Open Agentic Web Challenge** tasks developers with building open-source building blocks, tools, and working **agentic websites** for a decentralized, interoperable **Open Agentic Web**—where AI agents run directly in the browser using standard web technologies (HTML, JavaScript, HTTPS, CORS, JSON Schema, MCP/WebMCP) rather than being locked inside proprietary server-side silos.

### Tracks
- **Machine Learning / AI**
- **Web**
- **Social Good**

### Prize Pool ($13,000+ Total Value)
- **1st Place**: $5,000 USD + $1,500 Mozilla Otari credits + Swag + Social Promotion
- **2nd Place**: $3,000 USD + $750 Mozilla Otari credits + Swag + Social Promotion
- **3rd Place**: $2,000 USD + $500 Mozilla Otari credits + Swag + Social Promotion
- **Employee Prize**: $250 Mozilla Otari credit + Swag + Social Promotion (Cognizant/partner staff)

---

## 2. Judging Criteria & Weights

Judging proceeds in two stages:

### Stage 1: Technical Compliance (Pass / Fail)
Submissions must be **fully working, publicly accessible, open-source agentic websites** that conform to the **Worldwide Agentic Web (WWAW) Minimum Viable Specification**:
1. A public machine-readable `.json` manifest (`agent-manifest.json`) describing the site's agent networks, `front_agent`, capabilities, and schemas.
2. A client-side **browser runtime** executing the agent network directly in the browser.
3. An **interactive UI** for human users and/or peer agents, including **user-controlled LLM/API key configuration** (BYOK / router support so hosts don't pay inference costs).

### Stage 2: Scored Evaluation (4 Equally Weighted Criteria — 25% Each)
1. **Technological Implementation (25%)**: Engineering quality and effective, standards-compliant use of the Open Agentic Web MVP specification (manifest, browser runtime, MCP/WebMCP, cross-origin composition).
2. **Design (25%)**: Complete, coherent, polished product experience rather than a barebones technical proof-of-concept.
3. **Potential Impact (25%)**: Credible, specific case solving a real problem for a real audience—bonus for **reusable tools or services shared with the community**.
4. **Quality of the Idea (25%)**: Creative, non-obvious use of an open agentic website demonstrating deep understanding of the decentralized agentic web.

---

## 3. Previous Winners & Winning Patterns

This is the inaugural 2026–2027 edition (judging Jan 11–18, 2027; winners announced ~Jan 19, 2027 around WEF Davos), so no prior winners of this exact event exist yet. However, analysis of the official reference repo (`cognizant-ai-labs/agentic-web`, including `marrow_point_pizza`) and the rubric reveals clear winning patterns:

- **Zero-Friction Judge Experience + BYOK**: Judges test dozens of submissions. Winning entries support BYOK (Mozilla Otari, OpenAI-compatible, Anthropic, Ollama) *and* include a working **zero-key deterministic/local simulation mode** so every multi-agent handoff, tool call, and cross-origin fetch works immediately on first load.
- **True Cross-Origin Interoperability**: Moving beyond a single-site chatbot by demonstrating live cross-origin `agent-manifest.json` discovery and multi-agent peer handoffs over HTTPS + CORS.
- **Reusable Ecosystem Utility**: Pairing a concrete domain application with reusable open-source tooling (e.g., manifest validator, WebMCP bridge, live network graph visualizer) directly boosts *Potential Impact*.
- **Coherent Product Craft**: Avoiding generic "chat widget on a static page" templates; instead integrating structured live state, interactive tool execution traces, and visual agent topology.

---

## 4. Rules & Constraints

- **Team Size**: Solo eligible (`min_team_size: 1`); no strict upper limit.
- **Open-Source License**: Must be open-source (use **Apache-2.0** to match `cognizant-ai-labs/agentic-web`, or MIT).
- **Originality**: Must be original work built for the challenge; Devpost text description must be human-written (no raw AI-generated copy).
- **Required Deliverables**:
  1. **Live Public URL** of the deployed open agentic website (HTTPS + CORS-enabled).
  2. **Public Open-Source GitHub Repository**.
  3. **Screenshots** of the live application.
  4. **Demo Video** (**under 2 minutes**) uploaded publicly to YouTube.
  5. **Devpost Text Description** explaining architecture, features, and impact.

---

## 5. Time Limit & Milestones

- **Deadline**: **January 11, 2027 at 8:00 AM PST** (12 days remaining from Dec 30, 2026).
- **Judging Window**: January 11 – January 18, 2027.
- **Winners Announced**: ~January 19, 2027.
- **Recommended Build Budget**: 4–6 hours for architecture, implementation, spec validation, tests, and deployment setup.

---

## 6. Provided Resources, APIs & SDKs

- **Official Spec & Starter Repo**: [`cognizant-ai-labs/agentic-web`](https://github.com/cognizant-ai-labs/agentic-web) (Apache-2.0)
  - `docs/worldwide_agentic_web_mvp_spec.md` — Worldwide Agentic Web MVP Specification (`agent-manifest.json`, `networks`, `front_agent`, browser runtime, cross-origin linking).
  - Example agentified sites (e.g., `marrow_point_pizza`) & local CORS test server (`skills/agentify-website/scripts/serve_site.mjs`).
- **WebMCP (`navigator.modelContext.registerTool`)**: Emerging W3C Web Machine Learning browser API for exposing front-end JS tools directly to browser agents (with declarative HTML/JSON fallback).
- **Mozilla Otari**: Open-source LLM router/gateway for multi-model inference & token governance.
- **MIT Media Lab Project NANDA / WebAgentica**: Decentralized agent discovery & portable signed agent package patterns.
- **Cognizant Neuro® San**: Multi-agent orchestration patterns.

---

## 7. Deployment Target & Instructions

- **Recommended Targets**: **Vercel** or **Netlify** (preferred over GitHub Pages because they allow explicit CORS response headers on JSON/JS assets).
- **Critical Hosting Requirements**:
  - **Automatic HTTPS**: Required for browser security contexts and cross-origin agent fetches.
  - **Permissive CORS Headers**: Serve `Access-Control-Allow-Origin: *` and `Content-Type: application/json` on `/agent-manifest.json`, `/agents/*.json`, and runtime modules so external agents can discover and invoke this site.
    - For **Vercel**: Include `vercel.json` setting `Access-Control-Allow-Origin: *` on `/(.*).json` and `/(.*).js`.
    - For **Netlify**: Include `_headers` setting `Access-Control-Allow-Origin: *` on `/*.json` and `/*.js`.
  - **Zero Server Secrets**: All user API keys stored strictly client-side (`localStorage`/`sessionStorage`).
  - **Health Checks**: Verify HTTP 200 and valid JSON on `/agent-manifest.json` plus working `npm run build` and unit/spec-conformance tests.

---

## 8. Recommended Project Concept: **CivicGrid — Open Agentic Mutual-Aid & Spec-Compliant Browser Mesh**

### Why This Concept Wins
**CivicGrid** hits all three Devpost tracks (**Machine Learning / AI**, **Web**, **Social Good**) and directly targets all four Stage 2 criteria:

1. **Real-World Social Good Problem (Potential Impact + Quality of Idea)**:
   Instead of a generic chatbot or e-commerce clone, CivicGrid is a **decentralized community resilience & crisis mutual-aid exchange**. Independent neighborhood hubs (Food Pantry, Medical Triage, Shelter & Warmth, Volunteer Dispatch) each expose their own WWAW-compliant `agent-manifest.json` and specialized multi-agent network (`front_agent` → `intake_agent` → `logistics_agent` → `dispatch_agent`).
2. **Reusable Community Tooling Built-In (Potential Impact + Tech Implementation)**:
   Includes an integrated **WWAW Spec Inspector & Cross-Origin Peer Tester** where any developer or judge can:
   - Point to *any* external `agent-manifest.json` URL (or switch between built-in simulated cross-origin peer nodes).
   - Validate WWAW MVP spec compliance (manifest schema, `front_agent`, CORS headers, tool definitions).
   - Inspect live multi-agent message routing, tool invocations, and **WebMCP** registrations (`navigator.modelContext.registerTool` when available + universal browser runtime fallback).
3. **Zero-Key Instant Demo + Full BYOK (Design + Accessibility)**:
   - Ships with a **Deterministic Browser Agent Engine** that works immediately with **zero API keys**, executing realistic multi-agent reasoning, resource matching, and cross-node handoffs.
   - Full **BYOK / Router Panel** supporting **Mozilla Otari**, **OpenAI**, **Anthropic**, or local **Ollama** endpoints stored safely in browser storage.
4. **High-Craft Product UX (Design)**:
   - Clean, high-contrast civic operations workspace (not generic purple-gradient AI slop): live resource inventory board, interactive multi-agent topology/trace visualizer, citizen request intake & agent chat, and protocol inspector drawer.
