# Life Link — Role Workflows & Clinical Task Guides

> **Document Type**: Role-Based User Journey & Clinical Workflow Specification  
> **Status**: APPROVED WORKFLOW SPECIFICATION  
> **Roles**: Administrator (`Admin`), Staff Member (`Staff`), Hospital Liaison (`Hospital`)

---

## 1. Staff Clinical Workflows

### Workflow 1.1: Donor Registration, Vitals Screening & Deferral
1. Staff navigates to `/staff/donors` and clicks **"Register Donor"**.
2. Submits donor demographics (Name, Age 18–65, Gender, Blood Group, Phone, Voluntary/Replacement).
3. Transitions to `/staff/screening` to record physiological vitals:
   - Systolic BP: $100\text{--}140\text{ mmHg}$
   - Diastolic BP: $60\text{--}90\text{ mmHg}$
   - Hemoglobin: $\ge 12.5\text{ g/dL}$
   - Weight: $\ge 45.0\text{ kg}$
   - Pulse: $60\text{--}100\text{ bpm}$, Temperature: $36.0\text{--}37.5^\circ\text{C}$
4. **Assessment**:
   - If qualified $\to$ `Eligible` status recorded.
   - If out-of-range $\to$ `Temporarily Ineligible` recorded with automated cooldown deferral.

---

### Workflow 1.2: Donation Collection & Component Generation
1. Staff selects eligible donor at `/staff/donations`.
2. Backend enforces cooldown rules:
   - Whole Blood: $\ge 90\text{ days}$ since last donation.
   - Platelets: $\ge 7\text{ days}$ since last donation.
3. Submits intake: Whole Blood collection ($450\text{ mL}$).
4. Backend atomically generates serialized child units in `Quarantined` status (e.g. PRBC, FFP, Platelets) and synchronizes `inventory_cache.quarantined_units`.

---

### Workflow 1.3: Mandatory Laboratory TTI Testing Gate
1. Staff enters `/staff/laboratory` and opens the pending donation.
2. Enters test results for all 5 mandatory pathogens + Confirmatory ABO:
   - `HIV Status` (Negative / Positive)
   - `HBV Status` (Negative / Positive)
   - `HCV Status` (Negative / Positive)
   - `Syphilis Status` (Negative / Positive)
   - `Malaria Status` (Negative / Positive)
   - `Confirmatory Blood Group` (Matches donation blood group)
3. **Execution**:
   - If ALL Negative & ABO Match: Overall TTI `Passed` $\to$ Child units released from `Quarantined` $\to$ `Available` (Cache: `quarantined -N`, `available +N`).
   - If ANY Positive: Overall TTI `Failed` $\to$ Child units transitioned from `Quarantined` $\to$ `Discarded` (Cache: `quarantined -N`), and donor is permanently deferred.

---

### Workflow 1.4: Requisition Triage, Deterministic FIFO Allocation & Dispatch
1. Staff navigates to `/staff/requisitions` to inspect incoming hospital requests.
2. Staff clicks **Approve** (or **Reject** with mandatory clinical reason).
3. On approved request, staff clicks **"Execute FIFO Allocation"** (`/staff/allocations/:id`).
4. Backend locks `blood_requests` row (`FOR UPDATE`) and selects oldest-expiry available units (`ORDER BY expiry_date ASC, unit_id ASC FOR UPDATE`).
5. Units transition from `Available` $\to$ `Reserved` (Cache: `available -N`, `reserved +N`).
6. Staff records courier details and clicks **"Dispatch"**:
   - Units transition from `Reserved` $\to$ `Issued` (Cache: `reserved -N`).
   - Requisition transitions to `Dispatched`.

---

### Workflow 1.5: Cold-Chain Return Assessment
1. Staff inspects returned blood unit at `/staff/returns`.
2. Enters compliance checklist:
   - Transit duration $\le 30\text{ minutes}$
   - PRBC temperature between $1.0^\circ\text{C}$ and $6.0^\circ\text{C}$
   - Security seal intact and unopened
3. **Outcome**:
   - If compliant: Unit restocked from `Issued` $\to$ `Available` (Cache: `available +1`).
   - If breached: Unit discarded from `Issued` $\to$ `Discarded` with reason `Cold Chain Breach`.

---

## 2. Hospital Workflows

### Workflow 2.1: Submitting Blood Requisition
1. Hospital liaison enters `/hospital/requests/new`.
2. Selects Blood Group, Component Type (PRBC, Platelets, FFP), Quantity of Units, and Urgency Level (`Low`, `Medium`, `High`, `Critical`).
3. Backend binds the request server-side to the user's `hospital_id` and creates requisition in `Pending` status.

---

### Workflow 2.2: Real-Time Order Tracking
1. Hospital tracks order at `/hospital/requests/:id`.
2. Progress tracker displays real-time stage: `Requested` $\to$ `Triaged` $\to$ `Allocated` $\to$ `Dispatched` $\to$ `Delivered`.
3. Displays assigned serialized unit barcodes and courier tracking numbers upon dispatch.

---

## 3. Administrator Workflows

### Workflow 3.1: Immutable Audit Trail Exploration
1. Admin enters `/admin/audit`.
2. Filters logs by actor `user_id`, `action` (`REQUISITION_ALLOCATED`, `TTI_TEST_RECORDED`, etc.), `entity_type`, or date range.
3. Clicks log entry to view exact IP address, user-agent, and visual JSON before/after state diff.

---

### Workflow 3.2: Cache Reconciliation & System Reports
1. Admin enters `/admin/reports`.
2. Compares physical `blood_units` table counts against derived `inventory_cache` counters.
3. Clicks **"Reconcile Cache"** (`POST /api/v1/inventory/reconcile`) to trigger administrative recount.
