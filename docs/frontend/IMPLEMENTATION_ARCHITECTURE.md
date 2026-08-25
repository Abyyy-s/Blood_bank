# Life Link — Frontend Implementation Architecture & Bootstrap Plan
### Autonomous Engineering Blueprint: The Vitreous Capillary & Contextual Workstations

> **Document Class**: Master Frontend Implementation Specification & Phase Blueprint  
> **Status**: **APPROVED PLANNING GATE** | **PRE-IMPLEMENTATION (ZERO CODE WRITTEN)**  
> **Canonical Visual Source of Truth**: [`docs/frontend/FINAL_ART_DIRECTION.md`](./FINAL_ART_DIRECTION.md)  
> **Backend Integration Baseline**: Flask 3.1.0 Canonical `/api/v1/` REST API (Frozen, 58/58 Tests Passing)  
> **Target Tooling**: React 19, TypeScript 5.7, Vite 6, React Router 7, Tailwind CSS 4, Motion, TanStack Query v5

---

## 1. Implementation Skill Review & Revalidation Matrix

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              SKILL REVALIDATION MATRIX                                 │
├──────────────────────────┬──────────────┬──────────────────────────────────────────────┤
│ Skill Name               │ Status       │ Concrete Implementation Role & Evidence      │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • master-frontend        │ **KEEP**     │ Central coordinator for React 19 / Vite 6    │
│                          │ (Active)     │ architecture, folder structure, progressive  │
│                          │              │ disclosure, and pre-flight QA execution.     │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • vercel-react-          │ **KEEP**     │ Enforces 70 performance rules: eliminating   │
│   best-practices         │ (Active)     │ waterfalls (`async-parallel`), bundle tree-  │
│                          │              │ shaking (`bundle-barrel-imports`), and render│
│                          │              │ decoupling (`rerender-use-ref-transient`).   │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • codebase-design        │ **KEEP**     │ Guides deep frontend module architecture:    │
│                          │ (Active)     │ small interfaces hiding complex domain logic │
│                          │              │ (FIFO math, TTI states) behind clean seams.  │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • motion-framer          │ **KEEP**     │ Coordinates Motion declarative layout morphs,│
│                          │ (Active)     │ GPU motion values for Canvas/SVG scrubbing,  │
│                          │              │ and mandatory `prefers-reduced-motion`.      │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • modern-web-guidance    │ **KEEP**     │ Guides 60 FPS Canvas 2D render loop, clean   │
│                          │ (Active)     │ container queries, and Core Web Vitals.      │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • apple-design           │ **KEEP**     │ Governs mobile touch ergonomics, bottom-sheet│
│                          │ (Active)     │ drawers (Vaul), and $\ge 48\text{px}$ targets│
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • emil-design-eng        │ **KEEP**     │ Controls zero-overshoot optical gate snaps   │
│                          │ (Active)     │ ($120\text{ms}$) and micro-interaction polish│
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • ui-ux-pro-max          │ **KEEP**     │ Governs WCAG 2.1 AA contrast ($\ge 5.8:1$), │
│                          │ (Active)     │ ARIA live regions, and high-density tables.  │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • tdd                    │ REUSE LATER  │ Will govern unit test implementation for pure│
│                          │ (Execution)  │ domain calculations and API error envelopes. │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • playwright-cli         │ REUSE LATER  │ Will automate browser E2E test runs across   │
│                          │ (Execution)  │ public scrollytelling and authenticated auth.│
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • ask-sonner             │ REUSE LATER  │ Will govern clinical toast notifications.    │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • code-review            │ REUSE LATER  │ Will review pull requests and stage diffs.   │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • top-design             │ RESEARCH-ONLY│ Research role completed (10:1 scale locked). │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • design-taste-frontend  │ RESEARCH-ONLY│ Research role completed (Anti-slop locked).  │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • awesome-design-md      │ RESEARCH-ONLY│ Research role completed (Tokens locked).     │
├──────────────────────────┼──────────────┼──────────────────────────────────────────────┤
│ • context7-mcp           │ NOT NEEDED   │ Backend API contract is already 100% frozen. │
└──────────────────────────┴──────────────┴──────────────────────────────────────────────┘
```

---

## 2. Proposed Directory & Module Architecture (`client/`)

The application is structured into deep, isolated modules under a dedicated `client/` workspace root:

```
client/
├── index.html                           # HTML entry point (Plus Jakarta Sans, DM Sans, JetBrains Mono preconnect)
├── vite.config.ts                       # Vite 6 config with @ alias, proxy to Flask :5000, and rollup bundle splitting
├── tsconfig.json                        # Strict TypeScript 5.7 configuration (noUncheckedIndexedAccess: true)
├── tailwind.config.ts                   # Tailwind CSS 4 configuration with locked design tokens
├── src/
│   ├── main.tsx                         # React 19 hydration root & global provider tree
│   ├── App.tsx                          # Root router outlet & notification toaster mount
│   │
│   ├── api/                             # DEEP MODULE: Canonical Flask /api/v1/ Client
│   │   ├── client.ts                    # Native fetch wrapper with CSRF injection & credentials: "include"
│   │   ├── endpoints.ts                 # Type-safe URL constants matching API_CONTRACT.md
│   │   ├── errors.ts                    # Standardized ApiError class extracting Flask {error, code, details}
│   │   └── types/                       # Zod schemas & generated TypeScript types for all 26 endpoints
│   │       ├── auth.types.ts
│   │       ├── donors.types.ts
│   │       ├── inventory.types.ts
│   │       ├── requisitions.types.ts
│   │       └── audit.types.ts
│   │
│   ├── domain/                          # DEEP MODULE: Pure Clinical Domain Calculations (Zero React Deps)
│   │   ├── bloodCompatibility.ts        # ABO/Rh component compatibility matrix & emergency allocation rules
│   │   ├── cooldownEngine.ts            # 90-day Whole Blood & 7-day Platelet deferral calculations
│   │   ├── shelfLife.ts                 # PRBC (42d), Platelet (5d), FFP (365d) countdown & breach status
│   │   ├── coldChain.ts                 # Thermal boundary validator (1.0°C–6.0°C compliant vs breach)
│   │   └── fifoQueue.ts                 # Deterministic comparator: (expiry_date ASC, unit_id ASC)
│   │
│   ├── design-system/                   # DEEP MODULE: Locked Component Primitives & Tokens
│   │   ├── tokens/                      # CSS custom property definitions & semantic color mappings
│   │   │   └── colors.css               # Locked Chromatic Isolation Model tokens (#0B1215, #C9182B, etc.)
│   │   ├── atoms/                       # Atomic primitives (Button, Input, Badge, CaliperLine, MonospaceTag)
│   │   ├── molecules/                   # FormField, StatusPill, UnitBarcodeCard, TemperatureSensorDial
│   │   └── organisms/                   # DataTable, ModalDialog, BottomDrawer (Vaul), WorkstationHeader
│   │
│   ├── visual-engine/                   # DEEP MODULE: The Vitreous Capillary Engine (Canvas 2D + SVG)
│   │   ├── FluidConduitCanvas.tsx       # Canvas 2D component rendering the continuous microfluidic vessel
│   │   ├── useFluidLoop.ts              # requestAnimationFrame loop calculating parabolic laminar fluid flow
│   │   ├── OpticalLaserSieveSvg.tsx     # SVG vector component rendering 5 collimated laser bands (450–680nm)
│   │   ├── CryoMatrixGridSvg.tsx        # SVG component rendering thermal grid & storage bay docking slots
│   │   ├── FifoCurrentVectorSvg.tsx     # SVG vector component rendering the golden deterministic allocation vector
│   │   └── MotionCoordinator.ts         # Maps scroll progress (0.00–1.00) to physical conduit coordinates
│   │
│   ├── public-experience/               # DEEP MODULE: The 0–90s Public Scrollytelling Journey
│   │   ├── PublicExperiencePage.tsx     # Orchestrator assembling Canvas background + scrolling narrative acts
│   │   ├── hooks/
│   │   │   ├── useScrollProgress.ts     # Passive scroll tracker calculating smoothed scroll progress
│   │   │   └── useUnitProtagonist.ts    # Manages UN-2026-08832 lifecycle state across scenes
│   │   ├── scenes/
│   │   │   ├── Scene01Awakening.tsx     # 0–5s: The resting 60 bpm pulse & biological origin
│   │   │   ├── Scene02IntakeSplitting.tsx# 5–15s: 450 mL phlebotomy & 3-component fractionation
│   │   │   ├── Scene03OpticalSieve.tsx  # 15–30s: Interactive 5-pathogen microbiological clearance
│   │   │   ├── Scene04CryoVault.tsx     # 30–45s: Serialized storage matrix & expiry countdown radar
│   │   │   ├── Scene05FifoEvent.tsx     # 45–60s: Emergency trauma requisition & deterministic FIFO lock
│   │   │   ├── Scene06ColdTransit.tsx   # 60–75s: Insulated transit pod (< 30 mins, 3.6°C)
│   │   │   ├── Scene07Bedside.tsx       # 75–85s: Surgical bedside delivery & audit ledger commit
│   │   │   └── Scene08Threshold.tsx     # 85–90s: Camera zoom into the 1-Click Role Gateway
│   │   └── demonstrators/               # Embedded Interactive Micro-Demonstrators
│   │       ├── TtiSieveInteractive.tsx  # Pathogen toggle simulator with fail-safe lock
│   │       ├── FifoMatcherInteractive.tsx# Real-time allocation runner illustrating zero wastage
│   │       └── ColdChainInteractive.tsx # Interactive temperature slider testing 1.0°C–6.0°C bounds
│   │
│   ├── auth/                            # Authentication & Role Gateway
│   │   ├── LoginPage.tsx                # Split-stage terminal login & 1-Click demo role triggers
│   │   ├── AuthProvider.tsx             # Context managing active session state (`GET /api/v1/auth/me`)
│   │   └── RoleGuard.tsx                # Client route guard enforcing Admin / Staff / Hospital permissions
│   │
│   ├── workstations/                    # DEEP MODULE: Authenticated Clinical Operating System
│   │   ├── WorkstationShell.tsx         # High-density operational frame with breadcrumbs & ⌘K command bar
│   │   ├── admin/                       # Administrator Clinical Governance Station
│   │   │   ├── AdminGovernanceStation.tsx
│   │   │   ├── AuditTrailExplorer.tsx   # Immutable audit event ledger with JSON diff viewer
│   │   │   └── UserManagementTable.tsx  # Role provisioning & hospital isolation manager
│   │   ├── staff/                       # Phlebotomy & Laboratory Workstations
│   │   │   ├── DonorScreeningStation.tsx# Vitals entry (BP, Hb, Weight) with instant deferral evaluation
│   │   │   ├── LabTtiGateStation.tsx    # 5-Pathogen test entry & confirmatory ABO blood group release
│   │   │   ├── InventoryVaultStation.tsx# Serialized unit tracker with expiry radar & component filters
│   │   │   └── FifoAllocationStation.tsx# Requisition triage workbench with deterministic unit locking
│   │   └── hospital/                    # Hospital Emergency Requisition Workstation
│   │       ├── HospitalPortalStation.tsx
│   │       ├── EmergencyRequisitionForm.tsx# High-urgency blood request composer with real-time stock radar
│   │       └── DispatchTrackingRadar.tsx# Live transit telemetry & cold-chain return initiator
│   │
│   └── lib/                             # Shared Utilities & Helpers
│       ├── formatters.ts                # Date, countdown, blood pressure, and volume formatters
│       ├── test-utils.tsx               # Custom renderers for Vitest & React Testing Library
│       └── cn.ts                        # clsx + tailwind-merge helper
```

---

## 3. Route Architecture (React Router 7 SPA Mode)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT ROUTE TAXONOMY                                     │
├────────────────────┬─────────────────────────────┬─────────────────────────────────────┤
│ Route Path         │ Layout & Guard Layer        │ Functional Station / Screen         │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/`                │ `PublicLayout`              │ 0–90s Living Hemodynamic Narrative  │
│                    │ (No Auth Required)          │ + Interactive Micro-Demonstrators   │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/login`           │ `AuthLayout`                │ Split-Stage Gateway & 1-Click       │
│                    │ (Redirect if Logged In)     │ Authentic Role Session Connectors   │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/app`             │ `WorkstationShell`          │ Root redirect to user's canonical   │
│                    │ (`RoleGuard: Authenticated`)│ role workstation                    │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/app/staff/donors`│ `WorkstationShell`          │ Phlebotomy Donor Screening & Intake │
│                    │ (`RoleGuard: Staff|Admin`)  │ (Vitals, Deferrals, Cooldown)       │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/app/staff/lab`   │ `WorkstationShell`          │ 5-Pathogen TTI Clearance Station    │
│                    │ (`RoleGuard: Staff|Admin`)  │ & Confirmatory ABO Verification     │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/app/inventory`   │ `WorkstationShell`          │ Serialized Cryo-Vault Explorer      │
│                    │ (`RoleGuard: Staff|Admin`)  │ (PRBC, Platelets, FFP, Expiry Radar)│
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/app/allocations` │ `WorkstationShell`          │ Requisition Triage & Deterministic  │
│                    │ (`RoleGuard: Staff|Admin`)  │ FIFO Allocation Workbench           │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/app/hospital`    │ `WorkstationShell`          │ Hospital Emergency Requisitions &   │
│                    │ (`RoleGuard: Hospital|Admin`)│ Live Dispatch Cold-Chain Radar      │
├────────────────────┼─────────────────────────────┼─────────────────────────────────────┤
│ `/app/admin/audit` │ `WorkstationShell`          │ Immutable Append-Only Audit Ledger  │
│                    │ (`RoleGuard: Admin`)        │ & Regulatory Compliance Explorer    │
└────────────────────┴─────────────────────────────┴─────────────────────────────────────┘
```

