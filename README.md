# Mini ERP + CRM Operations Portal

A small ERP/CRM system for a wholesale/distribution company: customers (CRM),
products & inventory, sales challans with stock-aware confirmation and PDF
invoice export, and role-based access for Admin / Sales / Warehouse /
Accounts teams.

> **Looking for a deep dive?** [docs/CODE_WALKTHROUGH.pdf](docs/CODE_WALKTHROUGH.pdf)
> is a comprehensive, file-by-file walkthrough of the entire codebase — every
> backend module, every frontend component, the Prisma schema, and configuration options.

---

## Table of Contents

- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Deployment & Cloud Hosting](#deployment--cloud-hosting)
- [Quick Start (Local Development)](#quick-start-local-development)
- [Quick Start (Docker Compose)](#quick-start-docker-compose)
- [Environment Variables](#environment-variables)
- [Demo Credentials](#demo-credentials)
- [API Documentation](#api-documentation)
- [Business Logic & Security](#business-logic--security)
- [Design Decisions](#design-decisions)
- [Technical Considerations & Roadmap](#technical-considerations--roadmap)

---

## Architecture

```
mini-erp-crm/
├── backend/            Express + TypeScript + Prisma (PostgreSQL) REST API
├── frontend/           React 18 + Vite + TypeScript Admin Dashboard
├── postman/            Postman API Collection + Environment configuration
├── docs/               Codebase Architecture & Walkthrough PDF
├── render.yaml         Render Blueprint configuration
└── docker-compose.yml  Production multi-container orchestration
```

**Backend Architecture:** Clean 4-layer architecture: `Routes → Controllers (HTTP binding) → Services (Business logic & Prisma transactions) → Prisma Client (PostgreSQL)`. Zod schemas validate every incoming request body, query parameter, and path variable before controller execution ([validate.middleware.ts](backend/src/middleware/validate.middleware.ts)). Centralized error handling ([error.middleware.ts](backend/src/middleware/error.middleware.ts)) maps application exceptions and database errors to standardized JSON responses.

**Authentication & Authorization:** Secure JWT bearer tokens issued upon login. `authenticate` middleware verifies tokens and populates `req.user`, while `authorize(...roles)` middleware enforces route-level role checks ([auth.middleware.ts](backend/src/middleware/auth.middleware.ts), [role.middleware.ts](backend/src/middleware/role.middleware.ts)). User provisioning is restricted to Admin users (`POST /api/auth/users`).

**Data Model** ([schema.prisma](backend/prisma/schema.prisma)): Includes `User`, `Customer`, `FollowUp` (append-only customer interaction logs), `Product`, `StockMovement` (audit-logged inventory ledger), `Challan`, and `ChallanItem` (stores historical **snapshots** of product names, SKUs, and unit prices at creation time so financial records remain immutable over time).

**Frontend UI:** React Router 6 wrapped in a `ProtectedRoute` system, stateful `AuthContext` with persistent session management, and a centralized Axios client. UI affordances (Add/Edit buttons, stock adjustment dialogs, challan confirmation) adapt dynamically based on user role permissions ([utils/permissions.ts](frontend/src/utils/permissions.ts)).

---

## Tech Stack

- **Backend:** Node.js 20, TypeScript, Express, Prisma ORM, PostgreSQL, Zod, JWT (`jsonwebtoken`), `bcryptjs`, PDFKit
- **Frontend:** React 18, TypeScript, Vite, React Router 6, Axios, Lucide Icons
- **DevOps & Cloud:** Docker, Docker Compose, Nginx, Vercel, Render, Neon PostgreSQL

---

## Deployment & Cloud Hosting

The portal is designed for high-availability deployment using modern cloud infrastructure:

- **Database:** [Neon PostgreSQL](https://neon.tech) (Serverless, auto-scaling PostgreSQL)
- **Backend API:** [Render](https://render.com) (Node.js Web Service with automated migrations)
- **Frontend UI:** [Vercel](https://vercel.com) (Vite SPA with global edge delivery and client-side routing rewrites via [frontend/vercel.json](frontend/vercel.json))

### Live Cloud Architecture

```
User Browser ──> Vercel CDN (Frontend SPA) ──> Render Web Service (Express API) ──> Neon PostgreSQL (Database)
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 20+
- npm 10+
- PostgreSQL 16 instance (or Docker)

```bash
# 1. Start local PostgreSQL container (optional host port 5433 mapping)
docker compose up -d postgres

# 2. Setup Backend API
cd backend
cp .env.example .env
npm install
npm run prisma:migrate     # Applies database migrations
npm run prisma:seed        # Seeds default admin/roles & demo data
npm run dev                 # Runs server at http://localhost:4000

# 3. Setup Frontend Dashboard (in a new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # Runs dashboard at http://localhost:5173
```

---

## Quick Start (Docker Compose)

Builds and runs PostgreSQL, Backend API, and Nginx Frontend concurrently:

```bash
docker compose up -d --build
```

- **Frontend Dashboard:** http://localhost:5173 (Nginx serving production Vite bundle)
- **Backend API:** http://localhost:4000 (Applies `prisma migrate deploy` on container boot)
- **PostgreSQL Database:** `localhost:5433` (mapped from container `5432`)

To seed initial demo data in Docker:
```bash
docker compose exec backend npm run prisma:seed
```

---

## Environment Variables

**`backend/.env`** (Reference: [backend/.env.example](backend/.env.example)):

| Variable | Purpose |
|---|---|
| `PORT` | API server port (default: `4000`) |
| `NODE_ENV` | `development` / `production` |
| `DATABASE_URL` | PostgreSQL connection string (Prisma format) |
| `JWT_SECRET` | Secret key used for signing JWT authentication tokens |
| `JWT_EXPIRES_IN` | Token duration (e.g. `1d`) |
| `CORS_ORIGIN` | Allowed cross-origin domains (supports comma-separated values or `*`) |

**`frontend/.env`** (Reference: [frontend/.env.example](frontend/.env.example)):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base API URL endpoint, e.g. `http://localhost:4000/api` |

---

## Demo Credentials

Seeded via `npm run prisma:seed` ([backend/prisma/seed.ts](backend/prisma/seed.ts)):

| Role | Email | Password | Allowed Capabilities |
|---|---|---|---|
| **Admin** | `admin@fundsroom.test` | `Admin@123` | Full System Access, User Provisioning |
| **Sales** | `sales@fundsroom.test` | `Sales@123` | CRM Customers, Follow-ups, Create/Confirm Challans |
| **Warehouse** | `warehouse@fundsroom.test` | `Warehouse@123` | Product Management, Stock Movement Ledger (IN/OUT) |
| **Accounts** | `accounts@fundsroom.test` | `Accounts@123` | Read-only Access, Challan & PDF Invoice Export |

---

## API Documentation

A Postman collection with environment setup is available in the [postman/](postman/) directory:

- [Fundsroom-ERP.postman_collection.json](postman/Fundsroom-ERP.postman_collection.json)
- [Fundsroom-ERP-Local.postman_environment.json](postman/Fundsroom-ERP-Local.postman_environment.json)

### Core API Endpoints (Base Path: `/api`)

| Method | Path | Access Roles | Description |
|---|---|---|---|
| `POST` | `/auth/login` | Public | Authenticates user and returns JWT + user profile |
| `GET` | `/auth/me` | Authenticated | Fetches current user session profile |
| `POST` | `/auth/users` | Admin | Provisions a new employee account |
| `GET` | `/customers` | Authenticated | Paginated customer list with search & status filters |
| `POST` | `/customers` | Admin, Sales | Registers a new CRM customer |
| `GET` | `/customers/:id` | Authenticated | Fetches customer details & complete follow-up log |
| `PUT` | `/customers/:id` | Admin, Sales | Updates customer details |
| `POST` | `/customers/:id/follow-ups` | Admin, Sales | Adds a new timestamped interaction note |
| `GET` | `/products` | Authenticated | Paginated inventory list with category & low-stock alerts |
| `POST` | `/products` | Admin, Warehouse | Creates a new product catalog item |
| `GET` | `/products/:id` | Authenticated | Fetches single product details |
| `PUT` | `/products/:id` | Admin, Warehouse | Updates product master record |
| `GET` | `/products/:id/stock-movements` | Authenticated | Retrieves audit ledger of stock adjustments |
| `POST` | `/products/:id/stock-movements` | Admin, Warehouse | Performs manual stock IN/OUT adjustments |
| `GET` | `/challans` | Authenticated | Paginated delivery challan list with status filtering |
| `POST` | `/challans` | Admin, Sales | Creates a draft challan with snapshot price lock |
| `GET` | `/challans/:id` | Authenticated | Fetches detailed challan record |
| `GET` | `/challans/:id/invoice` | Authenticated | Streams generated PDF tax invoice (`application/pdf`) |
| `PUT` | `/challans/:id` | Admin, Sales | Updates draft challan line items |
| `POST` | `/challans/:id/confirm` | Admin, Sales | Atomically deducts stock & confirms delivery |
| `POST` | `/challans/:id/cancel` | Admin, Sales | Cancels draft or restores stock for confirmed challans |

---

## Business Logic & Security

- **Strict Inventory Protection:** Stock quantities are validated within database transactions. Operations that would reduce stock below zero are immediately rejected with a `400 Bad Request`.
- **Immutable Financial Records:** When a delivery challan is created, line items capture an immutable snapshot of `productName`, `SKU`, and `unitPrice`. Subsequent updates to product catalog pricing do not alter past transactions.
- **Atomic Stock Deduction:** Challan confirmation executes inside a single `prisma.$transaction`. Inventory availability is verified across all items simultaneously before stock is decremented and `OUT` audit movements are recorded.
- **Compensating Stock Restores:** Cancelling a confirmed delivery challan automatically logs compensating `IN` stock movements (`"Challan <number> cancelled - stock restored"`), preserving audit ledger history without deleting transaction logs.
- **On-the-Fly PDF Invoice Generation:** Invoices are dynamically compiled using PDFKit from captured transaction snapshots, outputting formal Tax/Proforma Invoices directly as downloadable binary streams.

---

## Design Decisions

- **Append-Only Interaction Log:** Customer follow-ups are stored in a relational `FollowUp` table linked to the `Customer`, preserving complete sales conversation history over time.
- **Containerized Multi-Stage Builds:** Dockerfiles use multi-stage builds (`base`, `builder`, `runner`) to minimize final image size and enforce security best practices.
- **OpenSSL Compatibility:** Backend Docker configurations explicitly bundle OpenSSL dependencies required by Alpine Linux environments for reliable Prisma query engine execution.

---

## Technical Considerations & Roadmap

- **Sequential Challan Numbering:** Challan identifiers use a standard sequential naming convention (`CH-<year>-<sequence>`). High-concurrency enterprise deployments can incorporate Postgres sequence generators or row-level locking.
- **Cloud Object Storage:** Current architecture stores document assets as dynamic streams; S3/GCS drivers can be integrated for static document archiving.
- **Full-Text Search:** Text filtering uses optimized database indexing and substring matching (`ILIKE`), which can be upgraded to PostgreSQL full-text search (`tsvector`) for multi-million row catalogs.
