# Life Link — Definitive Frontend UX & Product Blueprint
### Workflow-First Clinical Command & Logistics Operating System

> **Document Type**: Comprehensive UX Architecture & Information Design Specification  
> **Status**: APPROVED UX BLUEPRINT  
> **Core Directive**: Reject generic CRUD dashboards. Deliver a purpose-built, workflow-oriented clinical operations system.

---

## 1. The Core UX Problem: Why Conventional Dashboards Fail Clinical Operations

Conventional AI-generated SaaS dashboards follow an identical, low-utility formula:
$$\text{Sidebar} + \text{Topbar} + 4\text{ Generic Metric Cards} + \text{Massive Table} + \text{Arbitrary Charts}$$

In a blood bank and trauma transfusion network, this model creates dangerous operational friction:
* A **phlebotomist** screening a donor's blood pressure does not need to see hospital requisition trends; they need instant validation of systolic/diastolic qualification windows and cooldown timers.
* A **laboratory technician** confirming ABO blood groups and running 5-pathogen TTI tests needs high-speed batch input and fail-safe confirmation locks, not a high-level revenue chart.
* A **blood bank coordinator** handling emergency trauma requests needs deterministic FIFO unit matching, real-time shelf-life countdowns, and immediate dispatch vehicle assignment.

**Life Link replaces the passive CRUD dashboard with Contextual Task-Specific Workspaces.**

---

## 2. Information Architecture Alternatives Evaluated

We evaluated five distinct interface models to determine the optimal interaction architecture:

```
┌────────────────────────────────────────────────────────────────────────┐
│             INTERFACE ARCHITECTURE ALTERNATIVES EVALUATED              │
├─────────────────┬─────────────────────────────┬────────────────────────┤
│ Model Concept   │ Interaction Characteristics │ Verdict & Rationale    │
├─────────────────┼─────────────────────────────┼────────────────────────┤
│ Direction A:    │ Pure tabular grid with      │ Rejected: Too dense    │
│ Financial       │ keyboard macros and dense   │ for voluntary donors;  │
│ Trading Terminal│ monochrome data feeds       │ lacks visual narrative.│
├─────────────────┼─────────────────────────────┼────────────────────────┤
│ Direction B:    │ Map-centric view of cities, │ Rejected: Too abstract │
│ Spatial Network │ couriers, and hospital nodes│ for rapid lab testing  │
│ Map Only        │ with pin overlays           │ and donor vitals.      │
├─────────────────┼─────────────────────────────┼────────────────────────┤
│ Direction C:    │ Infinite zoomable canvas    │ Rejected: Unusable on  │
│ Node Canvas     │ connecting donors, units,   │ mobile/touch screens;  │
│ (Miro-style)    │ and requisitions visually   │ excessive cognitive load│
├─────────────────┼─────────────────────────────┼────────────────────────┤
│ Direction D:    │ Single chronological stream │ Rejected: Obscures     │
│ Linear Timeline │ of physical unit transitions│ multi-unit inventory   │
│ Stream          │ and event notifications     │ aggregation metrics.   │
├─────────────────┼─────────────────────────────┼────────────────────────┤
│ Direction E:    │ **Hybrid Contextual Task    │ **SELECTED**: Blends a │
│ Contextual Task │ Workspaces**: Global Command│ high-level Command HUD │
│ Workspaces      │ HUD + Focused Task States   │ with dedicated, focused│
│ (Hybrid Model)  │ with surrounding context    │ clinical stations.     │
└─────────────────┴─────────────────────────────┴────────────────────────┘
```

---

## 3. The Selected Architecture: Contextual Operational Workspaces

The Life Link interface adapts its layout, controls, and information density based on the user's active clinical mode:

```
                                  ┌──────────────────────────────────────────────┐
                                  │           GLOBAL COMMAND SHELL               │
                                  │  [Network Pill] [⌘K Search] [Alerts] [User] │
                                  └──────────────────────┬───────────────────────┘
                                                         │
                     ┌───────────────────────────────────┼───────────────────────────────────┐
                     ▼                                   ▼                                   ▼
          ┌─────────────────────┐             ┌─────────────────────┐             ┌─────────────────────┐
          │  1. COMMAND HUD     │             │ 2. CLINICAL STATIONS│             │ 3. LOGISTICS HUB    │
          ├─────────────────────┤             ├─────────────────────┤             ├─────────────────────┤
          │ • Live Circulation │             │ • Donor Screening   │             │ • Requisition Triage│
          │   Radial Gauge      │             │   Workspace (Vitals)│             │ • Deterministic FIFO│
          │ • Urgent Attention  │             │ • Intake & Component│             │   Allocation Stage  │
          │   Priority Stream   │             │   Splitting Stage   │             │ • Cold-Chain Return │
          │ • 7-Day Expiry Radar│             │ • TTI Lab Quarantine│             │   Assessment Panel  │
          │ • Hospital Demand   │             │   Release Gate      │             │ • Dispatch Terminal │
          └─────────────────────┘             └─────────────────────┘             └─────────────────────┘
```

---

## 4. Deep Breakdown of Core Clinical Workspace Modes

### Workspace 1: The Live Circulation Command HUD
* **Purpose**: Instant situational awareness for Administrators and On-Duty Coordinators.
* **Key Components**:
  1. **8-Group Circulation Radial**: Visualizes real-time unit availability across $A+, A-, B+, B-, AB+, AB-, O+, O-$ with dynamic health status bands:
     - 🟢 **Healthy** ($\ge 10$ units)
     - 🟡 **Normal** ($5\text{--}9$ units)
     - 🟠 **Low Supply** ($1\text{--}4$ units)
     - 🔴 **Critical Shortage** ($0$ units)
  2. **Urgent Attention Stream**: Pinned priority queue showing pending urgent requisitions and units expiring within 48 hours.
  3. **Operational Velocity Strip**: Real-time counter of Collections Today, Dispatches Today, and Discards.