---

## 4. Rendering Architecture: Hybrid Canvas 2D + SVG + Semantic DOM

To achieve a locked 60 FPS target without thermal throttling or heavy WebGL dependencies, rendering responsibilities are strictly partitioned:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              HYBRID RENDERING PIPELINE                                 │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│  [ Window Scroll Event ] (Passive, Throttled via RAF)                                  │
│            │                                                                           │
│            ▼                                                                           │
│  [ MotionCoordinator (Plain TypeScript Class) ]                                        │
│  • Computes normalized progress: $p \in [0.00, 1.00]$                                   │
│  • Updates mutable float refs (zero React re-renders)                                  │
│            │                                                                           │
│            ├───────────────────────────────────────────┬───────────────────────────────┤
│            ▼                                           ▼                               ▼
│  ┌───────────────────────────┐   ┌───────────────────────────┐   ┌───────────────────┐ │
│  │ Layer 1: Canvas 2D        │   │ Layer 2: Vector SVG       │   │ Layer 3: DOM      │ │
│  │ (Fluid Conduit Engine)    │   │ (Laser Optics & Calipers) │   │ (Accessible UI)   │ │
│  ├───────────────────────────┤   ├───────────────────────────┤   ├───────────────────┤ │
│  │ • 100vw x 100vh canvas    │   │ • 5 Collimated Laser lines│   │ • Plus Jakarta H1 │ │
│  │ • Bezier spline conduit   │   │ • Millimeter scale ticks  │   │ • DM Sans body    │ │
│  │ • Parabolic fluid mass    │   │ • Cryo-matrix slot boxes  │   │ • Tabular barcodes│ │
│  │ • 60 bpm resting pulse    │   │ • FIFO golden arrow path  │   │ • Interactive btns│ │
│  │ • GPU composite layer     │   │ • Scaled via SVG viewbox  │   │ • Screen-reader H5│ │
│  └───────────────────────────┘   └───────────────────────────┘   └───────────────────┘ │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Decoupling Animation from React Cycles:
* The Canvas 2D render loop runs inside a dedicated `requestAnimationFrame` callback.
* Scroll coordinates, fluid particle positions, and resting pulse oscillations are written directly to GPU context buffers via `useRef<number>` without triggering React component re-renders (`rerender-use-ref-transient-values`).
* React state is strictly reserved for user-driven interactions (e.g. clicking a pathogen toggle or selecting an allocation).

