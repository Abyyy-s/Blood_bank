# Life Link — Frontend Context & Knowledge Base
### Master Context Pack for Autonomous Frontend Engineering

> **Document Type**: Master Project Context & Architectural Invariants  
> **Status**: FROZEN / MANDATORY SPECIFICATION  
> **Backend Baseline**: Flask 3.1.0 + Python 3.14.7 + MariaDB 11.8.8 (Phases 1–5 Complete, 58/58 Tests Passing)  
> **Target Audience**: AI Engineering Agents, Frontend Architects, Core Contributors

---

## 1. Project Overview & Clinical Domain

**Life Link** is a mission-critical blood-bank management and clinical logistics platform.

Blood components are perishable, life-saving biological assets with strict physiological lifespans:
* **Packed Red Blood Cells (PRBC)**: 35–42 days shelf life ($1.0^\circ\text{C}\text{--}6.0^\circ\text{C}$ cold chain).
* **Platelets**: 5 days shelf life under constant agitation at room temperature ($20.0^\circ\text{C}\text{--}24.0^\circ\text{C}$).
* **Fresh Frozen Plasma (FFP)**: 1 year stored frozen ($\le -18.0^\circ\text{C}$).

Manual spreadsheets, disconnected legacy hospital portals, and haphazard FIFO tracking lead to expired inventory waste, cold-chain compliance breaches, and catastrophic delays during trauma resuscitations.

Life Link solves this through a unified, high-integrity architecture:
1. **Donor Health Screening & Longitudinal Deferral Engine** (enforcing 90d WB / 7d Platelet cooldowns and 100–140/60–90 BP clinical qualification).
2. **Component Splitting & Serialized Blood Units** (e.g. `UN-2026-08832`).
3. **Mandatory Laboratory TTI Gate** (HIV, HBV, HCV, Syphilis, Malaria + Confirmatory ABO).
4. **Deterministic FIFO Allocation** (`SELECT ... FOR UPDATE` ordered strictly by `expiry_date ASC, unit_id ASC`).
5. **Hospital Logistics, Dispatch & Cold-Chain Return Evaluation** ($\le 30\text{ mins}$, intact seal, $1\text{--}6^\circ\text{C}$).
6. **Immutable Append-Only Audit Trail & Scoped Real-Time Notifications**.

---

## 2. Backend Invariants & Architecture State

Backend **Phases 1 through 5** are 100% complete, frozen, and verified across 58 automated unit, integration, and multithreaded concurrency tests:

```
[Phase 1 Foundation]           12/12 PASS (Database, App Factory, Errors, RBAC, Transactions, Security)
[Phase 2 IAM & Donors]         12/12 PASS (Auth, Donors, Vitals, Deferrals, Cooldown, Adapters)
[Phase 3 Inventory & Lab]      12/12 PASS (Donations, Serialized Units, TTI Gate, Quarantine, Cache)
[Phase 4 Requisitions & FIFO]  13/13 PASS (Requisitions, FIFO Locking, Rollback, Dispatch, Return, Concurrency)
[Phase 5 Operations & Gov]      9/9  PASS (Audit Trail, Scoped Notifications, Read State, Reporting)
------------------------------------------------------------------------------------------------------
TOTAL:                         58/58 PASS (100% in 8.595s)
```

### Frozen Backend Principles:
* **The backend is NOT to be redesigned or modified.** The frontend must adapt to the existing backend contract.
* **Server-Side Authorization is Authoritative**: RBAC (`Admin`, `Staff`, `Hospital`) and Hospital Data Isolation are strictly enforced on every protected endpoint in Flask.
* **Session Authentication**: Native `HttpOnly`, `SameSite=Lax` session cookies with `credentials: "include"`. Zero token storage in `localStorage` or `sessionStorage`.
* **CSRF Protection**: State-changing endpoints (`POST`, `PUT`, `DELETE`) require the `X-CSRFToken` header.
* **Deterministic Transactions**: The backend manages all locking, allocation, and audit rollbacks atomically.

---

