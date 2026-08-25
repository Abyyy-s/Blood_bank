# Life Link (Blood Bank Management System) — Comprehensive Technical Audit Report

> **Target Baseline**: `master` branch  
> **Environment**: Fedora Linux | Python 3.14.7 | MariaDB 11.8.8 | Project-Local `.venv`  
> **Mode**: Read-Only Audit & Architectural Analysis (No source code or database modifications)

---

## 1. Executive Summary

A comprehensive, read-only technical audit was conducted on the **Life Link Blood Bank Management System** on the current `master` branch. The system currently functions as a monolithic Flask application with raw SQL database access and static multi-page frontend views. While core workflows (donor registration, health screening, stock tracking, and request fulfillment) are operational in basic scenarios, the system contains several **critical architectural, security, data integrity, and functional vulnerabilities** that must be resolved before proceeding with feature development or UI/UX redesigns.

### Key Audit Highlights:
1. **Critical Authentication & Authorization Deficits**: Mutation endpoints (e.g., deleting donors, hospitals, blood banks, creating donations) lack server-side role checks. A user logged in as a "Hospital" can delete or modify donors, banks, and hospitals. Furthermore, static HTML pages are served without backend session enforcement, relying entirely on client-side JS redirects.
2. **Broken Out-of-the-Box Hospital Workflow**: The default database seed script inserts the default Hospital user with `hospital_id = NULL`. Consequently, hospital request creation fails with `HTTP 400: "Hospital account has no linked hospital"`, and request filtering fails, exposing requests across all hospitals.
3. **Database Concurrency & Inventory Race Conditions**: Stock fulfillment (`PUT /requests/<id>`) calculates stock and allocates units across multiple rows without row locks (`SELECT ... FOR UPDATE`) or atomic database transactions, risking negative stock and overselling under concurrent load.
4. **Data Loss on Donor Edits**: The donor edit modal in the frontend omits the `address` field and hardcodes `address: ''`, inadvertently wiping out the donor's address in MariaDB on every save.
5. **Dead Code & Legacy Artifacts**: Multiple abandoned files exist in the repository (e.g., `requests.js` containing buggy `PUT` cancellation logic superseded by `requests_new.js`, `new.html`, `sidebar_layout.html`, duplicate stylesheets, and scripts with hardcoded database root credentials).
6. **Dependency Bloat**: `requirements.txt` was encoded in UTF-16LE and contained 20+ heavy unused packages (`fastapi`, `uvicorn`, `scikit-learn`, `pydantic`, `lxml`, `scipy`, `numpy`) while omitting required dependencies like `python-dotenv`.

---

## 2. Current Architecture

### 2.1 System Architecture Flow

```mermaid
graph TD
    subgraph Client ["Frontend Tier (Browser / Multi-Page App)"]
        UI_Pages["Static HTML Pages\n(index, donors, stock, requests, etc.)"]
        UI_JS["Vanilla JavaScript Modules\n(dashboard.js, requests_new.js, auth.js, etc.)"]
        Auth_JS["Client Auth Interceptor\n(auth.js: checkAuth & session-aware fetch)"]
        UI_Pages --> UI_JS
        UI_JS --> Auth_JS
    end

    subgraph Server ["Backend Tier (Flask Monolith - app.py)"]
        BeforeReq["@app.before_request\n(protect_routes: session check & redirect)"]
        StaticServe["send_from_directory('static', ...)"]
        API_Routes["REST-like API Endpoints\n(/login, /donors, /stock, /requests, etc.)"]
        StartupInit["app.app_context()\ninit_db(): DDL migrations & user seeding"]
        
        Auth_JS -->|HTTP / Cookies| BeforeReq
        BeforeReq --> StaticServe
        BeforeReq --> API_Routes
    end

    subgraph Data ["Data Tier (MariaDB 11.8)"]
        DB_Driver["flask_mysqldb & mysqlclient\n(DictCursor, Raw SQL queries)"]
        Tables["blood_bank_db (10 Tables)\nusers, donor, donor_health, donation,\nblood_stock, blood_request, allocation, hospital, notification"]
        
        API_Routes --> DB_Driver
        StartupInit --> DB_Driver
        DB_Driver --> Tables
    end
```

### 2.2 Architectural Components & Characteristics