---

## 5. Public Storytelling & Micro-Demonstrator Architecture

The public experience orchestrates 8 sequential narrative scenes along a single continuous scroll axis:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                     THE 8-STAGE SCROLL ORCHESTRATION TIMELINE                          │
├───────────────┬──────────────┬─────────────────────────────────────────────────────────┤
│ Scroll Range  │ Scene Class  │ Visual Engine & Protagonist Action                      │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.00, 0.12]$ │ Scene 01     │ **Awakening**: Top aperture pulses at 60 bpm; fluid mass│
│               │ (Awakening)  │ emerges; serialized tag `UN-2026-08832` forms.          │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.12, 0.25]$ │ Scene 02     │ **Intake & Splitting**: Whole blood splits into PRBC    │
│               │ (Splitting)  │ (Crimson), Platelets (Amber), and Plasma (Translucent). │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.25, 0.40]$ │ Scene 03     │ **Optical Sieve Gate**: Transverse laser scan (HIV, HBV,│
│               │ (TTI Sieve)  │ HCV, Syphilis, Malaria). User tests fail-safe lock.     │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.40, 0.55]$ │ Scene 04     │ **Serialized Cryo-Vault**: UN-08832 docks into 1.0–6.0°C│
│               │ (Cryo-Vault) │ matrix; real-time 42-day shelf-life radar initializes.  │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.55, 0.70]$ │ Scene 05     │ **FIFO Event**: Metropolitan Trauma ICU request strikes;│
│               │ (FIFO Match) │ Golden vector selects UN-08832 (Oldest Viable Expiry).  │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.70, 0.82]$ │ Scene 06     │ **Cold-Chain Transit**: Insulated pod sealed; temperature│
│               │ (Transit)    │ probe monitored in real-time ($3.6^\circ\text{C}$).     │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.82, 0.92]$ │ Scene 07     │ **Bedside Delivery**: Transfusion complete; immutable   │
│               │ (Bedside)    │ cryptographic audit hash committed to MariaDB ledger.   │
├───────────────┼──────────────┼─────────────────────────────────────────────────────────┤
│ $p \in [0.92, 1.00]$ │ Scene 08     │ **Threshold Portal**: Camera zooms through aperture into│
│               │ (Threshold)  │ 1-Click Role Gateway (`POST /api/v1/auth/login`).       │
└───────────────┴──────────────┴─────────────────────────────────────────────────────────┘
```

---

## 6. Authenticated OS & Contextual Workstations Architecture

The authenticated operating system replaces cinematic scrollytelling with **high-density, task-focused clinical workstations**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        AUTHENTICATED CLINICAL WORKSTATIONS                             │
├──────────────────────┬─────────────────────────────────────────────────────────────────┤
│ Workstation          │ Core Capabilities & Clinical Invariants                         │
├──────────────────────┼─────────────────────────────────────────────────────────────────┤
│ 1. Phlebotomy Donor  │ • Donor lookup by government ID (`GET /api/v1/donors/search`).  │
│    Screening Station │ • Vitals evaluation ($100\text{--}140/60\text{--}90$ BP, Hb).   │
│                      │ • Automated 90d cooldown deferral calculation.                  │
│                      │ • Phlebotomy intake triggering `POST /api/v1/donations/`.       │
├──────────────────────┼─────────────────────────────────────────────────────────────────┤
│ 2. Laboratory TTI    │ • Transverse 5-Pathogen test entry (HIV, HBV, HCV, Syph, Mal).  │
│    Clearance Gate    │ • Confirmatory ABO & Rh blood group entry.                      │
│                      │ • Atomic transaction releasing unit from Quarantined to Avail.  │
├──────────────────────┼─────────────────────────────────────────────────────────────────┤
│ 3. Serialized Cryo-  │ • High-density matrix view of all physical units in inventory.  │
│    Vault Explorer    │ • Real-time 42-day (PRBC) and 5-day (Platelet) expiry radars.   │
│                      │ • Thermal compliance filtering ($1.0^\circ\text{C}\text{--}6.0^\circ\text{C}$).│
├──────────────────────┼─────────────────────────────────────────────────────────────────┤
│ 4. Deterministic FIFO│ • Emergency hospital requisition triage queue (`Code Red`).     │
│    Allocation Station│ • Visual FIFO matcher executing backend pessimistic locking     │
│                      │   (`SELECT ... FOR UPDATE ORDER BY expiry_date ASC`).           │
│                      │ • Cold-chain dispatch generation with tamper seal ID.           │
├──────────────────────┼─────────────────────────────────────────────────────────────────┤
│ 5. Hospital Portal & │ • Hospital-scoped requisition submission.                       │
│    Dispatch Telemetry│ • Real-time transit stopwatch ($\le 30\text{ mins}$) & temp.    │
│                      │ • Cold-chain return evaluator with thermal breach check.        │
├──────────────────────┼─────────────────────────────────────────────────────────────────┤
│ 6. Immutable Audit & │ • Append-only cryptographic ledger explorer (`GET /audit/`).    │
│    Governance Ledger │ • Side-by-side JSON state diff viewer for every mutation.       │
│                      │ • User role provisioning and hospital isolation governance.     │
└──────────────────────┴─────────────────────────────────────────────────────────────────┘
```

