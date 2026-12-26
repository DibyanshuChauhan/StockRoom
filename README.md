# StockRoom

<p align="center">
  <strong>A practical inventory and order management application</strong><br />
  Browse products, keep stock accurate, manage customer orders, and review sales from one workspace.
</p>

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white" />
  <img alt="npm" src="https://img.shields.io/badge/npm-packages-CB3837?logo=npm&logoColor=white" />
</p>

StockRoom is a small full-stack inventory and order management system. The browser app provides a workspace for products, orders, and sales summaries. An Express API validates requests and uses PostgreSQL as the source of truth for product stock, order history, and reports.

> **Project status:** runnable local development application. It does not include user accounts, authentication, authorization, or a production deployment configuration.

## Contents

- [What it does](#what-it-does)
- [How the pieces fit together](#how-the-pieces-fit-together)
- [Technology and packages](#technology-and-packages)
- [Run it locally](#run-it-locally)
- [Configuration](#configuration)
- [Database](#database)
- [API overview](#api-overview)
- [Project layout](#project-layout)
- [Important behavior and current boundaries](#important-behavior-and-current-boundaries)

## What it does

### Products and inventory

- Browse a product catalog with search, category filtering, sorting, and pagination.
- Add products and edit product details, price, category, and stock.
- See low-stock information on the dashboard. The current report considers stock **below 10** to be low.

### Orders

- Create an order for a customer with one or more products and quantities.
- Review the order list and open an order to see its customer, items, saved prices, and total.
- Move a pending order to **paid** or **cancelled**.
- Cancelling a pending order returns its quantities to inventory. A paid or cancelled order cannot be changed again.

### Dashboard

- Review monthly revenue from paid orders.
- See the top five products by paid-order revenue.
- Find products below the low-stock threshold.

### Reference data

Categories and customers are available to the product and order screens. In this version, they are read-only through the UI and API.

## How the pieces fit together

```mermaid
flowchart LR
  User[User in browser] --> UI[React UI<br/>Vite dev server]
  UI -->|JSON over HTTP| API[Express REST API]
  API --> Validate[Zod request validation]
  Validate --> Services[Controllers and SQL services]
  Services --> Pool[Shared pg connection pool]
  Pool --> DB[(PostgreSQL)]
  DB --> Products[Products and categories]
  DB --> Orders[Customers, orders, order items]
  DB --> Audit[Stock movement history]
  Services --> Reports[Paid revenue and low-stock reports]
```

### Typical order flow

```mermaid
sequenceDiagram
  actor User
  participant UI as React UI
  participant API as Express API
  participant DB as PostgreSQL
  User->>UI: Select customer, products, and quantities
  UI->>API: POST /api/orders (JSON)
  API->>API: Validate IDs and quantities
  API->>DB: Begin transaction, then check customer and stock
  API->>DB: Save order and price snapshots, then decrement stock
  API->>DB: Add stock movement records, then commit
  DB-->>UI: New order ID, status, timestamp, and total
```

The API calculates order prices from the database rather than trusting a price sent by the browser. Order creation and cancellation use transactions so an incomplete stock change is rolled back as a unit.

## Technology and packages

### Main technologies

| Technology | Role in StockRoom |
| --- | --- |
| [React](https://react.dev/) | Builds the interactive product, order, and dashboard screens from components. |
| [React Router](https://reactrouter.com/) | Client-side navigation between the four UI pages. |
| [Vite](https://vite.dev/) | Frontend development server and production bundler. It proxies `/api` to the backend during local development. |
| [Node.js](https://nodejs.org/) | JavaScript runtime for the frontend tooling and backend server. Use Node 20 or newer. |
| [Express](https://expressjs.com/) | Defines the REST endpoints and middleware pipeline. |
| [PostgreSQL](https://www.postgresql.org/) | Persistent relational database and enforcement of data constraints. |
| [npm](https://www.npmjs.com/) | Installs and manages dependencies separately in `frontend/` and `server/`. |
| CSS | The UI uses a project-owned stylesheet in `frontend/src/index.css`; it does not use a component framework or a utility-CSS framework. |

### Packages used directly

<p>
  <img alt="react 18" src="https://img.shields.io/badge/react-18.3-61DAFB?logo=react&logoColor=black" />
  <img alt="react-dom 18" src="https://img.shields.io/badge/react--dom-18.3-61DAFB?logo=react&logoColor=black" />
  <img alt="react-router-dom 6" src="https://img.shields.io/badge/react--router--dom-6.28-CA4245?logo=reactrouter&logoColor=white" />
  <img alt="vite 6" src="https://img.shields.io/badge/vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="vite react plugin 4" src="https://img.shields.io/badge/%40vitejs%2Fplugin--react-4-646CFF?logo=vite&logoColor=white" />
  <img alt="express 4" src="https://img.shields.io/badge/express-4-000000?logo=express&logoColor=white" />
  <img alt="pg 8" src="https://img.shields.io/badge/pg-8-4169E1?logo=postgresql&logoColor=white" />
  <img alt="dotenv 16" src="https://img.shields.io/badge/dotenv-16-ECD53F?logo=dotenv&logoColor=black" />
  <img alt="zod 3" src="https://img.shields.io/badge/zod-3-3E67B1?logo=zod&logoColor=white" />
</p>

| Package | Location | What it is used for |
| --- | --- | --- |
| `react` | Frontend | Component rendering and UI state. |
| `react-dom` | Frontend | Mounts the React app into the browser document. |
| `react-router-dom` | Frontend | Routes for `/products`, `/new-order`, `/orders`, and `/dashboard`. |
| `vite` | Frontend | Dev server, environment loading, API proxy, and production build. |
| `@vitejs/plugin-react` | Frontend | React support in Vite, including the JSX transform. |
| `express` | Server | HTTP server, route registration, JSON parsing, and error handling. |
| `pg` | Server | PostgreSQL connection pool and parameterized SQL queries. |
| `dotenv` | Server | Loads local settings from `server/.env`. |
| `zod` | Server | Validates and coerces product, order, and query input. |

The frontend currently uses hand-written CSS. Tailwind CSS and Autoprefixer are not part of the project’s active toolchain.

## Run it locally

### Prerequisites

- Node.js 20 or newer and npm.
- PostgreSQL 14 or newer, running locally or reachable from your machine.
- A PostgreSQL role that can connect to the `stockroom` database.

### 1. Prepare PostgreSQL

Create the database if it does not already exist:

```sql
CREATE DATABASE stockroom;
```

From the repository root, apply the schema and migrations in order:

```powershell
psql -d stockroom -f server/database/schema/starter.sql
psql -d stockroom -f server/database/migrations/001_stock_movements.sql
psql -d stockroom -f server/database/migrations/002_order_customer_created_index.sql
```

> **Important:** `starter.sql` drops and recreates the initial tables before adding sample records. Run it only against a new/dev database or when you intend to replace the existing data. The migrations add stock movement tracking and a customer/order lookup index.

### 2. Configure the backend

Create `server/.env` (it is ignored by Git) with your local PostgreSQL settings:

```dotenv
PORT=5000
PGHOST=localhost
PGPORT=5432
PGDATABASE=stockroom
PGUSER=postgres
PGPASSWORD=replace_with_your_local_postgres_password
DB_POOL_MAX=10
```

Use the username and password configured for your own PostgreSQL installation. Do not commit real credentials. The server can alternatively use a single `DATABASE_URL` value instead of the `PG*` variables.

### 3. Install dependencies

Open two terminals at the repository root.

**Terminal 1 — backend:**

```powershell
cd server
npm install
npm run dev
```

**Terminal 2 — frontend:**

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The Vite dev server forwards `/api` requests to `http://localhost:5000` by default.

### Verify the API

In a browser or terminal, visit:

```text
http://localhost:5000/health
```

Expected response:

```json
{"status":"ok"}
```

This health route confirms the API process is responding; database-backed routes additionally require valid PostgreSQL credentials and the schema/migrations above.

### Available commands

| Directory | Command | Purpose |
| --- | --- | --- |
| `frontend/` | `npm run dev` | Start Vite in development mode. |
| `frontend/` | `npm run build` | Create the optimized production bundle in `frontend/dist/`. |
| `frontend/` | `npm run preview` | Preview the most recent production build locally. |
| `server/` | `npm run dev` | Start the API with Node’s watch mode. |
| `server/` | `npm start` | Start the API without watch mode. |

## Configuration

| Variable | Used by | Default | Meaning |
| --- | --- | --- | --- |
| `PORT` | Server | `5000` | HTTP port for the Express API. |
| `DATABASE_URL` | Server | unset | Optional complete PostgreSQL connection string; when set, it takes precedence over the `PG*` settings. |
| `PGHOST` | Server | `localhost` | PostgreSQL host. |
| `PGPORT` | Server | `5432` | PostgreSQL port. |
| `PGDATABASE` | Server | `stockroom` | Database name. |
| `PGUSER` | Server | `postgres` | PostgreSQL login role. |
| `PGPASSWORD` | Server | unset | PostgreSQL password. |
| `DB_POOL_MAX` | Server | `10` | Maximum number of pooled PostgreSQL connections; must be a positive integer. |
| `VITE_API_URL` | Frontend | `/api` | Optional full frontend API base path/URL. |
| `VITE_BACKEND_ORIGIN` | Frontend dev server | `http://localhost:5000` | Optional target for Vite’s `/api` proxy. |

The backend loads `server/.env` relative to its own config module, so starting it from either `server/` or the repository root works. Existing process environment variables take precedence over values in `.env`.

## Database

```mermaid
erDiagram
  CATEGORIES o|--o{ PRODUCTS : classifies
  CUSTOMERS ||--o{ ORDERS : places
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : appears_in
  PRODUCTS ||--o{ STOCK_MOVEMENTS : tracks
  ORDERS o|--o{ STOCK_MOVEMENTS : records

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
    bigint order_id PK, FK
    bigint product_id PK, FK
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

### Why both order items and stock movements exist

- `order_items` is the historical receipt: it stores the product, quantity, and **unit price at order time**. Updating a product’s current price does not rewrite an existing order total.
- `stock_movements` is the stock audit trail: sales record a negative change, cancellations record a positive change linked to the order, and restocks can record a positive change without an order.
- PostgreSQL constraints protect important invariants such as nonnegative product stock, positive order quantities/prices, valid order statuses, and unique product/customer/category names.

## API overview

All endpoints return JSON. The backend validates inputs before querying the database. Validation errors return `400`, missing records return `404`, conflicts or invalid state changes return `409`, and unexpected server failures return a generic `500` response.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check whether the API process is responding. |
| `GET` | `/api/products` | Search, filter, sort, and paginate products. |
| `POST` | `/api/products` | Add a product. |
| `PATCH` | `/api/products/:id` | Update selected product fields. |
| `GET` | `/api/categories` | List categories for the UI. |
| `GET` | `/api/customers` | List customers for order creation. |
| `GET` | `/api/orders` | List orders and totals. |
| `POST` | `/api/orders` | Create an order and decrement stock. |
| `GET` | `/api/orders/:id` | Read one order with customer and item details. |
| `PATCH` | `/api/orders/:id/status` | Mark a pending order paid or cancelled. |
| `GET` | `/api/reports/summary` | Read monthly paid revenue, top products, and low-stock products. |

### Product query example

```text
GET /api/products?search=mouse&categoryId=2&sortBy=price&sortOrder=asc&limit=20&offset=0
```

Supported query fields: `search`, `categoryId`, `sortBy` (`name` or `price`), `sortOrder` (`asc` or `desc`), `limit` (1–100), and `offset` (0 or greater). Product list responses have `data`, `total`, `limit`, and `offset` fields.

### Create-order example

```http
POST /api/orders
Content-Type: application/json
```

```json
{
  "customerId": 1,
  "products": [
    { "productId": 3, "quantity": 2 },
    { "productId": 5, "quantity": 4 }
  ]
}
```

The client sends quantities and IDs, not authoritative prices. The server reads current product prices, saves price snapshots, checks available stock, and commits the order atomically. If a product is missing or stock is insufficient, the transaction rolls back.

For full request/response and database details, see [server/docs/API_DOCUMENTATION.md](./server/docs/API_DOCUMENTATION.md) and [server/docs/DATABASE_DOCUMENTATION.md](./server/docs/DATABASE_DOCUMENTATION.md).

## Project layout

```text
StockRoom/
├── README.md                     # This full-project guide
├── frontend/
│   ├── src/
│   │   ├── components/           # Sidebar, navbar, loading, errors, empty states, pagination
│   │   ├── hooks/                # Reusable product loading behavior
│   │   ├── pages/                # Products, new order, orders, dashboard
│   │   ├── services/             # Browser-side API calls
│   │   ├── utils/                # Shared display formatting
│   │   ├── App.jsx               # UI routes and shell
│   │   ├── main.jsx              # React entry point
│   │   └── index.css             # Project-owned styles
│   ├── index.html
│   ├── vite.config.js            # React plugin and API proxy
│   └── package.json
└── server/
    ├── database/
    │   ├── schema/               # Initial schema and sample data
    │   ├── migrations/           # Stock tracking and index migrations
    │   ├── seeds/                # Optional additional sample data
    │   └── queries/              # SQL learning/query exercises
    ├── docs/                     # API and database reference
    ├── src/
    │   ├── config/               # Environment and database configuration
    │   ├── controllers/          # HTTP request/response handlers
    │   ├── db/                   # Shared PostgreSQL pool
    │   ├── middleware/           # Error and not-found handling
    │   ├── routes/               # API route definitions
    │   ├── services/             # SQL and business operations
    │   ├── utils/                # Async route helper
    │   ├── validators/           # Zod request schemas
    │   ├── app.js                # Express app and middleware wiring
    │   └── server.js             # Listener and graceful shutdown
    ├── .env                     # Local-only settings (not committed)
    └── package.json
```

## Important behavior and current boundaries

- **Inventory safety:** creating an order checks and decrements stock inside a database transaction. Cancelling a pending order restores its quantities exactly once.
- **Price history:** order totals use saved `order_items.unit_price`, not the current catalog price.
- **Reporting:** revenue includes paid orders only; low stock means fewer than 10 units.
- **Database setup is separate:** the API does not automatically create a database or run SQL migrations at startup.
- **No authentication:** all API routes are currently unauthenticated. Keep the app on a trusted local/development network; do not expose it publicly without adding access control and deployment hardening.
- **No automated test or lint script is currently defined** in either package. The frontend does provide `npm run build`.

## Further reading

- [Backend API reference](./server/docs/API_DOCUMENTATION.md)
- [Database behavior and constraints](./server/docs/DATABASE_DOCUMENTATION.md)
- [Performance notes and index exercise](./server/PERFORMANCE.md)
- [Database relationship diagram](./server/database/diagrams/er-diagram.md)

---

<p align="center">Built for clear, dependable inventory workflows.</p>
