# Life Link — Application Route Map & Navigation Tree

> **Document Type**: Client Route Architecture & Component Hierarchy Specification  
> **Status**: APPROVED ROUTE MAP  
> **Routing Engine**: React Router v7

---

## 1. Top-Level Route Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TOP-LEVEL ROUTE TREE                            │
├────────────────────────┬─────────────────────┬─────────────────────────┤
│ Route Path             │ Access Guard        │ Associated Page View    │
├────────────────────────┼─────────────────────┼─────────────────────────┤
│ /                      │ Public (All)        │ PublicLandingPage       │
│ /about                 │ Public (All)        │ AboutMissionPage        │
│ /eligibility           │ Public (All)        │ ClinicalEligibilityPage │
│ /hospitals             │ Public (All)        │ HospitalPartnershipPage │
│ /contact               │ Public (All)        │ EmergencyContactPage    │
│ /faq                   │ Public (All)        │ FAQKnowledgePage        │
│ /login                 │ Guest Only          │ LoginPage (Auth Stage)  │
│                        │                     │                         │
│ /admin/dashboard       │ Role: Admin         │ AdminDashboardPage      │
│ /admin/audit           │ Role: Admin         │ AuditLogExplorerPage    │
│ /admin/audit/:id       │ Role: Admin         │ AuditLogDetailPage      │
│ /admin/users           │ Role: Admin         │ UserDirectoryPage       │
│ /admin/reports         │ Role: Admin         │ ExecutiveAnalyticsPage  │
│ /admin/notifications   │ Role: Admin         │ BroadcastManagerPage    │
│                        │                     │                         │
│ /staff/dashboard       │ Role: Staff, Admin  │ StaffOperationsHUDPage  │
│ /staff/donors          │ Role: Staff, Admin  │ DonorsDirectoryPage     │
│ /staff/donors/:id      │ Role: Staff, Admin  │ DonorProfileDetailPage  │
│ /staff/screening       │ Role: Staff, Admin  │ HealthScreeningPage     │
│ /staff/donations       │ Role: Staff, Admin  │ DonationIntakePage      │
│ /staff/laboratory      │ Role: Staff, Admin  │ LabTTIGatePage          │
│ /staff/inventory       │ Role: Staff, Admin  │ PhysicalInventoryPage   │
│ /staff/units/:id       │ Role: Staff, Admin  │ SerializedUnitDetailPage│
│ /staff/requisitions    │ Role: Staff, Admin  │ RequisitionTriagePage   │
│ /staff/allocations/:id │ Role: Staff, Admin  │ FIFOExecutionPage       │
│ /staff/returns         │ Role: Staff, Admin  │ ColdChainInspectionPage │
│                        │                     │                         │
│ /hospital/dashboard    │ Role: Hospital      │ HospitalDashboardPage   │
│ /hospital/requests     │ Role: Hospital      │ HospitalOrderQueuePage  │
│ /hospital/requests/new │ Role: Hospital      │ SubmitRequisitionPage   │
│ /hospital/requests/:id │ Role: Hospital      │ LiveRequisitionTrackPage│
│ /hospital/inventory    │ Role: Hospital      │ CentralStockViewPage    │
│                        │                     │                         │
│ /account/profile       │ Authenticated (All) │ UserProfilePage         │
│ /account/settings      │ Authenticated (All) │ AccountSecurityPage     │
│ /account/notifications │ Authenticated (All) │ NotificationCenterPage  │
│                        │                     │                         │
│ /403                   │ Public (All)        │ AccessForbiddenPage     │
│ *                      │ Public (All)        │ NotFoundPage (404)      │
└────────────────────────┴─────────────────────┴─────────────────────────┘
```

---

## 2. Dynamic Parameters & Query Strings

1. `/staff/donors/:id`: Numeric donor ID. Fetches `GET /api/v1/donors/<id>` and history `GET /api/v1/donors/<id>/history`.
2. `/staff/units/:id`: Numeric unit ID. Fetches `GET /api/v1/units/<id>`.
3. `/staff/allocations/:id`: Numeric request ID. Opens the deterministic FIFO allocation execution terminal for that requisition.
4. `/hospital/requests/:id`: Numeric request ID. Fetches real-time status and allocated unit parcel barcodes.
5. `/admin/audit/:id`: Numeric audit log ID. Fetches detailed actor metadata, IP, user-agent, and before/after state diff.