---

## 7. API Integration Architecture (Consuming Frozen Flask Backend)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                         API CLIENT & DATA FLOW ARCHITECTURE                            │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│   [ React Component / Workstation ]                                                    │
│                │                                                                       │
│                ▼                                                                       │
│   [ TanStack Query v5 Hook ] (e.g. `useInventoryVault()`)                              │
│   • Stale Time: 15 seconds                                                             │
│   • Automatic Request Deduplication & GC                                               │
│                │                                                                       │
│                ▼                                                                       │
│   [ apiClient.ts (Typed Native Fetch Wrapper) ]                                        │
│   • Injects `credentials: "include"` (HttpOnly session cookie)                         │
│   • Injects `X-CSRFToken` from cookie for `POST`, `PUT`, `DELETE`                      │
│   • Injects `Accept: application/json`                                                 │
│                │                                                                       │
│                ▼                                                                       │
│   [ Canonical Flask Backend `/api/v1/` ]                                               │
│                │                                                                       │
│                ├─────────────────────────────┬─────────────────────────────────────────┤
│                ▼ (200 OK)                    ▼ (400/401/403/404/409/500)               │
│   [ Zod Response Validation Schema ]   [ Standardized ApiError Extractor ]             │
│   • Strips untyped payload fields      • Extracts `{ error, code, details }`           │
│   • Yields pure TypeScript DTO         • Dispatches tactical Sonner error toast        │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Invalidation Strategy on Mutations:
* When `allocateRequisition()` executes: Invalidates `['requisitions']`, `['inventory']`, `['audit-logs']`.
* When `submitTtiResults()` executes: Invalidates `['lab-tests']`, `['units']`, `['inventory']`.
* When `recordVitals()` executes: Invalidates `['donor', donorId]`, `['deferrals']`.

