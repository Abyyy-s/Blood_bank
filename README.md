![Life Link — Blood Bank Management](docs/lifelink.webp)

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-075985?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-315EA3?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Flask 3" src="https://img.shields.io/badge/Flask-3-8E1537?style=flat-square&logo=flask&logoColor=white">
  <img alt="MariaDB" src="https://img.shields.io/badge/MariaDB-115E59?style=flat-square&logo=mariadb&logoColor=white">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-504280?style=flat-square&logo=docker&logoColor=white">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> · <a href="#demo-accounts">Accounts</a> · <a href="#features-and-access">Features</a> · <a href="#demo-walkthrough">Walkthrough</a> · <a href="#architecture">Architecture</a> · <a href="#troubleshooting">Troubleshooting</a>
</p>

# Life Link · Blood Bank Management System


## 🌐 Live Demo

**Live Website:** https://blood-bank-2yd2.onrender.com

Life Link is deployed as a public demo using Render and TiDB Cloud.

**Deployment Stack:** Docker · Render · TiDB Cloud

The hosted application uses Render's free tier and may take some time to respond after a period of inactivity.

> **Demo Notice:** This application is intended for academic demonstration only. It uses synthetic records and shared demo accounts. Anyone accessing the demo may modify its data. Do not enter real donor, patient or medical information. It has not been validated for clinical use.

---

## 🏆 Hackathon Achievement

**INNOBOT 2.0 - Second Prize**

Life Link was developed as a collaborative team project at **INNOBOT 2.0, organised by the IEEE Robotics and Automation Society (RAS) Kerala Chapter**, where our team secured Second Prize.

### Project Team