---

### Workspace 2: Clinical Screening & Phlebotomy Station
* **Purpose**: Rapid, fail-safe donor health qualification.
* **Layout**: Split-view station:
  - **Left Pane (Donor Context)**: Previous donation history, longitudinal deferral history, cooldown status (Whole Blood 90d / Platelets 7d countdown).
  - **Right Pane (Active Vitals Input)**:
    - Systolic BP ($100\text{--}140\text{ mmHg}$) & Diastolic BP ($60\text{--}90\text{ mmHg}$)
    - Hemoglobin ($\ge 12.5\text{ g/dL}$)
    - Weight ($\ge 45.0\text{ kg}$), Pulse ($60\text{--}100\text{ bpm}$), Temperature ($36.0\text{--}37.5^\circ\text{C}$)
  - **Instant Qualification Radar**: As vitals are typed, a real-time clinical assessment engine displays:
    - 🟢 **Eligible**: All vitals within parameters.
    - 🔴 **Temporarily Ineligible / Deferral**: Highlights the exact out-of-bounds parameter with auto-populated clinical deferral duration.

---

### Workspace 3: Laboratory TTI Quarantine Release Gate
* **Purpose**: Strict 5-pathogen microbiological clearance before blood enters circulation.
* **Layout**: High-contrast batch verification table:
  - Donation ID, collection date, donor ABO, and 5 pathogen status toggles:
    - `HIV` (Negative / Positive)
    - `HBV` (Negative / Positive)
    - `HCV` (Negative / Positive)
    - `Syphilis` (Negative / Positive)
    - `Malaria` (Negative / Positive)
    - `Confirmatory ABO Group` (Must match donor ABO exactly)
  - **Safety Gate Behavior**:
    - If ALL 5 tests are Negative AND Confirmatory ABO matches: **"Release to Available"** button unlocks.
    - If ANY test is Positive: The interface illuminates in Ruby Red, locks release, and prompts **"Execute Discard & Permanent Donor Deferral"**.

---

### Workspace 4: Requisition Triage & Deterministic FIFO Stage
* **Purpose**: Hospital blood request matching without human favoritism or manual sorting errors.
* **Layout**: Two-stage execution view:
  - **Stage 1 (Triage Queue)**: Hospital requisitions ordered by Urgency (`Critical` $\to$ `High` $\to$ `Medium` $\to$ `Low`). Staff clicks **Approve** or **Reject** (requiring mandatory reason).
  - **Stage 2 (FIFO Allocation Visualizer)**: Clicking **"Allocate FIFO"** triggers the deterministic backend engine:
    - Visualizes the locked physical units (`UN-XXXX`) sorted strictly by `expiry_date ASC, unit_id ASC`.
    - Displays exact days-to-expiry for allocated units before final dispatch confirmation.

---

### Workspace 5: Cold-Chain Return Assessment Terminal
* **Purpose**: Verifies biological safety of blood units returned from hospital surgical suites.
* **Layout**: Step-by-step checklist inspector:
  - Step 1: Scan / Enter returned Unit Number (verifies unit is currently `Issued`).
  - Step 2: Elapsed Transit Time verification ($\le 30\text{ minutes}$).
  - Step 3: Temperature probe input ($1.0^\circ\text{C}\text{--}6.0^\circ\text{C}$ for PRBC).
  - Step 4: Physical seal integrity checkbox.
  - **Outcome**:
    - If compliance rules pass $\to$ **Restock to Available** (`Issued` $\to$ `Available`).
    - If compliance rules fail $\to$ **Discard Unit** (`Issued` $\to$ `Discarded` with reason `Cold Chain Breach`).

---

## 5. Mobile & Tablet Touch Strategy for Every Workspace

```
┌────────────────────────────────────────────────────────────────────────┐
│                    MOBILE TOUCH WORKSPACE STRATEGY                     │
├───────────────────────┬────────────────────────────────────────────────┤
│ Workspace             │ Mobile Representation (< 768px)                │
├───────────────────────┼────────────────────────────────────────────────┤
│ Command HUD           │ Vertical card stack; blood group circulation   │
│                       │ carousel with thumb-swipeable group cards.     │
├───────────────────────┼────────────────────────────────────────────────┤
│ Donor Screening       │ Single-column vertical form; numeric keypads   │
│                       │ for BP/Hb; sticky "Confirm Eligibility" bar.   │
├───────────────────────┼────────────────────────────────────────────────┤
│ Lab TTI Gate          │ Swipeable card per donation with tactile segmented│
│                       │ buttons for Pass/Fail per pathogen.            │
├───────────────────────┼────────────────────────────────────────────────┤
│ Requisition Triage    │ Urgency cards with swipe-to-approve and        │
│                       │ swipe-to-reject gesture sheets (Vaul Drawer).  │
├───────────────────────┼────────────────────────────────────────────────┤
│ FIFO Allocation       │ Visual parcel card showing allocated units with│
│                       │ prominent "Authorize Dispatch" thumb button.   │
├───────────────────────┼────────────────────────────────────────────────┤
│ Cold-Chain Return     │ Large tactile toggle switches for seal/temp    │
│                       │ inspection; camera barcode scan shortcut.      │
└───────────────────────┴────────────────────────────────────────────────┘
```