---

## 8. Anti-Vibecode Implementation-Level Audit

Every component, pattern, and style was audited against [`docs/frontend/ANTI_VIBECODE_RULESET.md`](./ANTI_VIBECODE_RULESET.md):

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                       ANTI-VIBECODE IMPLEMENTATION AUDIT                               │
├─────────────────────────────────────┬────────┬─────────────────────────────────────────┤
│ Banned AI / Template Pattern        │ Status │ Engineered Implementation Alternative   │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 1: Harsh / Random Gradients    │ PASS   │ Solid Quartz `#0B1215` with 1px lines.  │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 3: Purple / Blue AI Hero       │ PASS   │ Deep Quartz Slate + Arterial Crimson.   │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 5: Drop Shadows on Everything  │ PASS   │ Flat 1px titanium caliper borders.      │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 6: 3-Feature Card Rows         │ PASS   │ Continuous longitudinal capillary flow. │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 8: Generic Glassmorphism       │ PASS   │ Fully opaque high-contrast surfaces.    │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 10: Inter/Geist AI Reflex      │ PASS   │ Plus Jakarta Sans + DM Sans + JetBrains.│
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 12: Fake Testimonials          │ PASS   │ Verified clinical compliance metrics.   │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 18: Real Product Demo          │ PASS   │ Real TTI, FIFO, and Cold-Chain gates.   │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 23: Cards-Inside-Cards Nesting │ PASS   │ Flat modular single-level panels.       │
├─────────────────────────────────────┼────────┼─────────────────────────────────────────┤
│ Rule 28: Random Hover Lifts         │ PASS   │ Coordinated fluid scroll scrub.         │
└─────────────────────────────────────┴────────┴─────────────────────────────────────────┘
```

---

## 9. Staged Implementation Phase Breakdown

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        STAGED IMPLEMENTATION ROADMAP                                   │
├─────────┬──────────────────────┬───────────────────────────────────────────────────────┤
│ Phase   │ Objective            │ Key Deliverables & Expected Files                     │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 0 │ Client Workspace     │ • Initialize `client/` with Vite 6 + React 19 + TS 5.7│
│         │ Bootstrap            │ • Setup `tailwind.config.ts` with locked tokens       │
│         │                      │ • Setup Vitest and Playwright test scaffolding        │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 1 │ Design System &      │ • Build locked atomic primitives (Button, Input, Tag) │
│         │ Core Primitives      │ • Build molecular components (UnitBarcodeCard, Dialog)│
│         │                      │ • Wire theme tokens and global typography rules       │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 2 │ Visual Engine &      │ • Implement `FluidConduitCanvas.tsx` (60 FPS loop)    │
│         │ Hybrid Pipeline      │ • Implement `OpticalLaserSieveSvg.tsx` & Cryo grid    │
│         │                      │ • Implement `MotionCoordinator.ts` for scroll sync    │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 3 │ Public Scrollytelling│ • Build Scenes 01–08 along the 0–90s choreography     │
│         │ Experience           │ • Wire embedded TTI, FIFO, and Cold-Chain interactives│
│         │                      │ • Implement responsive vertical mobile spine (<768px) │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 4 │ Authentication &     │ • Implement split-stage `/login` interface            │
│         │ Threshold Portal     │ • Build 1-Click authentic role connectors             │
│         │                      │ • Implement `AuthProvider.tsx` & `RoleGuard.tsx`      │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 5 │ Authenticated Shell  │ • Build `WorkstationShell.tsx` & navigation frame     │
│         │ & Navigation         │ • Build breadcrumb bar, role badge, and ⌘K search bar │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 6 │ Contextual Clinical  │ • Phlebotomy Donor Screening Station (`/donors`)      │
│         │ Workstations         │ • Laboratory 5-Pathogen TTI Gate Station (`/lab`)     │
│         │                      │ • Serialized Cryo-Vault Explorer (`/inventory`)       │
│         │                      │ • Deterministic FIFO Allocation Station (`/allocate`) │
│         │                      │ • Hospital Emergency Requisition Station (`/hospital`)│
│         │                      │ • Immutable Audit Ledger Explorer (`/admin/audit`)    │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 7 │ API Integration &    │ • Wire `apiClient.ts` to Flask `/api/v1/` backend     │
│         │ Live Mutation Sync   │ • Implement TanStack Query mutations & invalidations  │
│         │                      │ • Verify CSRF handshake & session cookie persistence  │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 8 │ Accessibility, A11y  │ • Enforce WCAG 2.1 AA keyboard focus & ARIA live tags │
│         │ & Reduced Motion     │ • Validate static blueprint mode for reduced motion   │
│         │                      │ • Optimize bundle size (< 150 KB initial gzip)        │
├─────────┼──────────────────────┼───────────────────────────────────────────────────────┤
│ Phase 9 │ Automated Testing &  │ • Run Vitest unit & component test suite              │
│         │ Pre-Flight QA        │ • Run Playwright E2E test suite across all user roles │
│         │                      │ • Complete Master Frontend pre-flight review checklist│
└─────────┴──────────────────────┴───────────────────────────────────────────────────────┘
```

---

## 10. Pre-Implementation Governance Status

* **Status**: **IMPLEMENTATION ARCHITECTURE APPROVED & COMPLETE**.
* **Canonical Design**: **LOCKED & PRESERVED**.
* **Code State**: **ZERO CODE WRITTEN | ZERO PACKAGES INSTALLED**.
* **Next Step**: Awaiting explicit human authorization to begin **Phase 0 (Client Workspace Bootstrap)**.
