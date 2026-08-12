# Mini ERP + CRM Operations Portal

A small ERP/CRM system for a wholesale/distribution company: customers (CRM),
products & inventory, sales challans with stock-aware confirmation and PDF
invoice export, and role-based access for Admin / Sales / Warehouse /
Accounts teams.

> **Looking for a deep dive?** [docs/CODE_WALKTHROUGH.pdf](docs/CODE_WALKTHROUGH.pdf)
> is a 126-page, file-by-file walkthrough of the entire codebase — every
> backend module, every frontend page/component, the Prisma schema, and every
> config file, each with its full source and a section explaining what it
> does and why.

## Contents

- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Quick start (local, no Docker)](#quick-start-local-no-docker)
- [Quick start (Docker Compose, full stack)](#quick-start-docker-compose-full-stack)
- [Environment variables](#environment-variables)
- [Test login credentials](#test-login-credentials)
- [API documentation](#api-documentation)
- [Business logic notes](#business-logic-notes)
- [Deployment guide](#deployment-guide-render--vercel--neon)
- [Assumptions](#assumptions)
- [Known limitations / incomplete parts](#known-limitations--incomplete-parts)

## Architecture

```
fundsroom_assessment/
├── backend/     Express + TypeScript + Prisma (PostgreSQL) REST API
├── frontend/    React + Vite + TypeScript admin UI
├── postman/     Postman collection + environment
├── docs/        Full code-walkthrough PDF (CODE_WALKTHROUGH.pdf)
└── docker-compose.yml   Postgres, backend, and frontend for local Docker use
```

**Backend layering:** `routes → controller (HTTP glue) → service (business
logic + Prisma queries) → Prisma client (PostgreSQL)`. Zod schemas validate
every request body/query/params before a controller runs
([validate.middleware.ts](backend/src/middleware/validate.middleware.ts)).
A single [error.middleware.ts](backend/src/middleware/error.middleware.ts)
maps thrown `ApiError`s and known Prisma errors to consistent JSON error
responses with correct HTTP status codes.

**Auth:** JWT bearer tokens issued on login. `authenticate` middleware
verifies the token and attaches `req.user`; `authorize(...roles)` middleware
enforces per-route role checks
([auth.middleware.ts](backend/src/middleware/auth.middleware.ts),
[role.middleware.ts](backend/src/middleware/role.middleware.ts)). There is no
public self-registration — only an Admin can create new users
(`POST /api/auth/users`).

**Data model** ([schema.prisma](backend/prisma/schema.prisma)): `User`,
`Customer`, `FollowUp` (one-to-many off Customer, so follow-up history is
kept rather than overwritten), `Product`, `StockMovement` (append-only
inventory ledger), `Challan`, `ChallanItem` (stores a **snapshot** of each
product's name/SKU/unit price at challan-creation time, per the spec, so a
historical challan stays accurate even if the product record changes later).

**Frontend:** React Router routes wrapped in a `ProtectedRoute`, an
`AuthContext` holding the current user/JWT (persisted in `localStorage`), and
a thin `api/*` layer wrapping one shared axios client. UI affordances (Add /
Edit buttons, stock-adjustment forms, challan confirm/cancel) are hidden per
role via [utils/permissions.ts](frontend/src/utils/permissions.ts), mirroring
the backend's `authorize()` checks — the backend is still the source of
truth; the frontend gating is only to keep the UI honest about what a role
can do.

## Tech stack

- **Backend:** Node.js, TypeScript, Express, Prisma, PostgreSQL, Zod, JWT
  (`jsonwebtoken`), `bcryptjs`
- **Frontend:** React 18, TypeScript, Vite, React Router, axios
- **DevOps:** Docker (multi-stage builds for both services), Docker Compose

## Quick start (local, no Docker)

Prerequisites: Node.js 20+, npm, and a PostgreSQL instance (or Docker for the
DB only — see below).

```bash
# 1. Start Postgres only (recommended even for local, no-Docker dev)
docker compose up -d postgres
# → Postgres is now reachable at localhost:5433 (mapped from the
#   container's 5432, so it won't clash with any other local Postgres)

# 2. Backend
cd backend
cp .env.example .env
npm install
npm run prisma:migrate     # applies backend/prisma/migrations
npm run prisma:seed        # creates the 4 test users + demo customers/products/challans
npm run dev                 # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

No local Postgres/Docker at all? Point `DATABASE_URL` in `backend/.env` at
any reachable PostgreSQL instance (e.g. a free Neon/Supabase database) and
run the same `prisma:migrate` / `prisma:seed` / `dev` steps.

## Quick start (Docker Compose, full stack)

Builds and runs Postgres + backend + frontend together:

```bash
docker compose up -d --build
```

- Frontend: http://localhost:5173 (nginx serving the production Vite build)
- Backend: http://localhost:4000 (runs `prisma migrate deploy` automatically
  on container start, then `node dist/server.js`)
- Postgres: `localhost:5433` (mapped from the container's `5432`)

The backend container applies migrations on startup but does **not**
auto-seed (so it's safe to point at a real database). Seed demo data with:

```bash
docker compose exec backend npm run prisma:seed
```

To stop: `docker compose down` (add `-v` to also drop the Postgres volume).

> **Windows/Alpine note:** the backend's `Dockerfile` explicitly installs
> `openssl` and sets Prisma's `binaryTargets` to include
> `linux-musl-openssl-3.0.x` — `node:20-alpine` doesn't ship OpenSSL by
> default, which otherwise breaks Prisma's query engine at runtime with a
> "Could not parse schema engine response" error. This was hit and fixed
> during development (see `backend/Dockerfile` and
> `backend/prisma/schema.prisma`).

## Environment variables

**`backend/.env`** (see [backend/.env.example](backend/.env.example)):

| Variable | Purpose |
|---|---|
| `PORT` | Port the API listens on (default `4000`) |
| `NODE_ENV` | `development` / `production` |
| `DATABASE_URL` | PostgreSQL connection string (Prisma format) |
| `JWT_SECRET` | Signing secret for JWTs — **must** be changed for any real deployment |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `CORS_ORIGIN` | Allowed frontend origin for CORS |

**`frontend/.env`** (see [frontend/.env.example](frontend/.env.example)):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the backend API, e.g. `http://localhost:4000/api` |

`VITE_API_URL` is baked into the frontend bundle at **build time** (Vite
convention), so when building the frontend Docker image or deploying to
Vercel/Netlify, set it as a build-time env var / build arg, not a runtime one.

## Test login credentials

Created by `npm run prisma:seed` (backend/prisma/seed.ts):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@fundsroom.test` | `Admin@123` |
| Sales | `sales@fundsroom.test` | `Sales@123` |
| Warehouse | `warehouse@fundsroom.test` | `Warehouse@123` |
| Accounts | `accounts@fundsroom.test` | `Accounts@123` |

Seed also creates 3 demo customers, 4 demo products, and two demo challans
(one confirmed, one draft) so the app isn't empty on first login.

## API documentation

A ready-to-import Postman collection + local environment is in
[postman/](postman/):

- [Fundsroom-ERP.postman_collection.json](postman/Fundsroom-ERP.postman_collection.json)
- [Fundsroom-ERP-Local.postman_environment.json](postman/Fundsroom-ERP-Local.postman_environment.json)

Run **Auth → Login (Admin)** (or any role) first — its test script stores the
returned JWT in the `{{token}}` collection variable that every other request
uses. `Create customer` / `Create product` / `Create challan (Draft)` also
store the created record's id in collection variables so the rest of the
requests can be run straight through without manual copy-pasting. The
collection was verified end-to-end with `newman run` against a live instance
during development.

All endpoints (base path `/api`):

| Method | Path | Roles | Notes |
|---|---|---|---|
| POST | `/auth/login` | public | Returns `{ token, user }` |
| GET | `/auth/me` | any authenticated | |
| POST | `/auth/users` | Admin | Create a user for any role |
| GET | `/customers` | any authenticated | Paginated, `search`/`status`/`customerType`/`followUpDueBy` filters |
| POST | `/customers` | Admin, Sales | |
| GET | `/customers/:id` | any authenticated | Includes follow-up history |
| PUT | `/customers/:id` | Admin, Sales | |
| POST | `/customers/:id/follow-ups` | Admin, Sales | |
| GET | `/products` | any authenticated | Paginated, `search`/`category`/`lowStockOnly` filters |
| POST | `/products` | Admin, Warehouse | |
| GET | `/products/:id` | any authenticated | |
| PUT | `/products/:id` | Admin, Warehouse | |
| GET | `/products/:id/stock-movements` | any authenticated | |
| POST | `/products/:id/stock-movements` | Admin, Warehouse | Manual IN/OUT adjustment; rejects if it would take stock negative |
| GET | `/challans` | any authenticated | Paginated, `status`/`customerId` filters |
| POST | `/challans` | Admin, Sales | Creates as `DRAFT`; snapshots product name/SKU/price per line |
| GET | `/challans/:id` | any authenticated | |
| GET | `/challans/:id/invoice` | any authenticated | Streams a generated PDF invoice (`application/pdf`) |
| PUT | `/challans/:id` | Admin, Sales | Draft only |
| POST | `/challans/:id/confirm` | Admin, Sales | Atomically deducts stock per line; 400 if any line has insufficient stock |
| POST | `/challans/:id/cancel` | Admin, Sales | Draft → cancelled is a plain status flip; Confirmed → cancelled **restores stock** with compensating IN movements |

Every list endpoint returns `{ success, data, meta: { page, limit, total,
totalPages } }`; single-item endpoints return `{ success, data }`; errors
return `{ success: false, message, details? }` with the appropriate 4xx/5xx
status.

## Business logic notes

- **Stock never goes negative.** Both the challan-confirm flow and the manual
  stock-movement endpoint validate available stock inside a Prisma
  transaction before writing anything, and return `400` with a clear message
  if the requested quantity isn't available.
- **Challans snapshot product data.** `ChallanItem` stores
  `productNameSnapshot` / `productSkuSnapshot` / `unitPriceSnapshot` in
  addition to `productId`, so a challan's history is stable even if the
  underlying product is later renamed or repriced.
- **Confirming a challan is one atomic transaction:** stock availability is
  checked for every line, then every line's stock is decremented and an
  `OUT` `StockMovement` is logged, then the challan flips to `CONFIRMED` — all
  inside a single `prisma.$transaction`, so a mid-way failure leaves nothing
  partially applied.
- **Cancelling a confirmed challan restocks it:** each line gets a
  compensating `IN` movement (reason: `"Challan <number> cancelled - stock
  restored"`), so the movement ledger shows both the original deduction and
  its reversal rather than silently rewinding history.
- **Invoice PDF export** (bonus feature): `GET /api/challans/:id/invoice`
  streams a PDF built with [pdfkit](https://pdfkit.org/) from the challan's
  own snapshot data — customer details, line items, quantities, unit prices,
  and grand total — so the PDF matches what was actually confirmed even if
  the customer or product records changed afterwards. The title reflects
  status (`TAX INVOICE` for Confirmed, `PROFORMA INVOICE (DRAFT)` for Draft,
  `INVOICE (CANCELLED)` for Cancelled). The frontend's "Download Invoice"
  button on the challan detail page fetches it as a blob (since the request
  needs the `Authorization` header) and triggers a browser download.

## Deployment guide (Render / Vercel / Neon)

Not deployed for this submission (see [Assumptions](#assumptions)) — this is
the path to deploy for free without spending anything:

1. **Database — [Neon](https://neon.tech) or [Supabase](https://supabase.com)**
   (or Render's managed Postgres). Create a free Postgres instance and copy
   its connection string.
2. **Backend — [Render](https://render.com)** (or Railway/Fly.io): new **Web
   Service** from this repo, root directory `backend`. Build command
   `npm ci && npx prisma generate && npm run build`, start command
   `npx prisma migrate deploy && node dist/server.js`. Set env vars
   `DATABASE_URL` (from step 1), `JWT_SECRET` (generate a real secret —
   **do not reuse the local dev default**), `JWT_EXPIRES_IN=1d`,
   `CORS_ORIGIN` (the frontend's deployed URL, set after step 3), `PORT` is
   provided by Render automatically. After first deploy, run the seed once
   via Render's shell: `npm run prisma:seed`.
3. **Frontend — [Vercel](https://vercel.com)** (or Netlify): import this
   repo, root directory `frontend`, framework preset "Vite". Set the
   build-time env var `VITE_API_URL` to the backend's Render URL + `/api`
   (e.g. `https://fundsroom-backend.onrender.com/api`). Redeploy the backend
   once more with `CORS_ORIGIN` set to the resulting Vercel URL.
4. Alternatively, the whole stack can be deployed with the committed
   `docker-compose.yml` on any VM/host that can run Docker (a self-managed
   box, an AWS EC2 instance, etc.) — `docker compose up -d --build`, then run
   the seed via `docker compose exec backend npm run prisma:seed`.

## Assumptions

- Employees are provisioned by an Admin (`POST /auth/users`); there's no
  public sign-up, matching a real internal-tool ERP/CRM.
- "Add follow-up notes" is modeled as an append-only history
  (`FollowUp` rows linked to a `Customer`) in addition to the single `Notes`
  field the spec lists on the customer record — this reflects how follow-ups
  actually accumulate over a sales cycle rather than overwriting one note
  each time.
- Challan numbers are generated as `CH-<year>-<sequence>` from a running
  count of challans; this is fine at the scale of a single-warehouse
  distributor but isn't safe against very high concurrent write throughput
  (see limitations).
- Low-stock filtering (`GET /products?lowStockOnly=true`) is evaluated in
  the application layer rather than in SQL, since it's a column-to-column
  comparison (`currentStock <= minStockAlert`) that Prisma's query builder
  can't express directly. Acceptable at a distributor's product-catalog
  scale (tens/hundreds of SKUs), not at millions of rows.
- Per the assignment, actual cloud deployment was treated as the optional
  bonus it's described as; a full Docker Compose setup (Postgres + backend +
  frontend, multi-stage builds, migrations-on-start) is provided instead as
  the "prove it can run for real" artifact, verified locally end-to-end
  (including a full Playwright-driven browser pass through login → customer
  → product → challan-confirm with zero console errors).

## Known limitations / incomplete parts

- **Challan number generation** uses `count() + 1`, which has a race window
  under concurrent challan creation. A Postgres sequence or a `SELECT ... FOR
  UPDATE` on a counter row would close this gap; not done here since it's
  outside this assessment's expected concurrency scale.
- **No S3 image upload or GitHub Actions pipeline** — these were explicitly
  listed as bonus/optional in the spec and weren't built to keep scope to the
  core modules. (Invoice PDF export *is* implemented — see below.)
- **No automated test suite** (unit/integration tests) — verification for
  this submission was done via direct API smoke tests against a real
  Postgres instance, a full Playwright browser pass through every module,
  and a Newman run of the Postman collection, rather than a committed test
  suite.
- **Product images / rich media** are not modeled — the spec's core Product
  fields don't include one, and image upload is listed only as a bonus.
- **Search is substring/`ILIKE`-based**, not full-text — adequate at this
  data scale.
