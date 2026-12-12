![Life Link — Blood Bank Management](docs/lifelink.webp)

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-075985?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-315EA3?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Flask 3" src="https://img.shields.io/badge/Flask-3-8E1537?style=flat-square&logo=flask&logoColor=white">
  <img alt="MariaDB" src="https://img.shields.io/badge/MariaDB-115E59?style=flat-square&logo=mariadb&logoColor=white">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-504280?style=flat-square&logo=docker&logoColor=white">
</p>

<p align="center"><a href="#run-the-demo">Run locally</a> · <a href="#demo-accounts">Sign in</a> · <a href="#explore-the-data">Explore the data</a> · <a href="#deployment">Deployment</a></p>

**Life Link** follows a donation from donor registration through screening, lab results, inventory and hospital dispatch. Switch roles to see what each team can do and how its decisions appear in the audit trail.

> [!IMPORTANT]
> This academic demo uses synthetic records and shared logins. Anyone with access can change demo data. Keep it isolated and never enter real donor or patient information.

## Run the demo

Install Docker with Compose and OpenSSL. From a Linux or macOS terminal, run the following commands. The first launch builds the web client, migrates a dedicated MariaDB database and fills it with sample records.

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

## Demo accounts

| Role | Email | Demo password | Start here |
| --- | --- | --- | --- |
| Admin | `admin@lifelink.com` | `admin123` | Inspect the audit trail and review activity across all six workspaces. |
| Staff | `staff@lifelink.com` | `staff123` | Search donors, review lab work and allocate stock to approved requests. |
| Hospital | `hospital@lifelink.com` | `hospital123` | Check inventory, submit a request and track its status. |

These passwords apply to the seeded showcase. The demo disables profile and password changes.

## Explore the data

| 🩸 Donor registry | 🔬 Laboratory | 📦 Inventory | 🏥 Hospitals |
| --- | --- | --- | --- |
| 256 donors | 224 donations | 403 component units | 96 requests |
| 240 screenings | 208 test records | Eight blood groups | Five request stages |

Try creating a request as **Hospital**. Sign in as **Staff** to review it and reserve matching stock. Then use **Admin** to find the corresponding events in the audit trail.

The [seed script](backend/demo.py) uses the application services to generate related records. It requires a database name ending in `_demo` and skips an already seeded dataset. The named volume retains edits across restarts. Keep the original `.env.demo` with that volume and out of source control.

## Deployment

[Compose](compose.yaml) runs MariaDB and a [Gunicorn application](backend/showcase.py) that serves both the React build and Flask API. Only the web port is published, on loopback. Check [service health](http://127.0.0.1:8080/api/health) after startup.

- For a hosted presentation, put an access-controlled HTTPS reverse proxy in front of `127.0.0.1:8080`. Forward the whole site, including `/api/`, to the same service. Add `DEMO_HTTPS=true` to `.env.demo` and run the Compose startup command again.
- Stop the stack with `docker compose --env-file .env.demo down`. Keep the volume to preserve the dataset.
- For updates, rebuild with `docker compose --env-file .env.demo up -d --build`. The container applies pending [migrations](database/migrations) before serving requests.

## Development checks

Use Node 22 for the [client](client) and Python 3.13 with MariaDB development headers for the [API](backend). The backend tests modify tables. Configure `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB` and `MYSQL_TEST_DB` in an isolated test environment with both database names pointing to a disposable test database.

```sh
npm --prefix client ci
npm --prefix client run lint
npm --prefix client test
npm --prefix client run build

python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt pytest
python -m pytest tests -q
```
