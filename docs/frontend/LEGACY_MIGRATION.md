# Life Link — Legacy Frontend Migration & Coexistence Plan
### Strangler Fig Strategy & Asset Transformation Matrix

> **Document Type**: Migration Architecture & Legacy Transformation Specification  
> **Status**: APPROVED MIGRATION PLAN  
> **Rule**: Zero destructive modifications to existing legacy assets during modernization.

---

## 1. Strangler Fig Coexistence Strategy

Life Link adopts the **Strangler Fig Pattern** for frontend modernization:
1. **Parallel Operation**: The legacy multi-page frontend (`static/*.html`) and its adapter routes in `backend/legacy/adapter_routes.py` remain **100% operational and untouched** throughout frontend development.
2. **Modern SPA Integration**: The modern React/Vite application is built in a dedicated client root directory (`client/`).
3. **Seamless Cutover**: Once the modern React application is fully built, tested, and verified across all roles, routing is cut over to the SPA, while legacy endpoints remain as backward-compatibility fallbacks.

---

## 2. Legacy Frontend Asset Inventory & Classification

```
┌────────────────────────────────────────────────────────────────────────┐
│                   LEGACY ASSET TRANSFORMATION MATRIX                   │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Legacy File         │ Modern Status    │ Action & Target Component     │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/index.html` │ ADAPT / REBUILD  │ Rebuilt as `StaffHUDPage` &   │
│ `static/js/dash..`  │                  │ `AdminDashboardPage` using    │
│                     │                  │ `CirculationRadialGauge.tsx`  │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/login.html` │ ADAPT / REBUILD  │ Rebuilt as `LoginPage.tsx`    │
│ `static/js/login..` │                  │ preserving the orbiting blood │
│                     │                  │ visual and role accents.      │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/donors.html`│ REBUILD          │ Rebuilt as `DonorsPage.tsx`   │
│ `static/js/donors..`│                  │ with `TanStack Table` & Zod.  │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/donor_..`   │ REBUILD          │ Rebuilt as `ScreeningPage.tsx`│
│ `static/js/donor_..`│                  │ with `VitalsTargetBand.tsx`.  │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/donations..`│ REBUILD          │ Rebuilt as `DonationsPage.tsx`│
│ `static/js/donat..` │                  │ with component splitter.      │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/stock.html` │ REBUILD          │ Rebuilt as `InventoryPage.tsx`│
│ `static/js/stock..` │                  │ with serialized units matrix. │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/requests..` │ REBUILD          │ Rebuilt as `RequisitionsPage` │
│ `static/js/requests`│                  │ with FIFO allocation visual.  │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/reports.html`│ REBUILD         │ Rebuilt as `ReportsPage.tsx`  │
│ `static/js/reports` │                  │ with `Recharts` SVG graphs.   │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `static/css/*.css`  │ PRESERVE / ADAPT │ Design tokens extracted into  │
│                     │                  │ `Tailwind CSS 4` variables.   │
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 3. Preservation Invariants

* **Do not delete `static/` files.**
* **Do not edit `static/js/*.js` or `static/css/*.css` in-place.**
* **Do not modify `backend/legacy/adapter_routes.py`.**
* Build the modern React codebase cleanly from the verified API specifications in `docs/frontend/API_CONTRACT.md`.
