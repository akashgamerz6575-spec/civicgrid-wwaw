# Design Direction: CivicGrid

## Direction & Justification
**Direction**: **Swiss / Brutalist Civic Dispatch Ledger**

Crisis mutual-aid dispatchers operate under high cognitive load where tabular precision, unambiguous status hierarchy, and zero visual clutter are essential. A Swiss/brutalist dispatch ledger modeled on emergency resource manifests and municipal logistics boards makes zone balances, stock reservations, and agent handoffs scannable in under 3 seconds.

## Typography (Self-Hosted, 2 Families)
- **Primary UI & Headings**: `@fontsource/archivo` (400, 500, 600, 700) — crisp, high-legibility grotesk for section headers, ledger labels, and action controls.
- **Technical & Tabular Data**: `@fontsource/ibm-plex-mono` (400, 500, 600) — tabular figures for zone codes (`ZONE-A`..`ZONE-D`), stock counts, severity scores, timestamps, agent IDs, and JSON manifest output.

## Color Tokens
- **Ground (Paper)**: `#F6F5F0` (`--bg-paper`)
- **Surface (Ledger Cell)**: `#FFFFFF` (`--bg-surface`)
- **Subtle Surface**: `#EFECE6` (`--bg-subtle`)
- **Ink (Primary)**: `#141413` (`--ink-primary`)
- **Ink (Muted)**: `#57534E` (`--ink-muted`)
- **Border (1px Hairline)**: `#D6D3CD` (`--border-hairline`)
- **Border (Strong)**: `#141413` (`--border-strong`)
- **Primary Action (Cobalt)**: `#1D4ED8` (`--color-primary`), hover `#1E40AF`
- **Accent (Amber)**: `#B45309` (`--color-accent`)
- **Status Only**:
  - Success / Dispatched: `#15803D` (`--status-ok`)
  - Warning / Needs Review: `#B45309` (`--status-warn`)
  - Error / Failed / P1 Critical: `#B91C1C` (`--status-error`)

## CSS Variables (4px Base Scale)
```css
:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;

  --font-sans: 'Archivo', system-ui, sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, monospace;

  --text-xs: 0.75rem;    /* 12px */
  --text-sm: 0.875rem;   /* 14px */
  --text-base: 0.9375rem;/* 15px */
  --text-lg: 1.125rem;   /* 18px */
  --text-xl: 1.375rem;   /* 22px */

  --radius-none: 0px;
  --radius-sm: 2px;
  --border-1: 1px solid #D6D3CD;
  --border-ink: 1px solid #141413;
  --shadow-none: none;
}
```

## Domain-Specific Visual Artifact
A **printed civic dispatch manifest & resource ledger**: hairline-ruled columns with monospace zone tags (`ZONE-A`..`ZONE-D`), explicit `AVAIL / RESV / TOTAL` stock cells, a 4-stage horizontal agent pipeline strip (`INTAKE -> TRIAGE -> LOGISTICS -> DISPATCH`), and auditable dispatch tickets with one-click reservation release.

## Text Wireframes

### Desktop (`1440 x 900`) — 3-Column Civic Dispatch Ledger
```
+-----------------------------------------------------------------------------------+
| CIVICGRID // WWAW-MVP-1.0   STATE: [IDLE|RUNNING|NEEDS_REVIEW|DISPATCHED]  [BYOK] |
+-----------------------------+-----------------------------+-----------------------+
| 01 / DISPATCH INTAKE        | 02 / ZONE RESOURCE LEDGER   | 03 / AGENT TRACE &    |
|                             | [ALL][FOOD][MED][SHLT][PWR] |      WWAW INSPECTOR   |
| Request Textarea            |                             | [TRACE] [WWAW] [TICKETS]
| Zone: [Auto|A|B|C|D]        | ID   ITEM        Z   AV/TOT |                       |
| [ RUN DISPATCH ]  [RESET]   | R01  Insulin     B   12/12  | 1. intake_agent   OK  |
|                             | R02  Formula     A   18/18  | 2. triage_agent   P1  |
| PRELOADED SCENARIOS:        | ...                         | 3. logistics      OK  |
| > P1 Insulin Cold-Chain (B) |                             | 4. dispatch       OK  |
| > P2 Infant Formula (C)     | ACTIVE RESERVATION BANNER   |                       |
| > P1 Warming Cots Split (D) | [CONFIRM DISPATCH] [RELEASE]| WebMCP: 4 tools reg.  |
+-----------------------------+-----------------------------+-----------------------+
```

### Mobile (`390 x 844`) — Field Triage Mode (Tab-Switched Single Surface)
```
+-----------------------------------+
| CIVICGRID      STATE: [NEEDS_REV] |
+-----------------------------------+
| [ INTAKE ] [ LEDGER ] [ TRACE ]   |
+-----------------------------------+
| Active tab fills viewport cleanly |
| with 44px+ touch targets, sticky  |
| action bar, zero horizontal       |
| overflow, and full table scroll   |
| inside ledger cells if needed.    |
+-----------------------------------+
```

## Banned Checklist
- Zero dark mode, zero purple/cyan glows, zero gradients, zero glassmorphism.
- Zero decorative KPI cards, zero emoji icons, zero marketing hero, zero "Powered by AI" badges.