- **Aby S Biju** - [GitHub](https://github.com/Abyyy-s)
- **Abinsha Shukoor** - [GitHub](https://github.com/Abin-Shah)
- **Hena Mariam Abraham** - [GitHub](https://github.com/Henaabraham)
- **Parvathi Rajan AV** - [GitHub](https://github.com/parvathi-rajan-av)

---



Life Link is a full-stack academic project that connects **donor records, laboratory results, blood inventory and hospital requests**. A hospital can request a component, staff can reserve individual units, and an administrator can review who took each action.

The project explores a practical database problem. When two requests compete for the same stock, how can the application prevent double booking and still explain where every unit went? Life Link tracks individual units, locks matching rows during allocation and links each reservation to a request.

> [!IMPORTANT]
> **Demonstration only.** This project uses synthetic records and shared accounts. Anyone with access can change the demo data. Keep it isolated, use fictional details and never enter real patient or donor information. The software has not been validated for clinical use.

## Academic Edition · v2.0.0

[Release notes](docs/releases/v2.0.0.md) · [Changelog](CHANGELOG.md) · [Browser tests](client/e2e/showcase.spec.ts)

| Public walkthrough | Admin workspaces | Inventory and unit detail |
| --- | --- | --- |
| [![Life Link home](docs/screenshots/welcome.webp)](docs/screenshots/welcome.webp) | [![Admin overview](docs/screenshots/workspaces.webp)](docs/screenshots/workspaces.webp) | [![Inventory lookup](docs/screenshots/inventory.webp)](docs/screenshots/inventory.webp) |

## Quick start

For a fresh clone, use **Git, Docker with Compose v2, and OpenSSL** in a Linux or macOS shell. Docker builds the frontend and API, starts MariaDB, applies migrations and loads the sample data. You do not need a separate SQL import.

```sh
git clone https://github.com/Abyyy-s/Blood_bank.git
cd Blood_bank
if [ ! -e .env.demo ]; then
  (umask 077
   echo "DEMO_DB_PASSWORD=$(openssl rand -hex 32)" > .env.demo
   echo "DEMO_SESSION_KEY=$(openssl rand -hex 32)" >> .env.demo)
fi
docker compose --env-file .env.demo up -d --build
docker compose --env-file .env.demo logs -f web
```

When Gunicorn starts, press Ctrl+C to leave the logs. Open [Life Link](http://127.0.0.1:8080/) or go straight to [sign in](http://127.0.0.1:8080/login).

### Start, stop and check the demo

Run these commands from the repository root. Closing the browser or terminal leaves the detached services running.

| Task | Command |
| --- | --- |
| Start again | `docker compose --env-file .env.demo up -d` |
| Check both services | `docker compose --env-file .env.demo ps` |
| Check the API and database | `curl -fsS http://127.0.0.1:8080/api/health` |
| Inspect startup errors | `docker compose --env-file .env.demo logs --tail=80 web database` |
| Stop both services | `docker compose --env-file .env.demo down` |
| Rebuild after pulling changes | `docker compose --env-file .env.demo up -d --build` |

The named volume `demo-data` retains changes after `down`. Keep the original `.env.demo` private and available for subsequent starts. Adding `-v` to `down` deletes the stored database.

<details>
<summary>Already using the local Linux showcase with systemd?</summary>

Some existing checkouts have a private `.demo/start` helper. It depends on a preconfigured local database and virtual environment. It is excluded from Git. Use Compose above for a new clone.

```sh
# Start from the preconfigured project directory
./.demo/start

# Check the web server and database
systemctl --user is-active lifelink-showcase lifelink-showcase-db

# Stop the web server first, then the database
systemctl --user stop lifelink-showcase
systemctl --user stop lifelink-showcase-db
```

The local helper and Compose both use port 8080 and maintain separate datasets. Run one setup at a time.

</details>

## Demo accounts

| Role | Email | Demo password | Start here |
| --- | --- | --- | --- |
| Admin | `admin@lifelink.com` | `admin123` | Inspect the audit trail and review activity across all six workspaces. |
| Staff | `staff@lifelink.com` | `staff123` | Search donors, review lab work and allocate stock to approved requests. |
| Hospital | `hospital@lifelink.com` | `hospital123` | Check inventory, submit a request and track its status. |

These passwords apply to the seeded showcase. The demo disables profile and password changes.

## Features and access

The [workspace menu](client/src/shell/workstations.ts) changes with the signed-in role. This table shows which screens each role can open. Individual actions can have additional API restrictions.

| Workspace | What you can do | Admin | Staff | Hospital |
| --- | --- | :---: | :---: | :---: |
| 🩸 Donor Screening & Intake | Search and register donors, record screening results, review eligibility and record a donation | ✓ | ✓ | — |
| 🔬 Laboratory TTI Clearance | Look up test records and associate simulated screening results with a donation ID | ✓ | ✓ | — |
| 📦 Cryogenic Vault Matrix | Review inventory by group and component, find a unit by identifier and inspect its status | ✓ | ✓ | ✓ |
| 🏥 Hospital Requisitions & Dispatch | Submit a request with group, component, quantity and urgency, then follow its status | ✓ | — | ✓ |
| 🚚 Deterministic FIFO Allocator | Review pending requests, approve or reject, reserve units and record dispatch details | ✓ | ✓ | — |
| 📋 Audit Ledger | Filter recorded events and inspect the action, actor, entity and available change details | ✓ | — | — |

The Hospital account sees requests for its own hospital. Staff handle approval and dispatch in the allocator. The audit screen displays database records. Telemetry and courier examples are simulated.

## Demo walkthrough

### 1. Follow one hospital request across three roles

Use this path for a short presentation. The seeded inventory lets you start without registering a new donor. Sign out between roles or use separate browser profiles to keep sessions independent.

| Step | Role | Action | Expected result |
| --- | --- | --- | --- |
| 1 | Hospital | Look up a group with available **Packed Red Blood Cells** in inventory. Open Hospital Requisitions and submit a request for one unit of that group. | A new **Pending** request appears. Note its request number. |
| 2 | Staff | Open the allocator, filter by **Pending**, select that number and click **Approve Triage**. | The request becomes **Approved**. No unit has been reserved yet. |
| 3 | Staff | Select the approved request and click **Execute Deterministic FIFO Allocation**. | The request becomes **Allocated**. The linked unit becomes **Reserved**. |
| 4 | Staff | Choose **Dispatch Allocated Units**. Enter a fictional courier and tracking number, then confirm. | The request becomes **Dispatched** and the unit becomes **Issued**. |
| 5 | Hospital | Refresh the request list and open the same number. | The hospital sees the updated status. |
| 6 | Admin | Open the audit ledger and inspect the recent request and unit events. | Match the request and unit identifiers to the actions above. |

**Try the alternative path.** Reject a second pending request with a reason. It moves to **Rejected** without reserving stock.

### 2. Trace a donation into inventory

1. As **Staff**, open Donor Screening & Intake. Register a fictional donor or choose an existing donor without a recorded donation.
2. Submit synthetic screening data and inspect the eligibility result. If the app allows collection, record the whole-blood donation. **Save the donation ID from the confirmation message**. It differs from the donor ID.
3. Find the resulting unit in inventory. New units start as **Quarantined** while awaiting a recorded lab result.
4. In Laboratory TTI Clearance, use the donation ID to submit simulated results. Refresh inventory and compare the unit's status with the recorded outcome.

```mermaid
flowchart LR
    A[Donation recorded] --> B[Quarantined]
    B -->|Passed and in date| C[Available]
    B -->|Failed| D[Discarded]
    B -->|Expired before release| E[Expired]
    C -->|Allocation| F[Reserved]
    F -->|Dispatch| G[Issued]
```

### How allocation works

The interface calls this **FIFO**. The [selection query](backend/modules/requisitions/repositories.py) sorts by **earliest expiry date first**, then by unit ID to break ties. A unit must be active, available, unexpired and match the selected bank, blood group and component exactly.

The [allocation service](backend/modules/requisitions/services.py) locks the candidate rows with `FOR UPDATE` inside a transaction. If there are fewer matching units than requested, it stops before reserving any. Otherwise it records the unit links, updates inventory counts and writes audit events.

## Sample data

| 🩸 Donor registry | 🔬 Laboratory | 📦 Inventory | 🏥 Hospitals |
| --- | --- | --- | --- |
| 256 donors | 224 donations | 403 component units | 96 requests |
| 240 screenings | 208 test records | Eight blood groups | Five request stages |

The [seed script](backend/demo.py) creates linked records through the same services used by the API. One donation can produce multiple units. The 96 initial requests include **20 pending** and **19 each** approved, rejected, allocated and dispatched.

The seed requires a dedicated database whose name ends in `_demo`. It skips an already populated showcase. These are starting counts and will change as people use the demo.

## Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[Render Web Service]
    B --> C[Docker Container]
    C --> D[Gunicorn and Flask]
    D --> E[React Production Build]
    D --> F[Flask API]
    F --> G[Application Services]
    G --> H[Repositories and SQL Transactions]
    H --> I[(TiDB Cloud Database)]
```

| Layer | Technologies and source |
| --- | --- |
| Interface | React 19, TypeScript, Tailwind CSS and Vite. Start with the [routes](client/src/App.tsx), [workspaces](client/src/workstations) and [API client](client/src/api). |
| Server | Python 3.13, Flask and Gunicorn. The [showcase entry point](backend/showcase.py) serves the built UI and API on the same origin. |
| Application logic | [Domain modules](backend/modules) separate HTTP routes, service rules and database queries. [Shared utilities](backend/core) handle transactions, sessions, errors and pagination. |
| Storage | TiDB Cloud for the hosted demo; MariaDB 11.4 for local Docker Compose development. [Versioned migrations](database/migrations) create and update the schema. |
| Packaging | The [Dockerfile](Dockerfile) builds the frontend and Python dependencies in separate stages. [Compose](compose.yaml) waits for database health before starting the web service. |

### Database relationships

- **Donors** have screening records in `donor_health` and can have multiple `donations`. Each donation links to lab results and one or more `blood_units`.
- **Hospitals** submit `blood_requests`. The `blood_request_allocations` table connects a request to the individual units reserved for it.
- **Inventory** stores unit-level details in `blood_units`. The `inventory_cache` table holds summary counts by bank, group and component.
- **Accountability** comes from `audit_logs`, which record actions against entities. See the [base schema](database/migrations/001_canonical_schema.sql) for keys and constraints.

### API reference

The web client uses session cookies. Login returns a CSRF token. For authenticated changes, send the token in the `X-CSRF-Token` header along with the session cookie. A restored session can retrieve its token from `GET /api/v1/auth/me`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check application and database health |
| POST | `/api/v1/auth/login` | Start a session |
| GET | `/api/v1/donors/?page=1&page_size=20` | Browse paginated donor records |
| POST | `/api/v1/donations/` | Record a donation |
| POST | `/api/v1/lab/tests` | Save simulated lab results |
| GET | `/api/v1/inventory/summary` | Read stock totals |
| GET, POST | `/api/v1/requests/` | List visible requests or create one |
| POST | `/api/v1/requests/{id}/triage` | Approve or reject a pending request |
| POST | `/api/v1/allocations/requests/{id}/allocate` | Reserve matching units |
| POST | `/api/v1/allocations/requests/{id}/dispatch` | Record dispatch |
| GET | `/api/v1/audit/` | Inspect audit events as Admin |

The [operations API](backend/modules/operations/routes.py) also includes notification and reporting endpoints. These are separate from the six main screens.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Port 8080 is already in use | Check for an existing showcase at [the health endpoint](http://127.0.0.1:8080/api/health). Stop the other instance or change the host port in `compose.yaml`, for example to `127.0.0.1:8081:8000`, and run Compose again. |
| The web page is unavailable on first launch | Check `docker compose --env-file .env.demo ps` and the service logs. The first build, database initialization and seed run take time. |
| Database access fails after recreating the environment file | Restore the original `.env.demo` for the existing volume. Generating a different password does not change the existing database account. |
| Sign-in succeeds but the next page asks for login | Use the same host throughout. For local HTTP, leave `DEMO_HTTPS` unset or false, then recreate the web service with the startup command. |
| A workspace is missing | Compare the current account with the [access table](#features-and-access). Sign out before switching roles in the same browser profile. |
| An approved request cannot be allocated | Check available units for the exact group and component. Reserved, quarantined and expired units do not count. For a demo, create a smaller request using stock shown as available. |
| Restarting does not restore the original counts | Existing data persists by design. To run a separate fresh demo, stop the current stack and use `docker compose -p lifelink-fresh --env-file .env.demo up -d --build`. Use the same project name when stopping the second stack. |

## Deployment


### Hosted Demo — Render and TiDB Cloud

The public Life Link demo is deployed using **Render** and **TiDB Cloud**.

- **Application hosting:** Render Web Service
- **Containerisation:** Docker
- **Database hosting:** TiDB Cloud
- **Database:** `lifelink_demo`
- **Deployment region:** Singapore

The Render service connects to TiDB Cloud using environment variables configured in the Render dashboard. Database credentials and application secrets are stored as environment variables and are not committed to this repository.

The hosted application uses HTTPS. `DEMO_HTTPS=true` enables secure session cookies.

**Free-tier availability:** The Render service may sleep after a period of inactivity. The first request after sleeping can take some time while the service starts again. The public URL remains unchanged.

### Required Environment Variables

Configure the following variables in the Render dashboard. Never publish their values or commit secrets to GitHub.

| Variable | Purpose |
| --- | --- |
| `MYSQL_HOST` | TiDB Cloud database hostname |
| `MYSQL_PORT` | TiDB Cloud connection port |
| `MYSQL_USER` | Database username |
| `MYSQL_PASSWORD` | Database password |
| `MYSQL_DB` | Database name (`lifelink_demo`) |
| `MYSQL_SSL_CA` | Optional custom CA path. Render defaults to the bundled CA; local MariaDB and CI leave this unset. |
| `FLASK_SECRET_KEY` | Secret used to sign Flask sessions |
| `DEMO_HTTPS` | Set to `true` for HTTPS deployments |

### Local Docker Deployment

For local development and demonstration, Docker Compose uses MariaDB 11.4.

| Compose variable | Purpose |
| --- | --- |
| `DEMO_DB_PASSWORD` | Password for the local showcase database user |
| `DEMO_SESSION_KEY` | Secret used to sign Flask sessions |
| `DEMO_HTTPS` | Defaults to `false` for local HTTP |

## Development and testing

### Frontend

Use Node.js 22. The [Vite configuration](client/vite.config.ts) runs the development server on port 5173 and proxies `/api` to a separately running Flask server on port 5000. For a complete local demo on port 8080, use [Quick start](#quick-start).

```sh
npm --prefix client ci
npm --prefix client run lint
npm --prefix client test
npm --prefix client run build
```

### Backend

Use Python 3.13, a C compiler, Python and MariaDB development headers, and `pkg-config`. The [backend tests](tests) cover authentication, donors, inventory, laboratory records, requisitions and audit operations.

> [!WARNING]
> The tests modify database records and use both development and testing configurations. Create a **separate disposable database** with a user restricted to it. Never point these commands at the running showcase or a database you want to keep.

Set `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD` and `FLASK_SECRET_KEY` in the test shell. The example assumes an empty test database named `lifelink_test_demo`. Both database settings must point to that same disposable database.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt pytest
export MYSQL_DB=lifelink_test_demo
export MYSQL_TEST_DB=lifelink_test_demo
python -m backend.demo --accounts-only
python -m pytest tests -q
```

The accounts-only mode creates demo logins without the inventory that would interfere with allocation tests. Use a fresh, empty database for each clean test run.

### Browser checks

The two Playwright tests create synthetic records and dispatch a request. Use a second empty database ending in `_demo` with the same test server credentials. With the Python environment active and the frontend built, start the disposable web server.

```sh
export MYSQL_DB=lifelink_browser_demo
python -m backend.demo
gunicorn -b 127.0.0.1:8091 backend.showcase:app
```

In another terminal from the repository root, run the browser checks. Stop the disposable server with Ctrl+C afterward.

```sh
cd client
npx playwright install --only-shell chromium
npm run test:e2e
```

[Back to quick start](#quick-start)
