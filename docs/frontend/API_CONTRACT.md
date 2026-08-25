# Life Link — Canonical API Contract Specification
### Verified Backend Endpoints, Payloads, Responses & Error Envelopes

> **Document Type**: Exhaustive API Contract & Integration Reference  
> **Status**: [VERIFIED] AGAINST FLASK BACKEND CODEBASE (Phases 1–5 Frozen)  
> **Base URL**: `/api/v1`

---

## 1. Global Envelope Standards

### A. Paginated Success Response
All list endpoints return a standard pagination envelope:
```json
{
  "items": [ /* array of resource objects */ ],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total_items": 42,
    "total_pages": 3,
    "has_next": true,
    "has_prev": false
  }
}
```

### B. Standard Domain Error Envelope
All errors return a uniform envelope with HTTP status codes ($400, 401, 403, 404, 409, 500$):
```json
{
  "error": "Human-readable error description",
  "code": "VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | INSUFFICIENT_STOCK | DONOR_INELIGIBLE | QUARANTINE_VIOLATION | COLD_CHAIN_BREACH",
  "details": {
    "field_name": "Specific failure reason"
  }
}
```

---

## 2. Module 1: IAM & Authentication (`/api/v1/auth/`)

| Method | Endpoint | Allowed Roles | Request Body / Params | [VERIFIED] Response Payload |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Public | `{"email", "password", "role" (optional)}` | `{"message", "user": {"id", "name", "email", "role", "hospital_id"}, "csrf_token"}` |
| `POST` | `/api/v1/auth/logout` | Public | None | `{"message": "Logged out successfully"}` |
| `GET` | `/api/v1/auth/me` | Authenticated | None | `{"user": {"id", "name", "email", "role", "hospital_id"}}` |
| `GET` | `/api/v1/auth/csrf` | Public | None | `{"csrf_token": "..."}` |
| `GET` | `/api/v1/auth/profile` | Authenticated | None | `{"profile": {"id", "name", "email", "role", "hospital_id", "contact_number", "facility_name", "location"}}` |
| `PUT` | `/api/v1/auth/profile` | Authenticated | `{"name", "contact_number"}` | `{"message", "profile": {...}}` |
| `POST` | `/api/v1/auth/change-password` | Authenticated | `{"current_password", "new_password"}` | `{"message": "Password changed successfully"}` |

---

## 3. Module 2: Donor Management (`/api/v1/donors/`)

| Method | Endpoint | Allowed Roles | Request Body / Params | [VERIFIED] Response Payload |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/donors/` | Admin, Staff | `?search=&blood_group=&is_active=&page=&page_size=` | Paginated donor list |
| `POST` | `/api/v1/donors/` | Admin, Staff | `{"name", "age", "gender", "blood_group", "phone", "email", "address", "city", "donor_type"}` | `{"message", "donor": {...}}` |
| `GET` | `/api/v1/donors/<id>` | Admin, Staff | None | `{"donor": {"donor_id", "name", "blood_group", "eligibility_status", ...}}` |
| `PUT` | `/api/v1/donors/<id>` | Admin, Staff | Demographic updates | `{"message", "donor": {...}}` |
| `DELETE`| `/api/v1/donors/<id>`| Admin | None | `{"message": "Donor deactivated successfully"}` |
| `POST` | `/api/v1/donors/<id>/screenings` | Admin, Staff | `{"screening_date", "systolic_bp", "diastolic_bp", "hemoglobin_g_dl", "weight_kg", "pulse_bpm", "temperature_c", "remarks"}` | `{"message", "screening": {"health_id", "eligibility_status", ...}}` |
| `GET` | `/api/v1/donors/<id>/screenings` | Admin, Staff | None | `{"screenings": [...]}` |
| `POST` | `/api/v1/donors/<id>/deferrals` | Admin, Staff | `{"deferral_type", "reason", "start_date", "end_date"}` | `{"message", "deferral": {...}}` |
| `GET` | `/api/v1/donors/<id>/deferrals` | Admin, Staff | None | `{"deferrals": [...]}` |
| `GET` | `/api/v1/donors/<id>/history` | Admin, Staff | None | `{"history": {"donor", "screenings", "deferrals", "donations"}}` |

---

## 4. Module 3: Inventory, Donations & Physical Units (`/api/v1/`)

| Method | Endpoint | Allowed Roles | Request Body / Params | [VERIFIED] Response Payload |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/inventory/summary` | Admin, Staff, Hospital | `?bank_id=&blood_group=&component_type=` | `{"summary": [{"bank_id", "blood_group", "component_type", "available_units", "reserved_units", "quarantined_units"}]}` |
| `POST` | `/api/v1/inventory/reconcile` | Admin | `?bank_id=` | `{"message": "Inventory cache successfully reconciled from physical units"}` |
| `POST` | `/api/v1/donations/` | Admin, Staff | `{"donor_id", "bank_id", "donation_date", "collection_type", "volume_ml", "screening_id", "derived_components"}` | `{"message", "donation": {...}, "units_created": [...]}` |
| `GET` | `/api/v1/donations/` | Admin, Staff | `?donor_id=&blood_group=&bank_id=&start_date=&end_date=&page=&page_size=` | Paginated donations list |
| `GET` | `/api/v1/donations/<id>` | Admin, Staff | None | `{"donation": {...}}` |
| `GET` | `/api/v1/units/` | Admin, Staff | `?bank_id=&blood_group=&component_type=&status=&is_active=&page=&page_size=` | Paginated blood units list |
| `GET` | `/api/v1/units/<id>` | Admin, Staff | None | `{"unit": {"unit_id", "unit_number", "status", "expiry_date", ...}}` |