* **Application Entry Point**: Single monolithic file [`app.py`](file:///home/abyyy/Projects/Blood_bank/app.py) (915 lines) containing initialization, route handlers, error handlers, static file serving, and dynamic database DDL migrations.
* **Flask Configuration**: Loaded via `python-dotenv` from `.env` (`MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB`, `FLASK_SECRET_KEY`).
* **Route Organization**: All 35 route endpoints are defined in global scope in `app.py` without Flask Blueprints.
* **Database Access Pattern**: Raw SQL strings passed to `mysql.connection.cursor(DictCursor)` with manual `commit()` and `close()`. No ORM or Repository layer is used.
* **Frontend Architecture**: Multi-Page Vanilla HTML5/CSS3/ES6 JavaScript application. Pages fetch data via `fetch()` and dynamically mutate the DOM. No build step or bundler.
* **Error Handling**: Global `@app.errorhandler(404)` and `@app.errorhandler(500)` combined with route-level `try...except` blocks that return JSON stack traces via `traceback.format_exc()`.

---

## 3. Backend Inventory

| HTTP Method | Route / Path | Authentication | Role Requirement | Purpose | Database Operation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | None | Public | Serves loader view (`loading.html`) | None |
| `GET` | `/login` | None | Public | Serves login page (`login.html`) | None |
| `POST` | `/login` | None | Public | Authenticates credentials & sets session | `SELECT users`, `UPDATE users.last_login` |
| `GET` | `/logout` | Any | Any | Clears session cookie, redirects to `/login` | None |
| `GET` | `/admin-dashboard` | Session | Admin | Serves `index.html` for Admin | None |
| `GET` | `/staff-dashboard` | Session | Staff | Serves `index.html` for Staff | None |
| `GET` | `/hospital-dashboard` | Session | Hospital | Serves `requests.html` for Hospital | None |
| `GET` | `/api/me` | Session | Any | Returns active user session info | None |
| `GET` | `/api/profile` | Session | Any | Returns full profile info with hospital join | `SELECT users`, `SELECT hospital` |
| `PUT` | `/api/profile/update` | Session | Any | Updates user full name & contact number | `UPDATE users` |
| `POST` | `/api/profile/change-password` | Session | Any | Verifies current pwd, updates hashed password | `SELECT users.password`, `UPDATE users.password` |
| `PUT` | `/api/profile/notification-preferences` | Session | Any | Mock endpoint (acknowledges preferences) | None (No persistence) |
| `GET` | `/dashboard` | Session | Any | Returns aggregated system stats & stock summary | `COUNT(donor)`, `COUNT(donation)`, `SUM(blood_stock)`, `COUNT(blood_request)` |
| `GET` | `/donors` | Session | Unrestricted | Lists all registered donors | `SELECT * FROM donor` |
| `POST` | `/donors` | Session | Unrestricted ⚠️ | Registers a new blood donor | `INSERT INTO donor` |
| `GET` | `/donors/<int:donor_id>` | Session | Unrestricted | Fetches single donor details by ID | `SELECT * FROM donor WHERE donor_id=%s` |
| `PUT` | `/donors/<int:donor_id>` | Session | Unrestricted ⚠️ | Updates donor details | `UPDATE donor WHERE donor_id=%s` |
| `DELETE` | `/donors/<int:donor_id>` | Session | Unrestricted ⚠️ | Deletes donor record | `DELETE FROM donor WHERE donor_id=%s` |
| `GET` | `/blood_banks` | Session | Any | Lists all blood bank facilities | `SELECT * FROM blood_bank` |
| `POST` | `/blood_banks` | Session | Unrestricted ⚠️ | Adds a new blood bank facility | `INSERT INTO blood_bank` |
| `DELETE` | `/blood_banks/<int:bank_id>` | Session | Unrestricted ⚠️ | Deletes blood bank facility | `DELETE FROM blood_bank WHERE bank_id=%s` |
| `GET` | `/hospitals` | Session | Any | Lists all registered hospitals | `SELECT * FROM hospital` |
| `POST` | `/hospitals` | Session | Unrestricted ⚠️ | Adds a new hospital | `INSERT INTO hospital` |
| `DELETE` | `/hospitals/<int:hospital_id>` | Session | Unrestricted ⚠️ | Deletes a hospital | `DELETE FROM hospital WHERE hospital_id=%s` |
| `GET` | `/donations` | Session | Unrestricted | Lists donation history with joins | `SELECT donation JOIN donor JOIN blood_bank` |
| `POST` | `/donations` | Session | Unrestricted ⚠️ | Records donation & upserts blood stock | `INSERT INTO donation`, `INSERT INTO blood_stock ON DUPLICATE KEY UPDATE` |
| `GET` | `/donor_health` | Session | Unrestricted | Lists all health screening records | `SELECT donor_health JOIN donor` |
| `POST` | `/donor_health` | Session | Unrestricted ⚠️ | Records a health screening outcome | `INSERT INTO donor_health` |
| `GET` | `/stock` | Session | Any | Queries stock with filter params | `SELECT blood_stock JOIN blood_bank` |
| `GET` | `/notifications` | Session | Role-filtered | Lists notifications by role and hospital ID | `SELECT * FROM notification` |
| `POST` | `/notifications/<int:id>/read` | Session | Unrestricted ⚠️ | Marks notification as read | `UPDATE notification SET is_read=TRUE` |
| `GET` | `/requests` | Session | Role-filtered | Lists blood requests (filtered for Hospital) | `SELECT blood_request JOIN hospital` |
| `POST` | `/requests` | Session | Role-aware | Submits new blood request & alerts staff | `INSERT INTO blood_request`, `INSERT INTO notification` |
| `DELETE` | `/requests/<int:request_id>` | Session | Ownership/Role | Cancels pending request | `DELETE FROM blood_request` |
| `PUT` | `/requests/<int:request_id>` | Session | Staff / Admin | Fulfills/Rejects/Resets request & stock | `UPDATE blood_request`, `UPDATE blood_stock`, `INSERT/DELETE allocation` |

---

## 4. Frontend Inventory

| HTML Page | Primary JavaScript | Core API Endpoints Called | Purpose & Target Roles | Issues / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `loading.html` | Inline script | None (auto-redirects to `/login`) | Initial entry point splash | Redundant 2s artificial delay |
| `login.html` | `login-motion.js`, Inline | `POST /login` | Portal authentication | Custom motion engine; client validation |
| `index.html` | `dashboard.js`, `app-shell.js` | `GET /dashboard`, `GET /requests` | Main operational dashboard (Admin/Staff) | Polling interval 30s; healthy stock threshold differs from backend |
| `donors.html` | `donors.js`, `app-shell.js` | `GET/POST/PUT/DELETE /donors` | Donor directory and registration | Edit modal drops `address` field |
| `donor_health.html` | `donor_health.js`, `app-shell.js` | `GET /donors`, `GET/POST /donor_health` | Clinical screening workflow | Client parses vitals |
| `donations.html` | `donations.js`, `app-shell.js` | `GET /donors`, `GET /donor_health`, `GET /blood_banks`, `GET/POST /donations` | Donation intake & stock integration | Enforces screening selection on client |
| `stock.html` | `stock.js`, `app-shell.js` | `GET /blood_banks`, `GET /stock` | Live blood inventory table with sorting | Client-side sorting; polling 30s |
| `requests.html` | `requests_new.js`, `app-shell.js` | `GET /api/me`, `GET /hospitals`, `GET/POST/PUT/DELETE /requests` | Hospital request triage & fulfillment | Loads `requests_new.js`; superseded dead `requests.js` |
| `hospitals.html` | `hospitals.js`, `app-shell.js` | `GET/POST/DELETE /hospitals` | Hospital facility directory (Admin) | Deletion lacks FK pre-check |
| `notifications.html`| `notifications.js`, `app-shell.js`| `GET /notifications`, `POST /notifications/<id>/read` | Notification inbox & badges | Polling 60s; direct deep-links |
| `reports.html` | `reports.js`, `app-shell.js` | Fetches all 7 GET endpoints | Operational metrics & CSV export | High client load fetching full tables |
| `profile.html` | `profile.js`, `app-shell.js` | `GET /api/profile` | Read-only account overview | Role-aware presentation |
| `settings.html` | `settings.js`, `app-shell.js` | `GET /api/profile`, `PUT /api/profile/update`, `POST .../change-password` | Account & preferences management | Preferences stored in `localStorage` |
| `new.html` | None | None | Abandoned UI mockup | Dead file (contains John Doe profile) |
| `sidebar_layout.html`| `sidebar.js`, `dashboard.js` | `GET /dashboard`, `GET /requests` | Abandoned layout prototype | Dead file (broken table IDs) |

---

## 5. Database Architecture

### 5.1 Schema Relationship Diagram

```mermaid
erDiagram
    HOSPITAL ||--o{ USERS : "employs / links to"
    HOSPITAL ||--o{ BLOOD_REQUEST : "submits"
    HOSPITAL ||--o{ NOTIFICATION : "receives"
    
    DONOR ||--o{ DONOR_HEALTH : "undergoes"
    DONOR ||--o{ DONATION : "provides"
    
    DONOR_HEALTH ||--o{ DONATION : "qualifies"
    
    BLOOD_BANK ||--o{ DONATION : "receives at"
    BLOOD_BANK ||--o{ BLOOD_STOCK : "stores"
    
    BLOOD_REQUEST ||--o{ BLOOD_REQUEST_STOCK_ALLOCATION : "allocates from"
    BLOOD_STOCK ||--o{ BLOOD_REQUEST_STOCK_ALLOCATION : "deducted via"

    USERS {
        int id PK
        string name
        string email UK
        string password
        enum role
        int hospital_id FK
        string contact_number
        datetime last_login
    }

    DONOR {
        int donor_id PK
        string name
        int age
        enum gender
        string blood_group
        string phone
        string email
        text address
        string city
        boolean is_active
        string donor_type
    }

    DONOR_HEALTH {
        int health_id PK
        int donor_id FK
        decimal hemoglobin_level
        date screening_date
        string bp
        decimal weight
        string disease_detected
        enum eligibility_status
    }

    DONATION {
        int donation_id PK
        int donor_id FK
        string blood_group
        int bank_id FK
        int screening_id FK
        date donation_date
        string component_type
        int quantity_units
        date expiry_date
    }

    BLOOD_STOCK {
        int stock_id PK
        int bank_id FK
        string blood_group
        string component_type
        date expiry_date
        int quantity_units
        string status
    }

    BLOOD_REQUEST {
        int request_id PK
        int hospital_id FK
        string blood_group
        string component_type
        enum urgency_level
        int quantity_units
        string status
        date request_date
    }

    BLOOD_REQUEST_STOCK_ALLOCATION {
        int allocation_id PK
        int request_id FK
        int stock_id FK
        int quantity_units
    }
```

### 5.2 Schema Analysis & Inconsistencies

1. **Unique Constraint vs Expiry Dates in `blood_stock`**:
   `blood_stock` has `UNIQUE KEY uq_stock (bank_id, blood_group, component_type)`. This groups inventory by facility, blood group, and component. However, the table also contains an `expiry_date` column. When `POST /donations` upserts into `blood_stock`, it aggregates `quantity_units` but leaves the existing `expiry_date` unchanged. As a result, unit batches with distinct expiration dates cannot be accurately tracked.
2. **Missing `hospital_id` in Default Seed Data**:
   `database_schema.sql` (Line 134) inserts `'Hospital User','hospital@lifelink.com','...','Hospital'` without `hospital_id`. This orphans the default hospital user account and breaks request submission immediately after clean setup.
3. **Hard Foreign Key Cascades vs Deletions**:
   - `donor_health` cascades on donor deletion (`ON DELETE CASCADE`), but `donation` does NOT. Deleting a donor who has recorded donations throws MariaDB error `1451 (foreign key violation)`.
   - `blood_bank` deletion is blocked if stock or donations reference it.
   - `hospital` deletion is blocked if requests reference it.
4. **Historical Migration Scripts**:
   `scripts/database/complete_database_fix.sql`, `fix_blood_stock.sql`, `fix_donation_constraint.sql`, and `fix_gender_column.sql` represent ad-hoc patches applied during previous iterations. Some fixes (e.g. `component_type` in `blood_stock`) were partially brought into `init_db()`, while others (e.g. making `screening_id` nullable) were omitted from `database_schema.sql`.

---

## 6. Major Workflow Analysis

### 6.1 Authentication & Session Lifecycle
```
[User Form POST /login]
       ↓
Check email + role in `users`
       ↓
Verify hash (werkzeug.security)
       ↓
Update `last_login` timestamp
       ↓
Set Flask session["user"] (client cookie)
       ↓
Subsequent requests verified via `@app.before_request`
```
*Weakness*: Static files (`/static/*.html`) bypass `@app.before_request`, allowing unauthorized direct access to HTML views.

### 6.2 Donation & Stock Intake Lifecycle
```
[Staff Form POST /donations]
       ↓
Validate donor existence & blood group
       ↓
Calculate expiry date (Component offset: Whole Blood 35d, RBC 42d, Platelets 5d, Plasma 365d)
       ↓
INSERT INTO `donation` (linking donor_id, bank_id, screening_id)
       ↓
INSERT INTO `blood_stock` ON DUPLICATE KEY UPDATE quantity_units = quantity_units + VALUES(quantity_units)
       ↓
Calculate stock status: <=0 'Out of Stock', <=5 'Low', >5 'Available'
```
*Weakness*: If multiple donation events occur for the same bank/group/component, the expiry date on the stock row reflects only the first inserted donation batch.

### 6.3 Request Triage, Allocation & Reset Lifecycle
```
[Hospital POST /requests]
       ↓
Check total available stock across banks for group & component
       ↓
INSERT INTO `blood_request` (status='Pending')
       ↓
Create notifications for Staff, Admin, and Hospital
       ↓
[Staff PUT /requests/<id> status='Fulfilled']
       ↓
SELECT stock_id, quantity_units FROM `blood_stock` WHERE quantity_units > 0 ORDER BY quantity_units ASC
       ↓
Loop rows, deduct quantity, and INSERT INTO `blood_request_stock_allocation`
       ↓
UPDATE `blood_request` status='Fulfilled'
       ↓
[Admin Reset: PUT /requests/<id> status='Pending']
       ↓
SELECT allocations from `blood_request_stock_allocation` (or fallback matching stock row)
       ↓
UPDATE `blood_stock` restore quantity_units
       ↓
DELETE allocations & UPDATE `blood_request` status='Pending'
```
*Weakness*: The fulfillment loop and stock deduction are not wrapped in an isolated transaction or row locks (`SELECT FOR UPDATE`), creating critical race conditions under concurrent requests.

---

## 7. Functional Bugs

### Bug F-01: Default Hospital User Lacks `hospital_id` (Out-of-the-Box Failure)
* **Severity**: High
* **File**: [`database_schema.sql:134`](file:///home/abyyy/Projects/Blood_bank/database_schema.sql#L134) & [`app.py:98-106`](file:///home/abyyy/Projects/Blood_bank/app.py#L98-L106)
* **Problem**: `database_schema.sql` inserts default hospital user without `hospital_id`. `init_db()` in `app.py` skips updating if the email exists.
* **Impact**: Default Hospital user cannot create blood requests (`HTTP 400: "Hospital account has no linked hospital"`).
* **Evidence**: Direct API test confirmed 400 error on `POST /requests`.
* **Recommended Solution**: Include `hospital_id = 1` in `database_schema.sql` user seed and execute an update in `init_db()`.

### Bug F-02: Hospital Request Filter Bypass when `hospital_id` is NULL
* **Severity**: High
* **File**: [`app.py:644-646`](file:///home/abyyy/Projects/Blood_bank/app.py#L644-L646)
* **Problem**: In `GET /requests`, the filter condition is `if user and user.get('role') == 'Hospital' and user.get('hospital_id'):`. If `hospital_id` is missing, the filter is skipped.
* **Impact**: Hospital users with unlinked profiles see all blood requests from every hospital in the database.
* **Evidence**: Hospital user test returned full system request list.
* **Recommended Solution**: If role is 'Hospital' and `hospital_id` is missing, return an empty list or 403 error.

### Bug F-03: Donor Address Wiped Out on Edit
* **Severity**: Medium
* **File**: [`static/js/donors.js:61`](file:///home/abyyy/Projects/Blood_bank/static/js/donors.js#L61) & [`static/donors.html:12`](file:///home/abyyy/Projects/Blood_bank/static/donors.html#L12)
* **Problem**: The edit modal in `donors.html` has no address field, and `donors.js` passes `address: ''` to `PUT /donors/<id>`.
* **Impact**: Updating a donor's name, phone, or blood group erases their physical address in the database.
* **Evidence**: Inspected `donors.js:61` (`const data={..., address:'', ...}`).
* **Recommended Solution**: Add address field to edit modal and pre-populate it with existing donor data.

### Bug F-04: Conflicting Request Scripts (`requests.js` vs `requests_new.js`)
* **Severity**: Medium
* **File**: [`static/js/requests.js:216-218`](file:///home/abyyy/Projects/Blood_bank/static/js/requests.js#L216-L218)
* **Problem**: `requests.js` sends `PUT /requests/<id>` with `{status: 'Cancelled'}` which is rejected by `app.py` (which expects `DELETE`). `static/requests.html` uses `requests_new.js`, leaving `requests.js` as buggy dead code.
* **Impact**: Confusion, maintenance hazard, and regression risk if `requests.js` is ever re-linked.
* **Recommended Solution**: Consolidate request logic into a single, clean module.

---

## 8. Security Findings

```
┌─────────────────────────────────────────────────────────────────┐
│                       SECURITY SEVERITY MATRIX                  │
├──────────────┬──────────────────────────────────────────────────┤
│ CRITICAL (1) │ SEC-01: Broken Role-Based Access Control (RBAC)  │
│ HIGH (3)     │ SEC-02: Missing CSRF Protection on Mutating API  │
│              │ SEC-03: Static File Authentication Bypass        │
│              │ SEC-04: Internal Stack Trace Leaks on Errors     │
│ MEDIUM (3)   │ SEC-05: IDOR in Notification Read Endpoint       │
│              │ SEC-06: Hardcoded DB Credentials in Diagnostics   │
│              │ SEC-07: Insecure Session Configuration           │
│ LOW (1)      │ SEC-08: Flask Debug Mode Active in Main Block    │
└──────────────┴──────────────────────────────────────────────────┘
```

### Finding SEC-01: Broken Access Control & Missing Authorization
* **Severity**: **CRITICAL**
* **File**: [`app.py`](file:///home/abyyy/Projects/Blood_bank/app.py) (Routes: `/donors`, `/blood_banks`, `/hospitals`, `/donations`, `/donor_health`)
* **Problem**: Backend routes verify only that a session exists, not what role the user holds. `POST/PUT/DELETE /donors`, `POST/DELETE /blood_banks`, `POST/DELETE /hospitals`, `POST /donations`, `POST /donor_health` lack role checks.
* **Impact**: Any authenticated Hospital user can delete blood banks, delete hospitals, delete donors, or inject arbitrary donation records.
* **Evidence**: Inspected route definitions in `app.py` lines 325-442, 459-566.
* **Recommended Solution**: Implement a robust `@require_role('Admin', 'Staff')` decorator and enforce strict RBAC across every endpoint.

### Finding SEC-02: Missing CSRF Protection on Mutating Endpoints
* **Severity**: **HIGH**
* **File**: [`app.py:14`](file:///home/abyyy/Projects/Blood_bank/app.py#L14)
* **Problem**: `flask-cors` is enabled globally, and session authentication relies on cookie headers without CSRF tokens (e.g. `Flask-WTF` CSRFProtect).
* **Impact**: Cross-site request forgery attacks could perform state-changing actions (submitting requests, deleting entities) on behalf of logged-in operators.
* **Recommended Solution**: Integrate CSRF token validation on all state-changing HTTP methods (`POST`, `PUT`, `DELETE`).

### Finding SEC-03: Static File Authentication Bypass
* **Severity**: **HIGH**
* **File**: [`app.py:160-161`](file:///home/abyyy/Projects/Blood_bank/app.py#L160-L161)
* **Problem**: `protect_routes()` explicitly skips any request starting with `/static`.
* **Impact**: Unauthenticated users can directly load internal dashboards, reports, and administrative interfaces (e.g., `/static/index.html`, `/static/reports.html`) without logging in.
* **Recommended Solution**: Protect administrative HTML templates behind server-side authenticated route handlers or render templates via Jinja2 with session checks.

### Finding SEC-04: Internal Stack Trace Leaks on Exceptions
* **Severity**: **HIGH**
* **File**: [`app.py:221, 248, 281, 312, 369, 431, 532, 566, 597, 618, 654, 720, 749, 903`](file:///home/abyyy/Projects/Blood_bank/app.py)
* **Problem**: Endpoints catch general exceptions and return `{"error": str(e), "trace": traceback.format_exc()}` with HTTP 500.
* **Impact**: Attackers triggering errors receive full internal file paths, MariaDB schema details, and code execution traces.
* **Recommended Solution**: Replace raw stack trace returns with generic error messages and log detailed tracebacks server-side only.

### Finding SEC-05: Insecure Direct Object Reference (IDOR) on Notifications
* **Severity**: **MEDIUM**
* **File**: [`app.py:620-629`](file:///home/abyyy/Projects/Blood_bank/app.py#L620-L629)
* **Problem**: `POST /notifications/<notification_id>/read` marks any notification as read without verifying that the notification belongs to the current user's role or hospital.
* **Impact**: Any user can dismiss operational notifications intended for other roles or facilities.
* **Recommended Solution**: Validate ownership before updating `is_read`.

### Finding SEC-06: Hardcoded DB Credentials in Diagnostic Scripts
* **Severity**: **MEDIUM**
* **File**: [`scripts/diagnostics/check_db.py:3`](file:///home/abyyy/Projects/Blood_bank/scripts/diagnostics/check_db.py#L3), [`check_notifications.py:3`](file:///home/abyyy/Projects/Blood_bank/scripts/diagnostics/check_notifications.py#L3), [`fix_db.py:6`](file:///home/abyyy/Projects/Blood_bank/scripts/diagnostics/fix_db.py#L6)
* **Problem**: Scripts contain hardcoded plaintext root passwords (`sIndhu@72Sriyu`).
* **Impact**: Information leakage and security credential exposure in version control.
* **Recommended Solution**: Refactor diagnostic scripts to load credentials from `.env` or remove obsolete diagnostic scripts.

---

## 9. Database Findings

### Finding DB-01: Non-Atomic Stock Allocation & Race Conditions
* **Severity**: **HIGH**
* **File**: [`app.py:766-833`](file:///home/abyyy/Projects/Blood_bank/app.py#L766-L833)
* **Problem**: Stock availability check and row-by-row deductions are executed without transactional locking (`SELECT ... FOR UPDATE`).
* **Impact**: Concurrent requests can over-allocate blood inventory beyond actual physical stock.
* **Recommended Solution**: Wrap allocation in a database transaction with `SELECT ... FOR UPDATE` and explicit rollback on failure.

### Finding DB-02: Expiry Date Conflation in Aggregated `blood_stock`
* **Severity**: **HIGH**
* **File**: [`database_schema.sql:69-78`](file:///home/abyyy/Projects/Blood_bank/database_schema.sql#L69-L78) & [`app.py:490-526`](file:///home/abyyy/Projects/Blood_bank/app.py#L490-L526)
* **Problem**: `blood_stock` combines aggregated bank/group quantities with a single `expiry_date` column.
* **Impact**: Inability to manage FIFO (First-In, First-Out) blood unit dispatch based on actual batch expiration dates.
* **Recommended Solution**: Separate inventory into `blood_stock_batch` (individual units/batches with expiration dates) and an aggregated stock view.

### Finding DB-03: Foreign Key Cascade Failures on Entity Deletions
* **Severity**: **MEDIUM**
* **File**: [`database_schema.sql`](file:///home/abyyy/Projects/Blood_bank/database_schema.sql)
* **Problem**: Tables lack consistent cascade or soft-delete definitions (`donation` references `donor` without cascade; `blood_stock` references `blood_bank`).
* **Impact**: Attempting to delete donors, blood banks, or hospitals causes raw MySQL constraint crashes.
* **Recommended Solution**: Implement soft deletes (`is_active` / `deleted_at`) for all primary domain entities.

---

## 10. Frontend / Backend Mismatches

1. **Threshold Discrepancy for "Low Stock"**:
   - Backend SQL (`app.py:506, 578`): `quantity_units <= 5` is flagged as `'Low'`.
   - Frontend Dashboard (`dashboard.js:36, 51`): `units < 10` is treated as low stock.
   - *Result*: A stock of 7 units shows as "Available" in the Stock table but triggers "Low Stock Warning" on the Dashboard.
2. **Notification Preferences Mock**:
   - `settings.html` presents notification toggles.
   - `PUT /api/profile/notification-preferences` is a backend mock returning static JSON without database persistence. `settings.js` falls back to browser `localStorage`.
3. **Route Naming Inconsistency**:
   - Mixed conventions: `/blood_banks` (snake_case) vs `/donor_health` (snake_case) vs `/donors` (plural) vs `/stock` (singular) vs `/requests` (plural) vs `/api/profile` (namespaced).

---

## 11. Dependency Findings

* **Current `requirements.txt` Status**:
  - File encoding was UTF-16LE with CRLF terminators.
  - Contains **31 packages**, of which over **20 packages are completely unused** by `master` (e.g. `fastapi`, `starlette`, `uvicorn`, `pydantic`, `scikit-learn`, `scipy`, `numpy`, `PyPDF2`, `python-docx`, `joblib`, `lxml`).
  - Missing runtime requirement: `python-dotenv`.
* **Actual Minimum Required Dependencies**:
  - `Flask==3.1.3`
  - `Flask-MySQLdb==2.0.0`
  - `mysqlclient==2.2.7`
  - `flask-cors==6.0.5`
  - `python-dotenv==1.2.3`
  - `mysql-connector-python==26.7.0` (for diagnostic scripts)
  - Core transitive dependencies: `werkzeug`, `jinja2`, `itsdangerous`, `click`, `blinker`, `markupsafe`.

---

## 12. Code Quality & Technical Debt

1. **Monolithic God File (`app.py`)**: 915 lines combining routing, DDL migrations, database queries, business rules, notification dispatch, and password hashing in single functions.
2. **Global Startup DDL Execution**: `init_db()` runs `ALTER TABLE` statements inside `try...except pass` on every server launch. This is fragile, slow on large datasets, and obscures database state.
3. **Pervasive Code Duplication**: Notification creation (`create_notification`) and status mapping are duplicated across multiple endpoints.
4. **Client-Side Heavy Polling**: Frontend scripts run independent `setInterval` loops (every 10s–30s), creating repetitive database load even when data is static.

---

## 13. Dead / Obsolete Components

| File / Component | Type | Why It Is Dead / Obsolete | Recommendation |
| :--- | :--- | :--- | :--- |
| `static/js/requests.js` | JavaScript | Replaced by `static/js/requests_new.js`. Contains buggy PUT cancellation. | Delete in future cleanup |
| `static/new.html` | HTML | Standalone UI mockup with hardcoded John Doe profile. | Delete in future cleanup |
| `static/sidebar_layout.html` | HTML | Outdated prototype layout with broken table IDs. | Delete in future cleanup |
| `static/js/css/style.css` | CSS | 24KB duplicate stylesheet orphaned inside `static/js/css/`. | Delete in future cleanup |
| `scripts/diagnostics/*.py` | Python Scripts | Contain hardcoded credentials and duplicate queries from old setup. | Refactor to use `.env` or delete |
| `scripts/database/*.sql` | SQL Scripts | Partial historical fix scripts now superseded by `database_schema.sql`. | Archive into migrations folder |

---

## 14. Architectural Problems

1. **Lack of Separation of Concerns**: No distinction between HTTP request handling, domain business logic, and SQL persistence.
2. **Missing Service / Domain Layer**: Complex logic (such as stock fulfillment, inventory restoration, and notification triggers) is written directly inside Flask route handler functions.
3. **No Migration Management Tooling**: Lack of Alembic or structured SQL migration tracking forces the application to attempt runtime DDL alterations during boot.
4. **No Automated Test Harness**: Zero unit tests, integration tests, or CI configuration exist in the repository to prevent regressions.

---

## 15. Severity Matrix of All Findings

| ID | Finding Category | Title | Severity | Impact Area |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | Security | Broken Role-Based Access Control (RBAC) | **CRITICAL** | Authorization / Data Integrity |
| **SEC-02** | Security | Missing CSRF Protection on Mutating Endpoints | **HIGH** | Web Security / CSRF |
| **SEC-03** | Security | Static File Authentication Bypass | **HIGH** | Access Control |
| **SEC-04** | Security | Internal Stack Trace Leaks on Exceptions | **HIGH** | Information Disclosure |
| **DB-01** | Database | Non-Atomic Stock Allocation & Race Conditions | **HIGH** | Inventory / Concurrency |
| **DB-02** | Database | Expiry Date Conflation in Aggregated `blood_stock` | **HIGH** | Clinical Inventory Accuracy |
| **F-01** | Functional | Default Hospital User Lacks `hospital_id` | **HIGH** | Core Workflow |
| **F-02** | Functional | Hospital Request Filter Bypass when `hospital_id` NULL | **HIGH** | Data Privacy |
| **SEC-05** | Security | Insecure Direct Object Reference (IDOR) on Notifications | **MEDIUM** | Authorization |
| **SEC-06** | Security | Hardcoded DB Credentials in Diagnostic Scripts | **MEDIUM** | Credential Security |
| **SEC-07** | Security | Insecure Session Cookie Configuration | **MEDIUM** | Session Security |
| **DB-03** | Database | Foreign Key Constraint Crashes on Entity Deletions | **MEDIUM** | Data Management |
| **F-03** | Functional | Donor Address Wiped Out on Edit | **MEDIUM** | Data Loss |
| **F-04** | Functional | Conflicting Request Scripts (`requests.js` vs `requests_new.js`) | **MEDIUM** | Codebase Integrity |
| **DEP-01** | Dependencies | Bloated `requirements.txt` & UTF-16LE Encoding | **MEDIUM** | Environment / Deployment |
| **ARC-01** | Architecture | Monolithic `app.py` & Ad-Hoc SQL in Route Handlers | **MEDIUM** | Maintainability |
| **ARC-02** | Architecture | Runtime DDL Migration Execution on Boot (`init_db`) | **MEDIUM** | Stability / Architecture |
| **SEC-08** | Security | Flask Debug Mode Active in Main Block | **LOW** | Deployment Hygiene |
| **UI-01** | Frontend | Stock Threshold Inconsistency (5 vs 10 units) | **LOW** | UX Consistency |
| **DEAD-01**| Codebase | Orphaned Mockups and Duplicate Files (`new.html`, etc.) | **LOW** | Repository Cleanliness |

---

## 16. Recommended Fixes (Immediate Remediation)

1. **Fix Default Hospital User**: Seed default `hospital_id = 1` for `hospital@lifelink.com` in `database_schema.sql` and update existing records.
2. **Implement Role-Based Authorization Decorator**: Create `@require_roles(*roles)` and wrap all mutating endpoints (`/donors`, `/hospitals`, `/blood_banks`, `/donations`, `/donor_health`, `/requests`).
3. **Fix Donor Address Loss**: Update `static/donors.html` edit modal to include address, and update `donors.js` to preserve address during updates.
4. **Secure Error Handling**: Remove `traceback.format_exc()` from API responses; return sanitized error messages and log stack traces to internal logging.
5. **Secure Static Routes**: Ensure HTML templates require session validation before serving.

---

## 17. Recommended Target Architecture

When ready for architectural restructuring in later phases, the application should transition to a clean layered architecture:

```
src/
├── app.py                     ← Application factory (create_app)
├── config.py                  ← Environment configuration classes
├── extensions.py              ← DB, CORS, CSRF, Migration instances
├── blueprints/                ← Route Controllers
│   ├── auth/                  ← Login, logout, session management
│   ├── dashboard/             ← Metrics and overview data
│   ├── donors/                ← Donor registry & health screening
│   ├── inventory/             ← Blood stock & donation intake
│   ├── requests/              ← Hospital blood triage & fulfillment
│   └── hospitals/             ← Hospital facility management
├── services/                  ← Business Logic Layer (Pure Python)
│   ├── stock_service.py       ← Atomic fulfillment & allocation rules
│   ├── donation_service.py    ← Expiry calculations & intake rules
│   └── notification_service.py← Role & hospital alert dispatch
├── repositories/              ← Data Access Layer (SQL Queries)
│   ├── donor_repo.py
│   ├── stock_repo.py
│   └── request_repo.py
└── models/                    ← Domain Models & Schemas
```

*Benefits*: Clear seams for automated testing, isolated transaction management, elimination of the monolithic god file, and robust RBAC enforcement.

---

## 18. Potential Feature Opportunities

### MUST HAVE (Critical Operational Capabilities)
1. **FIFO Batch Expiry Tracking**: Track blood inventory as distinct bags/batches with manufacturing and expiration timestamps, automatically picking the nearest-expiry unit during fulfillment.
2. **Comprehensive Audit Logging**: Maintain an immutable `audit_log` table recording who fulfilled, rejected, created, or deleted any record.
3. **Soft-Delete System**: Replace raw `DELETE` queries with `is_active` flags and `deleted_at` timestamps to preserve historical clinical records.

### SHOULD HAVE (High-Value Functional Enhancements)
1. **Donor Eligibility Cooling-Off Tracker**: Automatically enforce clinical intervals (e.g., 90 days for Whole Blood) before a donor can donate again.
2. **Real-Time Notification Websockets / SSE**: Replace client-side polling loops with Server-Sent Events (SSE) for instant critical request alerts.
3. **Emergency Blood Compatibility Matrix**: Provide automatic substitute group suggestions (e.g. O- universal donor) when exact matches are out of stock.

### NICE TO HAVE (Workflow Optimizations)
1. **Interactive Analytics & Trends**: Visual charts for monthly donation trends, waste/expiry ratios, and hospital demand patterns.
2. **Digital Donor Card & QR Code Generator**: Generate digital donor cards for rapid lookup during intake.

### EXPERIMENTAL (Future Innovations)
1. **Automated Demand Forecasting**: Predict regional blood shortages using seasonal demand patterns and machine learning.
2. **Inter-Bank Transfer Network**: Support transfer requests between partner blood banks to balance regional stock.

---

## 19. Technical Debt Summary

* **Codebase**: 915-line single file `app.py` with tight coupling between HTTP routing, database queries, and business logic.
* **Database**: Ad-hoc runtime migrations in `init_db()`; mixed batch/aggregate stock model; lack of soft deletes.
* **Testing**: Zero automated unit, integration, or end-to-end tests.
* **Dependencies**: Bloated `requirements.txt` containing 20+ unused data-science and ASGI libraries.
* **Frontend**: Duplicate JS files (`requests.js` vs `requests_new.js`); orphaned HTML/CSS mockups; heavy polling intervals.

---

## 20. Prioritized Roadmap

```mermaid
gantt
    title Life Link Development & Stabilization Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 3: Security & Stability
    Fix Default Seed & Hospital ID        :p3_1, 2026-08-25, 2d
    Implement Server-Side RBAC Decorators :p3_2, after p3_1, 3d
    Atomic Transaction Stock Allocation   :p3_3, after p3_2, 3d
    Sanitize Error Responses & CSRF       :p3_4, after p3_3, 2d
    section Phase 4: Architecture Refactor
    Clean Up Dead Code & Dependencies     :p4_1, after p3_4, 2d
    Extract Layered Architecture          :p4_2, after p4_1, 5d
    Implement Automated Test Suite        :p4_3, after p4_2, 4d
    section Phase 5: Domain Features
    Batch-Level Expiry Management (FIFO)  :p5_1, after p4_3, 4d
    Donor Eligibility Rule Engine         :p5_2, after p5_1, 3d
    Audit Logging System                  :p5_3, after p5_2, 3d
    section Phase 6: UI/UX Redesign
    Modern Accessible Design System       :p6_1, after p5_3, 6d
```

### Milestone Breakdown:
* **Milestone 1 (Security, Fixes & Stability)**: Fix hospital seed data, enforce RBAC on all endpoints, implement atomic stock transactions, sanitize error messages, and eliminate data-wiping bugs on donor edit.
* **Milestone 2 (Architecture & Codebase Hygiene)**: Purge dead files, clean `requirements.txt`, refactor `app.py` into Blueprints/Services/Repositories, and establish an automated test suite.
* **Milestone 3 (Core Domain Features)**: Implement FIFO batch-level inventory tracking, donor eligibility intervals, and audit logging.
* **Milestone 4 (UI/UX Redesign)**: Full design system overhaul, responsive accessible components, and streamlined operator workflows.