## 3. Approved Frontend Technology Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                        APPROVED FRONTEND STACK                         │
├────────────────────────┬───────────────────────────────────────────────┤
│ Core Framework         │ React 19 + TypeScript 5.7                     │
│ Build Tooling          │ Vite 6 (esbuild / Rollup)                     │
│ Client Routing         │ React Router 7 (SPA Mode)                     │
│ Styling & Tokens       │ Tailwind CSS 4 + CSS Custom Properties        │
│ Component Primitives   │ shadcn/ui + Radix UI + Vaul (Mobile Drawers)  │
│ Motion System          │ Motion (Framer Motion) + GPU-Accelerated CSS  │
│ Server State & Cache   │ TanStack Query v5 (React Query)               │
│ Forms & Validation     │ React Hook Form + Zod                         │
│ Data Tables & Grids    │ TanStack Table v8 (Headless)                  │
│ Visual Analytics       │ Recharts (SVG/D3-backed)                      │
│ Icons                  │ Lucide React + Custom Medical SVGs            │
│ Unit & E2E Testing     │ Vitest + React Testing Library + Playwright   │
└────────────────────────┴───────────────────────────────────────────────┘
```

### Architectural Decisions & Rejections:
* **Why React + Vite (and NOT Next.js)**: Flask already provides the complete, hardened REST API and session management. Next.js introduces a redundant Node.js runtime, dual-server deployment complexity, and cookie-forwarding friction. Vite builds pure static assets that communicate directly with Flask over HTTPS.
* **Why Motion (and NOT GSAP)**: Life Link is an operational clinical platform, not a cinematic advertising showcase. Motion provides declarative React spring physics, `<AnimatePresence>` for sheet/modal transitions, `layoutId` for list-to-detail morphing, and native `prefers-reduced-motion` compliance.

---

## 4. Product Tiers & Authentic Live Demo

The Life Link product consists of two tightly integrated experiences:
1. **The Public Narrative Experience**: Editorial, informative, and visual storytelling explaining the perishable reality of blood, clinical safety standards, and live network health, leading directly into an interactive live product preview.
2. **The Authenticated Operational Platform**: High-density, task-focused workspaces tailored by role:
   - **Admin Workspace**: Governance, user provisioning, immutable audit explorer, analytical reports, system reconciliation.
   - **Staff Workspace**: Clinical donor registration, vitals screening, donation intake, 5-pathogen TTI laboratory gate, physical serialized unit tracking, requisition triage, deterministic FIFO allocation, dispatch, and cold-chain return evaluation.
   - **Hospital Workspace**: Scoped blood requisition submission, live step-by-step dispatch tracking, central inventory availability, and return initiation.

### Real API Demo Principle:
**There are zero mock workflows or fake frontend-only simulations.** The public demonstration runs against an isolated, realistic seeded MariaDB database executing the actual Flask `/api/v1/` endpoints.

---

## 5. Existing Legacy Frontend Strategy

The legacy frontend (`static/*.html`, `static/css/*.css`, `static/js/*.js`) is deliberately preserved as part of the Strangler Fig migration:
* **PRESERVE**: Existing `/static/...` assets and legacy Flask adapter endpoints in `backend/legacy/adapter_routes.py`.
* **ADAPT**: Useful concepts (orbiting blood animation, blood group circulation radial gauge, 3-step workflow step descriptions).
* **REBUILD**: Imperative DOM string concatenations, hardcoded redirects, and raw `fetch()` calls are rebuilt into typed, modular React components.
* **DEPRECATE**: Fragile `window.lifeLinkUser` globals and direct SQL legacy scripts.

---

## 6. Implementation Guardrails

A future coding model or engineer implementing the frontend must strictly adhere to the following non-negotiable rules:

1. **Backend Contract is Law**: Never invent endpoints, query parameters, or payload fields. Every API call must match `docs/frontend/API_CONTRACT.md`.
2. **Zero Backend Redesign**: Never alter backend controllers, domain services, or database schemas for frontend convenience.
3. **No Fake Workflows**: All mutations (allocation, triage, TTI testing, returns) must trigger real API calls.
4. **No Generic Dashboard Slop**: Do NOT default to a generic "4 KPI cards + table + left sidebar" template. Use the workflow-oriented contextual workspaces specified in `docs/frontend/UX_BLUEPRINT.md`.
5. **Mobile is First-Class**: Every workflow must have a deliberate touch-ergonomic representation (bottom action sheets, adaptive card stacks, $\ge 44\text{px}$ touch targets).
6. **Restrained Clinical Motion**: Public pages have higher expressive freedom; authenticated clinical workflows use subtle, purposeful spring transitions.
7. **Accessibility is Mandatory**: Full WCAG 2.1 AA compliance, keyboard navigation, focus rings, and `prefers-reduced-motion` support.
8. **Security & Session Hygiene**: No JWT or user credentials in `localStorage`. Use session cookies (`credentials: "include"`) and `X-CSRFToken`.
9. **Strict Anti-Vibecode Compliance**: All frontend code, components, copy, and styling MUST follow the 30 rules in [`docs/frontend/ANTI_VIBECODE_RULESET.md`](./ANTI_VIBECODE_RULESET.md). No generic gradients, no drop-shadow bloat, no fake testimonials, no emoji icons, and no reflexive 3-box cards.
10. **Final Art Direction is Canonical**: All visual styling, colors, typography, materials, and rendering MUST follow the human-approved locked specification in [`docs/frontend/FINAL_ART_DIRECTION.md`](./FINAL_ART_DIRECTION.md).

---

## 7. Canonical Visual Design Lock (Human Approved)

The visual design system is officially **LOCKED** based on explicit human approval of **The Vitreous Capillary + Precision Telemetry**:
* **Color Architecture (Locked)**: *The Chromatic Isolation Model* (Quartz `#0B1215`, Chamber `#111C22`, Arterial Crimson `#C9182B`, Serum Amber `#D48806`, Laser Emerald `#059669`, Cryo Cobalt `#0284C7`, Text `#F1F5F9` / `#94A3B8`).
* **Typography System (Locked)**: *The Scientific Precision System* (`Plus Jakarta Sans` Display, `DM Sans` Body/UI, `JetBrains Mono` Tabular Telemetry).
* **Rendering Architecture (Locked)**: *Hybrid Engine* (Canvas 2D fluid conduit + Vector SVG optical laser gates + Semantic DOM typography).
* **Material Language (Locked)**: *Quartz Glass & Brushed Surgical Steel* (1px etched structural lines `#1E2E38`, laser-etched calibration markings, zero muddy glassmorphism).
* **Motion Physics (Locked)**: *Hydrodynamic & Inertial Resistance Engine* ($60\text{ bpm}$ resting pulse, $350\text{ms}$ viscous damping, $120\text{ms}$ optical gate snap, mandatory `prefers-reduced-motion` static blueprint fallback).
* **Public ↔ OS Continuity (Locked)**: *Unified DNA + Task-Focused Density* (Shared typography, colors, and 1px borders; OS eliminates decorative narrative streams in favor of compact clinical workstations).