---

## 5. Module 4: Laboratory TTI Gate (`/api/v1/lab/`)

| Method | Endpoint | Allowed Roles | Request Body / Params | [VERIFIED] Response Payload |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/lab/tests` | Admin, Staff | `{"donation_id", "hiv_status", "hbv_status", "hcv_status", "syphilis_status", "malaria_status", "confirmatory_blood_group", "remarks"}` | `{"message", "lab_test": {...}, "quarantine_action": "Released" \| "Discarded"}` |
| `GET` | `/api/v1/lab/tests/<id>` | Admin, Staff | None | `{"lab_test": {...}}` |
| `GET` | `/api/v1/lab/donations/<id>/test` | Admin, Staff | None | `{"lab_test": {...}}` |

---

## 6. Module 5: Requisitions, FIFO Allocation & Returns (`/api/v1/`)

| Method | Endpoint | Allowed Roles | Request Body / Params | [VERIFIED] Response Payload |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/requests/` | Admin, Staff, Hospital | `{"hospital_id", "blood_group", "component_type", "quantity_units", "urgency_level"}` | `{"message", "request": {"request_id", "status": "Pending", ...}}` |
| `GET` | `/api/v1/requests/` | Admin, Staff, Hospital | `?hospital_id=&status=&blood_group=&urgency_level=&page=&page_size=` | Paginated requisitions list (hospital-scoped for Hospital role) |
| `GET` | `/api/v1/requests/<id>` | Admin, Staff, Hospital | None | `{"request": {...}}` |
| `POST` | `/api/v1/requests/<id>/triage` | Admin, Staff | `{"action": "approve" \| "reject", "reason"}` | `{"message", "request": {...}}` |
| `POST` | `/api/v1/requests/<id>/cancel` | Admin, Staff, Hospital | None | `{"message", "request": {...}}` |
| `POST` | `/api/v1/allocations/requests/<id>/allocate` | Admin, Staff | None | `{"message", "allocated_units": [...], "request": {"status": "Allocated"}}` |
| `POST` | `/api/v1/allocations/requests/<id>/dispatch` | Admin, Staff | `{"courier_name", "tracking_number", "notes"}` | `{"message", "request": {"status": "Dispatched"}, "dispatched_units": [...]}` |
| `POST` | `/api/v1/allocations/returns/evaluate` | Admin, Staff | `{"unit_id", "seal_intact", "opened", "temperature_c", "transit_minutes", "inspection_notes"}` | `{"message", "outcome": "Restocked" \| "Discarded", "unit": {...}}` |
| `GET` | `/api/v1/allocations/requests/<id>` | Admin, Staff, Hospital | None | `{"request", "allocations": [...]}` |

---

## 7. Module 6: Operations, Audit, Notifications & Reports (`/api/v1/`)

| Method | Endpoint | Allowed Roles | Request Body / Params | [VERIFIED] Response Payload |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/audit/` | Admin, Staff | `?user_id=&action=&entity_type=&entity_id=&start_date=&end_date=&page=&page_size=` | Paginated immutable audit trail list |
| `GET` | `/api/v1/audit/<id>` | Admin, Staff | None | `{"audit_log": {...}}` |
| `GET` | `/api/v1/notifications/` | Admin, Staff, Hospital | `?is_read=&page=&page_size=` | Paginated notifications scoped to user |
| `GET` | `/api/v1/notifications/unread-count` | Admin, Staff, Hospital | None | `{"unread_count": 3}` |
| `POST` | `/api/v1/notifications/<id>/read` | Admin, Staff, Hospital | None | `{"message": "Notification marked as read", "result": {"notification_id", "is_read": true}}` |
| `POST` | `/api/v1/notifications/read-all` | Admin, Staff, Hospital | None | `{"message": "...", "marked_count": 3}` |
| `POST` | `/api/v1/notifications/` | Admin, Staff | `{"scope", "title", "message", "target_role", "hospital_id", "target_user_id"}` | `{"message", "notification": {...}}` |
| `GET` | `/api/v1/reports/inventory` | Admin, Staff, Hospital | `?bank_id=` | `{"inventory_report": {"total_available", "total_reserved", "total_quarantined", "breakdown", "expiring_soon_7d", "discard_reasons"}}` |
| `GET` | `/api/v1/reports/donors` | Admin, Staff | None | `{"donor_report": {"donor_counts": {"total", "active", "inactive"}, "active_deferrals", "donations"}}` |
| `GET` | `/api/v1/reports/requisitions` | Admin, Staff, Hospital | `?hospital_id=` | `{"requisition_report": {"status_breakdown", "urgency_breakdown"}}` |
| `GET` | `/api/v1/reports/dashboard` | Admin, Staff, Hospital | `?bank_id=` | Role-tailored dashboard summary |
