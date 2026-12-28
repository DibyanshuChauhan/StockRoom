# 📦 StockRoom

<p align="center">
  <strong>A practical, full-stack inventory and order management demo.</strong><br />
  Track products, manage stock, create customer orders, and review sales from a clean React interface backed by Express and PostgreSQL.
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" />
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="Node.js 20+" src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white" />
  <img alt="Express 4" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" />
  <img alt="PostgreSQL 14+" src="https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white" />
  <img alt="License not specified" src="https://img.shields.io/badge/license-not%20specified-lightgrey" />
</p>

> [!IMPORTANT]
> StockRoom is a local development/demo project. It currently has **no authentication or authorization** and is **not configured for production deployment**. Do not expose it to an untrusted network.

## 📚 Table of contents

- [✨ What StockRoom does](#-what-stockroom-does)
- [🧭 Application tour](#-application-tour)
- [🧱 Architecture](#-architecture)
- [🗃️ Data model and ER diagram](#️-data-model-and-er-diagram)
- [🛠️ Technology stack](#️-technology-stack)
- [📦 npm packages explained](#-npm-packages-explained)
- [📁 Project structure](#-project-structure)
- [🚀 Getting started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Create and initialize the database](#1-create-and-initialize-the-database)
  - [Configure the backend](#2-configure-the-backend)
  - [Install dependencies and run](#3-install-dependencies-and-run)
- [⚙️ Scripts and configuration](#️-scripts-and-configuration)
- [🔌 API reference at a glance](#-api-reference-at-a-glance)
- [🔄 Order and inventory lifecycle](#-order-and-inventory-lifecycle)
- [🔒 Data integrity and safety](#-data-integrity-and-safety)
- [📖 More documentation](#-more-documentation)
- [⚠️ Current limitations](#️-current-limitations)
- [🤝 Contributing](#-contributing)

## ✨ What StockRoom does

StockRoom is a small inventory and order management system. Its interface is a React single-page app; its API is an Express service; PostgreSQL stores the durable business data.

- **Products:** search by text, filter by category, sort by supported fields, paginate, create, and edit products.
- **Orders:** create an order for a customer, inspect saved items and prices, and move pending orders to paid or cancelled.
- **Inventory:** order creation reduces available stock; cancelling a pending order restores it. Stock changes are recorded in movement history.
- **Dashboard:** review monthly revenue from paid orders, top products by paid-order revenue, and products with fewer than 10 units in stock.
- **Customers and categories:** browse searchable, paginated customer records and use category data in product/order workflows.

## 🧭 Application tour

| Area | What you can do | Important behavior |
| --- | --- | --- |
| Products | Search/filter/sort the catalog; add or edit a product | Category is optional; price must be positive and stock cannot be negative. |
| New Order | Choose a customer and product quantities | The server uses current database prices and checks stock before saving. |
| Orders | Browse orders and inspect order details | Only pending orders can be marked paid or cancelled. |
| Dashboard | Review revenue, top products, and low-stock items | Revenue and top-product reporting include paid orders only. |
| Customers / categories | Supply records to order and product workflows | These are browse/workflow capabilities, not full administration screens. |

## 🧱 Architecture

```mermaid
flowchart LR
    U[Person using browser] -->|React UI| FE[Frontend<br/>React + React Router]
    FE -->|/api requests| V[Vite dev proxy]
    V -->|HTTP JSON| API[Express API<br/>routes → controllers → services]
    API -->|parameterized SQL| PG[(PostgreSQL<br/>pg connection pool)]
    API -->|JSON responses| FE
```

The frontend is served by Vite during development. Vite forwards `/api` traffic to the backend (default `http://localhost:8000`). The backend validates incoming data with Zod, runs business operations through service modules, and uses a shared `pg.Pool` for PostgreSQL access. The frontend does not connect directly to the database.

## 🗃️ Data model and ER diagram

```mermaid
erDiagram
    CATEGORIES o|--o{ PRODUCTS : classifies
    CUSTOMERS ||--o{ ORDERS : places
    ORDERS ||--o{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : included_in
    PRODUCTS ||--o{ STOCK_MOVEMENTS : changes
    ORDERS o|--o{ STOCK_MOVEMENTS : may_explain

    CATEGORIES {
        bigint id PK
        text name UK
    }
    PRODUCTS {
        bigint id PK
        bigint category_id FK
        text name UK
        numeric price
        integer stock
    }
    CUSTOMERS {
        bigint id PK
        text name
        text email UK
        text city
    }
    ORDERS {
        bigint id PK
        bigint customer_id FK
        text status
        timestamptz created_at
    }
    ORDER_ITEMS {
        bigint order_id PK
        bigint product_id PK
        integer quantity
        numeric unit_price
    }
    STOCK_MOVEMENTS {
        bigint id PK
        bigint product_id FK
        integer quantity_change
        text reason
        bigint order_id FK
        timestamptz created_at
    }
```

`order_items` resolves the many-to-many relationship between orders and products. Its `unit_price` is a **snapshot** from order time, so historical totals do not change when a product's current price changes. `stock_movements` is an audit-style history: sales use negative changes, cancellation restorations use positive changes, and restocks may be unlinked to an order. The `stock_movements.order_id` relationship is optional (the database column is nullable). The starter schema creates the first five tables; migration `001_stock_movements.sql` adds movement history.

## 🛠️ Technology stack

| Layer | Technology | Role in this project |
| --- | --- | --- |
| UI | React 18 | Component-based pages and reusable interface elements. |
| Routing | React Router 6 | Client-side navigation between application views. |
| Dev server/build | Vite 6 | Local frontend server, `/api` proxy, and production asset build. |
| Styling | Project-owned CSS | Layout, colors, responsive behavior, and UI states; no CSS framework dependency. |
| Runtime | Node.js 20+ | Runs the backend and its native watch mode. |
| HTTP API | Express 4 | API routing, middleware, and JSON request/response handling. |
| Validation | Zod 3 | Request payload validation before business operations. |
| Database | PostgreSQL 14+ | Relational source of truth and transaction support. |
| Database client | `pg` 8 | Connection pool and parameterized SQL queries. |
| Environment config | `dotenv` 16 | Loads backend settings from `server/.env`. |
| Package management | npm | Separate dependency manifests and lockfiles in `frontend/` and `server/`. |

## 📦 npm packages explained

Install the frontend and backend independently. Their lockfiles pin the dependency trees for reproducible npm installs.

### Frontend (`frontend/package.json`)

| Package | Kind | Why it is used |
| --- | --- | --- |
| `react` | Runtime | Defines components and manages the UI's state/rendering. |
| `react-dom` | Runtime | Mounts the React application into the browser DOM. |
| `react-router-dom` | Runtime | Provides browser routes and navigation for the single-page app. |
| `vite` | Development/build | Starts the frontend server and produces the optimized build. |
| `@vitejs/plugin-react` | Development/build | Integrates React's JSX and development transforms with Vite. |

### Backend (`server/package.json`)

| Package | Kind | Why it is used |
| --- | --- | --- |
| `express` | Runtime | Creates the HTTP API, mounts routes, and runs middleware. |
| `pg` | Runtime | Provides PostgreSQL connectivity through a reusable connection pool. |
| `zod` | Runtime | Validates and constrains API input before database work. |
| `dotenv` | Runtime | Reads local environment configuration from `server/.env`. |

The project does **not** declare an ORM, frontend UI framework, icon package, or test runner. The badges above use shields.io images and do not add npm dependencies.

## 📁 Project structure

```text
StockRoom/
├── README.md
├── DEMO GUIDE.md                     # Guided demo walkthrough
├── frontend/
│   ├── package.json                  # UI dependencies and scripts
│   ├── vite.config.js                # Vite setup and API proxy
│   └── src/
│       ├── App.jsx                   # App shell and client-side routes
│       ├── components/               # Sidebar, navbar, pagination, UI states
│       ├── hooks/                    # Product data hook
│       ├── pages/                    # Products, New Order, Orders, Dashboard
│       ├── services/                 # API client and feature service wrappers
│       └── utils/                    # Shared formatting helpers
└── server/
    ├── package.json                  # API dependencies and scripts
    ├── .env.example                  # Backend configuration template
    ├── PERFORMANCE.md                # Separate indexing/benchmark exercise
    ├── docs/                         # API and database references
    ├── database/
    │   ├── schema/starter.sql        # Initial schema and demo records
    │   ├── migrations/               # Stock movements and indexes
    │   ├── seeds/                    # Optional demo seed data
    │   ├── queries/drills.sql        # Annotated SQL exercises
    │   └── diagrams/                 # ER diagram source
    └── src/
        ├── app.js / server.js        # Express setup and HTTP lifecycle
        ├── config/ / db/             # Environment and connection pool
        ├── routes/                   # API route declarations
        ├── controllers/              # HTTP request handlers
        ├── services/                 # Database/business operations
        ├── validators/               # Zod request schemas
        └── middleware/               # Error and not-found handling
```

## 🚀 Getting started

### Prerequisites

- Node.js 20 or newer and npm.
- PostgreSQL 14 or newer, plus `psql` (or an equivalent SQL client).

### 1. Create and initialize the database

Create a development database:

```sql
CREATE DATABASE stockroom;
```

From the repository root, load the starter schema and apply migrations in numeric order:

```powershell
psql -d stockroom -v ON_ERROR_STOP=1 -f server/database/schema/starter.sql
psql -d stockroom -v ON_ERROR_STOP=1 -f server/database/migrations/001_stock_movements.sql
psql -d stockroom -v ON_ERROR_STOP=1 -f server/database/migrations/002_order_customer_created_index.sql
psql -d stockroom -v ON_ERROR_STOP=1 -f server/database/migrations/003_order_created_id_index.sql
```

> [!WARNING]
> `starter.sql` drops and recreates the application's tables. Run it only against a new or disposable development database; rerunning it deletes existing data.

### 2. Configure the backend

Copy `server/.env.example` to `server/.env` and set local PostgreSQL credentials. Do not commit `server/.env`.

```dotenv
PORT=8000
PGHOST=localhost
PGPORT=5432
PGDATABASE=stockroom
PGUSER=postgres
PGPASSWORD=your_local_password
DB_POOL_MAX=10
STOCKROOM_READ_ONLY=false
```

Alternatively, set `DATABASE_URL` to a PostgreSQL connection string. When present, it takes precedence over individual `PG*` settings.

### 3. Install dependencies and run

Open two terminals from the repository root.

**Terminal 1 — API**

```powershell
cd server
npm install
npm run dev
```

**Terminal 2 — frontend**

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). The frontend proxies `/api` calls to `http://localhost:8000` by default. The API process health endpoint is `http://localhost:8000/health` and should return:

```json
{"status":"ok"}
```

The health endpoint confirms that the API process responds; it does **not** verify database connectivity. Database-backed screens also require valid credentials and the initialized schema.

## ⚙️ Scripts and configuration

### npm scripts

| Directory | Command | Description |
| --- | --- | --- |
| `frontend/` | `npm run dev` | Start Vite's development server. |
| `frontend/` | `npm run build` | Build frontend assets into `frontend/dist/`. |
| `frontend/` | `npm run preview` | Preview the latest frontend build locally. |
| `server/` | `npm run dev` | Start the API with Node.js watch mode. |
| `server/` | `npm start` | Start the API without watch mode. |

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8000` | Express server port. |
| `DATABASE_URL` | unset | Optional full PostgreSQL URL; overrides the individual `PG*` values. |
| `PGHOST` | `localhost` | Database host. |
| `PGPORT` | `5432` | Database port. |
| `PGDATABASE` | `stockroom` | Database name. |
| `PGUSER` | `postgres` | Database role/user. |
| `PGPASSWORD` | unset | Database password. |
| `DB_POOL_MAX` | `10` | Maximum pool size; must be a positive integer. |
| `STOCKROOM_READ_ONLY` | `false` | When `true`, non-read HTTP requests are rejected with `403`. |
| `VITE_BACKEND_ORIGIN` | `http://localhost:8000` | Target for Vite's `/api` development proxy. |
| `VITE_API_URL` | `/api` | Optional API base URL used by the frontend. |

The backend loads `server/.env` relative to its config module. Environment variables already present in the process take precedence over `.env` values.

## 🔌 API reference at a glance

All endpoints exchange JSON. Validation errors return `400`; missing records return `404`; conflicts and invalid state transitions return `409`; read-only mode rejects writes with `403`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | API process health. |
| `GET` | `/api/products` | Search, filter, sort, and paginate products. |
| `POST` | `/api/products` | Create a product. |
| `PATCH` | `/api/products/:id` | Update supplied product fields. |
| `GET` | `/api/categories` | List categories. |
| `GET` | `/api/customers` | Search and paginate customers. |
| `GET` | `/api/orders` | List paginated orders. |
| `POST` | `/api/orders` | Create an order and decrement stock transactionally. |
| `GET` | `/api/orders/:id` | Read order details and saved item prices. |
| `PATCH` | `/api/orders/:id/status` | Mark a pending order paid or cancelled. |
| `GET` | `/api/reports/summary` | Paid revenue, top products, and low-stock products. |

Product/customer/order list endpoints support pagination. Product sort fields are allow-listed, and user-provided values are passed as SQL parameters. For query parameters, payloads, response examples, and status details, see [API documentation](server/docs/API_DOCUMENTATION.md).

## 🔄 Order and inventory lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: create order
    Pending --> Paid: mark paid
    Pending --> Cancelled: cancel and restore stock
    Paid --> [*]
    Cancelled --> [*]
```

Order creation checks stock, reads product prices from PostgreSQL, writes the order and item price snapshots, decrements stock, and records movements as one transaction. If any item cannot be fulfilled, the transaction rolls back. Cancellation locks the pending order, restores item quantities, records positive movements, and changes the status in a transaction. Paid/cancelled orders cannot be transitioned again.

## 🔒 Data integrity and safety

- PostgreSQL is the source of truth; the API is the only application layer that accesses it.
- Database constraints enforce unique product names/customer emails, valid order statuses, positive prices and quantities, and nonnegative stock.
- Order item price snapshots preserve historical totals when catalog prices change.
- Parameterized SQL protects values; product sort fields are explicitly allow-listed.
- Order creation/cancellation keep related writes atomic. Cancellation's order lock prevents duplicate restorations.
- The optional read-only flag is a demo/benchmark guardrail, **not** an authentication or authorization system.

## 📖 More documentation

- [Demo guide](<DEMO GUIDE.md>) — a guided walkthrough of the app.
- [API documentation](server/docs/API_DOCUMENTATION.md) — complete endpoint reference.
- [Database documentation](server/docs/DATABASE_DOCUMENTATION.md) — schema, invariants, and transaction notes.
- [Performance and indexing exercise](server/PERFORMANCE.md) — benchmark setup and query plans. Keep synthetic `stockroom_performance` data separate from the normal development/demo database.
- [ER diagram source](server/database/diagrams/er-diagram.md) — standalone Mermaid schema diagram.

## ⚠️ Current limitations

This project is intended for local development and demonstration. It does not currently provide authentication, authorization, payment processing, deployment configuration, automated tests, or a complete customer/category administration workflow. The read-only setting is not a substitute for production security.

## 🤝 Contributing

For a change, keep frontend and backend dependencies in their respective package manifests and commit the matching lockfile updates. Preserve the database migration order and document API/schema behavior changes in the relevant files under `server/docs/`. There is currently no automated test script defined in either npm package.
