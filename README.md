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
- [Detailed developer reference](#detailed-developer-reference)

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

The frontend currently uses hand-written CSS. Tailwind CSS and Autoprefixer are not part of the projectâ€™s active toolchain.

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
psql -d stockroom -f server/database/migrations/003_order_created_id_index.sql
```

> **Important:** `starter.sql` drops and recreates the initial tables before adding sample records. Run it only against a new/dev database or when you intend to replace the existing data. The migrations add stock movement tracking and a customer/order lookup index.

### 2. Configure the backend

Create `server/.env` (it is ignored by Git) with your local PostgreSQL settings:

```dotenv
PORT=8000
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

**Terminal 1 â€” backend:**

```powershell
cd server
npm install
npm run dev
```

**Terminal 2 â€” frontend:**

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The Vite dev server forwards `/api` requests to `http://localhost:8000` by default.

### Verify the API

In a browser or terminal, visit:

```text
http://localhost:8000/health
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
| `server/` | `npm run dev` | Start the API with Nodeâ€™s watch mode. |
| `server/` | `npm start` | Start the API without watch mode. |

## Configuration

| Variable | Used by | Default | Meaning |
| --- | --- | --- | --- |
| `PORT` | Server | `8000` | HTTP port for the Express API. |
| `DATABASE_URL` | Server | unset | Optional complete PostgreSQL connection string; when set, it takes precedence over the `PG*` settings. |
| `PGHOST` | Server | `localhost` | PostgreSQL host. |
| `PGPORT` | Server | `5432` | PostgreSQL port. |
| `PGDATABASE` | Server | `stockroom` | Database name. |
| `PGUSER` | Server | `postgres` | PostgreSQL login role. |
| `PGPASSWORD` | Server | unset | PostgreSQL password. |
| `DB_POOL_MAX` | Server | `10` | Maximum number of pooled PostgreSQL connections; must be a positive integer. |
| `STOCKROOM_READ_ONLY` | Server | `false` / unset | When `true`, reject non-read requests with HTTP 403. Enable when browsing the performance database to preserve its dataset. |
| `VITE_API_URL` | Frontend | `/api` | Optional full frontend API base path/URL. |
| `VITE_BACKEND_ORIGIN` | Frontend dev server | `http://localhost:8000` | Optional target for Viteâ€™s `/api` proxy. |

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

- `order_items` is the historical receipt: it stores the product, quantity, and **unit price at order time**. Updating a productâ€™s current price does not rewrite an existing order total.
- `stock_movements` is the stock audit trail: sales record a negative change, cancellations record a positive change linked to the order, and restocks can record a positive change without an order.
- PostgreSQL constraints protect important invariants such as nonnegative product stock, positive order quantities/prices, valid order statuses, and unique product/customer/category names.

## API overview

All endpoints return JSON. The backend validates inputs before querying the database. Validation errors return `400`, missing records return `404`, conflicts or invalid state changes return `409`, the read-only performance API rejects writes with `403`, and unexpected server failures return a generic `500` response.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check whether the API process is responding. |
| `GET` | `/api/products` | Search, filter, sort, and paginate products. |
| `POST` | `/api/products` | Add a product. |
| `PATCH` | `/api/products/:id` | Update selected product fields. |
| `GET` | `/api/categories` | List categories for the UI. |
| `GET` | `/api/customers?search=&limit=50&offset=0` | Search/page customers for order creation; returns `{data,total,limit,offset}`. |
| `GET` | `/api/orders?limit=50&offset=0` | Return a bounded page of orders and totals. |
| `POST` | `/api/orders` | Create an order and decrement stock. |
| `GET` | `/api/orders/:id` | Read one order with customer and item details. |
| `PATCH` | `/api/orders/:id/status` | Mark a pending order paid or cancelled. |
| `GET` | `/api/reports/summary` | Read monthly paid revenue, top products, and low-stock products. |

### Product query example

```text
GET /api/products?search=mouse&categoryId=2&sortBy=price&sortOrder=asc&limit=20&offset=0
```

Supported query fields: `search`, `categoryId`, `sortBy` (`name` or `price`), `sortOrder` (`asc` or `desc`), `limit` (1â€“100), and `offset` (0 or greater). Product list responses have `data`, `total`, `limit`, and `offset` fields.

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
â”œâ”€â”€ README.md                     # This full-project guide
â”œâ”€â”€ frontend/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ components/           # Sidebar, navbar, loading, errors, empty states, pagination
â”‚   â”‚   â”œâ”€â”€ hooks/                # Reusable product loading behavior
â”‚   â”‚   â”œâ”€â”€ pages/                # Products, new order, orders, dashboard
â”‚   â”‚   â”œâ”€â”€ services/             # Browser-side API calls
â”‚   â”‚   â”œâ”€â”€ utils/                # Shared display formatting
â”‚   â”‚   â”œâ”€â”€ App.jsx               # UI routes and shell
â”‚   â”‚   â”œâ”€â”€ main.jsx              # React entry point
â”‚   â”‚   â””â”€â”€ index.css             # Project-owned styles
â”‚   â”œâ”€â”€ index.html
â”‚   â”œâ”€â”€ vite.config.js            # React plugin and API proxy
â”‚   â””â”€â”€ package.json
â””â”€â”€ server/
    â”œâ”€â”€ database/
    â”‚   â”œâ”€â”€ schema/               # Initial schema and sample data
    â”‚   â”œâ”€â”€ migrations/           # Stock tracking and index migrations
    â”‚   â”œâ”€â”€ seeds/                # Optional additional sample data
    â”‚   â””â”€â”€ queries/              # SQL learning/query exercises
    â”œâ”€â”€ docs/                     # API and database reference
    â”œâ”€â”€ src/
    â”‚   â”œâ”€â”€ config/               # Environment and database configuration
    â”‚   â”œâ”€â”€ controllers/          # HTTP request/response handlers
    â”‚   â”œâ”€â”€ db/                   # Shared PostgreSQL pool
    â”‚   â”œâ”€â”€ middleware/           # Error and not-found handling
    â”‚   â”œâ”€â”€ routes/               # API route definitions
    â”‚   â”œâ”€â”€ services/             # SQL and business operations
    â”‚   â”œâ”€â”€ utils/                # Async route helper
    â”‚   â”œâ”€â”€ validators/           # Zod request schemas
    â”‚   â”œâ”€â”€ app.js                # Express app and middleware wiring
    â”‚   â””â”€â”€ server.js             # Listener and graceful shutdown
    â”œâ”€â”€ .env                     # Local-only settings (not committed)
    â””â”€â”€ package.json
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

## Detailed developer reference

This section expands on the runnable setup above and records the behavior in the current source tree. The original assignment PDF was not present in the repository during this documentation pass; the implementation and the checked-in SQL files are the source of truth for examples below.

### Project purpose and objectives

StockRoom models a small store's catalog and order workflow. Staff can maintain product details and current stock, create customer orders with multiple products, record an order as paid or cancel a pending order, and inspect sales/stock summaries. Inventory management here means validating and changing `products.stock` while recording order-time price and stock-change history; it is not a warehouse, purchasing, or accounting suite.

PostgreSQL suits this assignment because the domain has explicit relationships and integrity rules, order placement must atomically update several rows, and reports need joins and aggregation. The project demonstrates relational schema design, handwritten SQL, CRUD-style endpoints, transactions, concurrency-safe stock updates, aggregate/window queries, and a React client.

### Technology versions

Versions below are the declared package ranges from the checked-in manifests, not a claim about the exact versions currently installed on a particular machine.

| Technology/package | Declared version | Purpose |
| --- | --- | --- |
| Node.js | `>=20` (server engine) | Runs the API and frontend tooling. |
| PostgreSQL | local server version not pinned in package manifests; README prerequisite is 14+ | Relational storage, constraints, SQL, and transactions. |
| Express | `^4.21.2` | HTTP middleware and route framework. |
| `pg` | `^8.13.1` | PostgreSQL pool and parameterized queries. |
| `dotenv` | `^16.4.7` | Loads `server/.env`. |
| Zod | `^3.24.1` | Validates/coerces backend request data. |
| React / React DOM | `^18.3.1` | UI components and browser rendering. |
| React Router DOM | `^6.28.1` | Client-side navigation and URL query state. |
| Vite / React plugin | `^6.0.5` / `^4.3.4` | Frontend dev server/build and JSX integration. |

### Implemented feature detail

| Area | Implemented behavior | Boundary |
| --- | --- | --- |
| Products | Search by product name, category filter, name/price sort, 10-row frontend pages, create, and patch existing product fields. | Product listing API accepts limits up to 100; UI uses 10. No delete endpoint. |
| Orders | Choose a customer, add unique products and quantities, submit, view a paginated 50-order list, open saved item details, mark pending orders paid, cancel pending orders. | â€œPaymentâ€ marks status only; no payment gateway or payment records. |
| Inventory | Atomic stock decrement when creating an order, restore stock on pending-order cancellation, low-stock report where stock is under 10. | No restock endpoint/UI; schema allows a `restock` movement reason. |
| Audit | Sale and cancellation movement rows linked to order and product. | Current product edit can set stock directly and is not represented as a restock movement. |
| Reports | Monthly paid-order revenue (latest 12 months with activity), top five products by paid revenue, low-stock products. | No charting or date filter API. |
| Reference data | Read-only categories and customers endpoints. | No category/customer create/edit screens or endpoints. |

### Architecture and request lifecycle

The current backend uses routes, controllers, validators, service modules, and a shared pool. Product SQL is in a service; category/customer reads are currently performed in their controllers. There is centralized error middleware and an async route wrapper.

```mermaid
flowchart LR
  Browser[React screens and hooks] -->|fetch JSON| Vite[Vite /api proxy in development]
  Vite --> Express[Express app and JSON middleware]
  Express --> Routes[Route modules]
  Routes --> Controllers[Controllers and Zod validation]
  Controllers --> Services[SQL/business services]
  Services --> Pool[Shared pg.Pool]
  Controllers --> Pool
  Pool --> DB[(PostgreSQL)]
  DB --> Tables[Products, categories, customers, orders, order_items, stock_movements]
```

For a typical request, the browser service calls the API with JSON, Express matches a route, `asyncHandler` forwards rejected promises, the controller parses params/query/body with Zod, and the controller/service runs parameterized SQL. The response is JSON; errors flow to `errorHandler`, which maps validation and known business errors to HTTP status codes without exposing database diagnostics to callers.

### Source tree guide

```text
StockRoom/
â”œâ”€â”€ README.md
â”œâ”€â”€ .gitignore
â”œâ”€â”€ frontend/
â”‚   â”œâ”€â”€ package.json, vite.config.js, index.html
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ App.jsx, main.jsx, index.css
â”‚       â”œâ”€â”€ components/   # Sidebar, Navbar, loading/error/empty, pagination
â”‚       â”œâ”€â”€ hooks/        # useProducts data hook
â”‚       â”œâ”€â”€ pages/        # Products, NewOrder, Orders, Dashboard
â”‚       â”œâ”€â”€ services/     # API transport and endpoint wrappers
â”‚       â””â”€â”€ utils/        # Currency formatting
â””â”€â”€ server/
    â”œâ”€â”€ package.json, .env.example, PERFORMANCE.md
    â”œâ”€â”€ database/
    â”‚   â”œâ”€â”€ schema/starter.sql
    â”‚   â”œâ”€â”€ migrations/001_stock_movements.sql
    â”‚   â”œâ”€â”€ migrations/002_order_customer_created_index.sql
    â”‚   â”œâ”€â”€ migrations/003_order_created_id_index.sql
    â”‚   â”œâ”€â”€ seeds/seed.sql, seed_performance.sql, seed_ui_customers.sql
    â”‚   â”œâ”€â”€ queries/drills.sql
    â”‚   â””â”€â”€ diagrams/er-diagram.md
    â”œâ”€â”€ docs/API_DOCUMENTATION.md, DATABASE_DOCUMENTATION.md
    â””â”€â”€ src/
        â”œâ”€â”€ app.js, server.js
        â”œâ”€â”€ config/database.js, db/pool.js
        â”œâ”€â”€ routes/, controllers/, services/, validators/
        â”œâ”€â”€ middleware/ and utils/asyncHandler.js
```

`starter.sql` creates the five initial tables and demonstration rows, and is destructive to those tables. Migration 001 adds `stock_movements`; migration 002 supports customer order history; migration 003 supports newest-first paginated order lists. `seed.sql` is an optional small idempotent development addition. `seed_performance.sql` is only for the benchmark database; `seed_ui_customers.sql` adds customers without generating synthetic orders for the interactive demo database.

### Database tables and rules

The canonical DDL is [`server/database/schema/starter.sql`](./server/database/schema/starter.sql) plus migrations. Identity keys are `BIGINT GENERATED ALWAYS AS IDENTITY`; prices use `NUMERIC(10,2)`; order/movement timestamps use `TIMESTAMPTZ`.

| Table | Columns and constraints | Relationships/business purpose |
| --- | --- | --- |
| `categories` | `id` PK; `name TEXT NOT NULL UNIQUE`, nonblank check. | One category can classify many products; product category is nullable. |
| `products` | `id` PK; nullable `category_id` FK with `ON DELETE SET NULL`; unique nonblank name; positive numeric price; integer stock default 0 and `stock >= 0`. | Current catalog and inventory balance. |
| `customers` | `id` PK; nonblank name/email; email unique; nullable city. | One customer places many orders. |
| `orders` | `id` PK; required customer FK (`ON DELETE RESTRICT`); status default `pending`, checked to pending/paid/cancelled; `created_at` defaults to `NOW()`. | Header/status and customer relationship. |
| `order_items` | Composite PK `(order_id, product_id)`; FKs to order (`ON DELETE CASCADE`) and product (`ON DELETE RESTRICT`); positive integer quantity and positive `NUMERIC(10,2)` unit price. | Resolves the orders/products many-to-many relationship and snapshots the price. |
| `stock_movements` | Added by migration 001: identity PK; product FK; nonzero integer change; reason checked to sale/cancel/restock; optional order FK; timestamp default; checks enforce reason/sign/order combinations. | Append-oriented audit records for sale (negative, linked), cancel (positive, linked), restock (positive). Index `(product_id, created_at DESC)`. |

```mermaid
erDiagram
  CATEGORIES o|--o{ PRODUCTS : categorizes
  CUSTOMERS ||--o{ ORDERS : places
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : appears_in
  PRODUCTS ||--o{ STOCK_MOVEMENTS : has_history
  ORDERS o|--o{ STOCK_MOVEMENTS : links
  CATEGORIES { bigint id PK; text name UK }
  PRODUCTS { bigint id PK; bigint category_id FK; text name UK; numeric_10_2 price; int stock }
  CUSTOMERS { bigint id PK; text name; text email UK; text city }
  ORDERS { bigint id PK; bigint customer_id FK; text status; timestamptz created_at }
  ORDER_ITEMS { bigint order_id PK,FK; bigint product_id PK,FK; int quantity; numeric_10_2 unit_price }
  STOCK_MOVEMENTS { bigint id PK; bigint product_id FK; int quantity_change; text reason; bigint order_id FK; timestamptz created_at }
```

### PostgreSQL concepts in the project

| Concept | StockRoom example and reason |
| --- | --- |
| Primary/foreign keys | Identity `id` keys identify rows; order/customer and item/product FKs prevent orphaned relationships. `order_items` has a composite primary key preventing duplicate product lines per order. |
| UNIQUE / NOT NULL / CHECK / DEFAULT | Unique catalog names and emails; required order customer/status; positive prices/quantities, nonnegative stock, valid statuses/reasons; default stock 0 and timestamps `NOW()`. |
| `NUMERIC(10,2)` / `TIMESTAMPTZ` | Exact decimal catalog and historical prices; time-zone-aware order/movement timestamps. |
| `JOIN` / `LEFT JOIN` | Product/category listing and order/customer totals; LEFT JOIN retains products without categories or orders without item rows. |
| `WHERE` / `GROUP BY` / `HAVING` | Select paid revenue, group by month/customer/product, and filter aggregate spending over 2,000. |
| `COUNT`, `SUM` | Count customer orders and total `quantity * unit_price` for each order/revenue group. |
| `SUM() OVER` | Drill 12 accumulates monthly revenue as a running total without collapsing monthly rows. |
| `ROW_NUMBER()` | Drill 11 ranks each customer's orders newest-first and selects position 1. |
| CTE (`WITH`) | Drills 10 and 12 name category averages/monthly totals before using them. |
| `NOT EXISTS` | Drill 8 finds products absent from all paid order lines. |
| `DATE_TRUNC` | Dashboard and drill 9 bucket timestamps into months. |
| Transactions | Order create/cancel keeps status, stock, line items, and stock history atomic. |
| Indexes | Migration 002 supports customer equality plus newest-first order history; migration 001 indexes product movement history. |

#### Why order items keep a unit price

`products.price` is today's catalog price; `order_items.unit_price` is the price accepted when the order was created. If a keyboard costs â‚¹2,000 at order time and is later repriced to â‚¹2,300, the old order remains â‚¹2,000 per unit. Totals, receipts, and paid revenue therefore use `quantity * unit_price` from the order line rather than today's product price.

### Day 1 SQL drills (12)

The authoritative full SQL is [`server/database/queries/drills.sql`](./server/database/queries/drills.sql). Each query below is transcribed from that file; expected output is data-dependent, so the result descriptions are qualitative rather than fabricated rows.

1. **Available products below 1,000** â€” `WHERE` filters positive stock and price under 1,000; `ORDER BY price DESC` ranks the qualifying items from most expensive. Expected: matching product IDs/names/prices/stock.

   ```sql
   SELECT id, name, price, stock FROM products
   WHERE stock > 0 AND price < 1000 ORDER BY price DESC;
   ```

2. **Customers with no city** â€” SQL null uses `IS NULL`, not `= NULL`; expected: customers whose city is unknown.

   ```sql
   SELECT id, name, email FROM customers
   WHERE city IS NULL ORDER BY name;
   ```

3. **Every product and category name** â€” LEFT JOIN preserves uncategorized products; expected: each product once with a nullable category.

   ```sql
   SELECT p.id, p.name, c.name AS category FROM products p
   LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.name;
   ```

4. **Categories with no products** â€” LEFT JOIN plus null right-side key is an anti-join; expected: currently unused categories.

   ```sql
   SELECT c.id, c.name FROM categories c
   LEFT JOIN products p ON p.category_id = c.id
   WHERE p.id IS NULL ORDER BY c.name;
   ```

5. **Number of orders per customer** â€” LEFT JOIN includes zero-order customers; `COUNT(o.id)` ignores the null-extended row. Expected: every customer and a count including zero.

   ```sql
   SELECT c.id, c.name, COUNT(o.id) AS order_count FROM customers c
   LEFT JOIN orders o ON o.customer_id = c.id
   GROUP BY c.id, c.name ORDER BY c.name;
   ```

6. **Value of each order** â€” SUM line quantity times historical unit price; COALESCE makes no-item orders total zero. Expected: one monetary total for each order.

   ```sql
   SELECT o.id, o.status,
     COALESCE(SUM(oi.quantity * oi.unit_price), 0)::numeric(12,2) AS order_total
   FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
   GROUP BY o.id ORDER BY o.id;
   ```

7. **Paid customer spend above 2,000** â€” WHERE limits input rows to paid orders; HAVING filters grouped aggregate totals. Expected: customers whose paid line-item spend exceeds 2,000.

   ```sql
   SELECT c.id, c.name, SUM(oi.quantity * oi.unit_price)::numeric(12,2) AS paid_spend
   FROM customers c JOIN orders o ON o.customer_id = c.id
   JOIN order_items oi ON oi.order_id = o.id
   WHERE o.status = 'paid' GROUP BY c.id, c.name
   HAVING SUM(oi.quantity * oi.unit_price) > 2000 ORDER BY paid_spend DESC;
   ```

8. **Products never in a paid order** â€” correlated `NOT EXISTS` expresses absence without multiplying product rows; expected: products with no qualifying paid-order line.

   ```sql
   SELECT p.id, p.name FROM products p WHERE NOT EXISTS (
     SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE oi.product_id = p.id AND o.status = 'paid'
   ) ORDER BY p.name;
   ```

9. **Revenue per month** â€” `date_trunc` groups paid order lines by order month and SUM uses saved prices. Expected: one row per month that has paid revenue.

   ```sql
   SELECT date_trunc('month', o.created_at) AS month,
     SUM(oi.quantity * oi.unit_price)::numeric(14,2) AS revenue
   FROM orders o JOIN order_items oi ON oi.order_id = o.id
   WHERE o.status = 'paid' GROUP BY 1 ORDER BY 1;
   ```

10. **Products above their category average** â€” CTE computes average per category; `IS NOT DISTINCT FROM` also matches nullable category IDs. Expected: product prices greater than their category (including null category group) average.

   ```sql
   WITH category_averages AS (
     SELECT category_id, AVG(price) AS average_price FROM products GROUP BY category_id
   )
   SELECT p.id, p.name, p.price, a.average_price FROM products p
   JOIN category_averages a ON a.category_id IS NOT DISTINCT FROM p.category_id
   WHERE p.price > a.average_price ORDER BY p.name;
   ```

11. **Latest order for each customer** â€” `ROW_NUMBER` partitions by customer and ranks by timestamp then ID; expected: only each customerâ€™s newest order (customers without orders do not appear).

   ```sql
   SELECT customer_id, customer_name, id AS order_id, status, created_at
   FROM (
     SELECT c.id AS customer_id, c.name AS customer_name, o.id, o.status, o.created_at,
       ROW_NUMBER() OVER (PARTITION BY c.id ORDER BY o.created_at DESC, o.id DESC) AS position
     FROM customers c JOIN orders o ON o.customer_id = c.id
   ) ranked WHERE position = 1 ORDER BY customer_name;
   ```

12. **Running monthly paid revenue** â€” CTE aggregates each month; window SUM accumulates the ordered monthly values while keeping one row per month. Expected: month, monthly revenue, cumulative revenue.

   ```sql
   WITH monthly AS (
     SELECT date_trunc('month', o.created_at) AS month,
       SUM(oi.quantity * oi.unit_price) AS revenue
     FROM orders o JOIN order_items oi ON oi.order_id = o.id
     WHERE o.status = 'paid' GROUP BY 1
   )
   SELECT month, revenue::numeric(14,2) AS revenue,
     SUM(revenue) OVER (ORDER BY month ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)::numeric(14,2)
       AS running_revenue
   FROM monthly ORDER BY month;
   ```

### Backend, connection pool, and API reference

`src/app.js` configures JSON parsing, `/health`, and API route mounts. `src/server.js` starts port 8000 by default and closes the HTTP server and shared pool on SIGINT/SIGTERM. `config/database.js` loads `server/.env` relative to the module, prefers `DATABASE_URL` when set, otherwise uses `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, and optional `PGPASSWORD`; `DB_POOL_MAX` defaults to 10 and must be a positive integer. Pool idle timeout is 30 seconds and connection timeout is 5 seconds. No secret value belongs in documentation or source control.

`pg.Pool` reuses database connections across ordinary service queries. A transaction checks out one client via `pool.connect()`, and every statement in that transaction must use that client until `COMMIT` or `ROLLBACK`, then release it in `finally`. Separate `pool.query('BEGIN')` and later `pool.query(...)` calls are not safe: each call may use a different connection, so statements would not share transaction state. Ordinary read queries use `pool.query()`.

All current endpoints:

| Method/path | Inputs and successful response | Logic |
| --- | --- | --- |
| `GET /health` | No input; `{ "status": "ok" }` | Process health only, not a DB connectivity check. |
| `GET /api/products` | `search`, `categoryId`, `sortBy=name\|price`, `sortOrder=asc\|desc`, `limit=1..100`, `offset>=0`; `{data,total,limit,offset}`. | Parameterized filters, whitelisted sort fields, category LEFT JOIN. |
| `POST /api/products` | `{name, categoryId?, price, stock?}`; `201` and product object. | Zod validates; unique-name conflict 409; invalid category 400. |
| `PATCH /api/products/:id` | Positive ID; one or more of `{name,categoryId,price,stock}`; product object. | Only provided fields updated; missing product 404. |
| `GET /api/categories` | No input; array `{id,name}`. | Alphabetical category list. |
| `GET /api/customers` | `search` (optional name/email substring), `limit` (1â€“100, default 50), `offset` (default 0); `{data,total,limit,offset}` with each customer `{id,name,email,city}`. | Parameterized search and bounded page, sorted by name/ID. |
| `GET /api/orders` | `limit` (1â€“100, default 50), `offset` (default 0); `{data,total,limit,offset}` with each row `{id,customerName,status,total,createdAt}`. | Pages order headers before joining/aggregating their line items; totals use historical prices. |
| `POST /api/orders` | `{customerId, products:[{productId,quantity}]}`; `201` with `{id,status,createdAt,total}`. | One transaction validates customer, stock, stores line snapshots and sale movements. |
| `GET /api/orders/:id` | Positive ID; `{id,status,createdAt,customerId,customerName,email,city,products,total}`; 404 if absent. | Joins customer and items; products contain ID/name/quantity/unitPrice. |
| `PATCH /api/orders/:id/status` | `{status:"paid"}` or `{status:"cancelled"}`; updated `{id,status,createdAt}`. | Pending-only transition; cancellation restores stock and writes movements transactionally. |
| `GET /api/reports/summary` | No input; `{monthlyRevenue,topProducts,lowStockProducts}` arrays. | Paid revenue, top five by paid revenue, stock `< 10`. |

Validation failures return 400 with `{error:"Invalid request",details:[{path,message}]}`. Missing records return 404; insufficient stock, duplicate names, and invalid order transitions return 409; unexpected errors return generic 500. Services use `$1`, `$2`, etc. parameters for values. Sort SQL uses validator enums and a fixed column mapping because SQL identifiers cannot be bind parameters.

### Order transaction and stock concurrency

`server/src/services/orderService.js` checks out a client and begins a transaction. It verifies the customer, creates a pending header, then for each unique requested product runs an atomic conditional update equivalent to:

```sql
UPDATE products
SET stock = stock - $1
WHERE id = $2 AND stock >= $1
RETURNING id, name, price;
```

If no row returns, the product is either missing (404) or stock is insufficient (409), and the whole transaction rolls back. The returned database price is copied to `order_items.unit_price`; a negative `sale` row is inserted into `stock_movements`. After total calculation it commits. On error it rolls back; `finally` releases the client.

This conditional update prevents a stale JavaScript read-check-write race: with two chairs and ten concurrent one-chair attempts, at most two updates can satisfy `stock >= 1`; the remaining attempts fail, and the final balance is zero. The SQL statement takes a row lock while updating. Cancellation locks the order (`FOR UPDATE`), rejects non-pending status, restores each quantity, records positive `cancel` movements, changes status, and commits as one transaction. The status lock makes concurrent duplicate cancellation unable to restore stock twice. Cancellation item rows are selected in product-ID order. Consistent product lock ordering can reduce deadlock risk when transactions touch overlapping products in different orders, but order creation currently processes products in the submitted request order; sorting that list before acquiring product-row locks is a possible hardening improvement, not current behavior. PostgreSQL can still detect deadlocks; applications should treat transaction failures appropriately.

### React screens and concepts

`App.jsx` routes `/products`, `/new-order`, `/orders`, and `/dashboard` inside the sidebar/navbar shell. It also stores the light/dark theme in local storage. `useProducts` is the only custom data hook: it serializes filters, supports a delay, tracks data/loading/error, reloads on demand, and cancels stale fetches with `AbortController`. `Products` keeps search/category/page/sort in `useSearchParams`, making those controls shareable/back-button-aware. Search requests are debounced 300 ms; pagination and category changes reset page to one. The New Order customer picker debounces name/email search and requests 50 customers at a time, with next/previous paging, rather than downloading all 5,000 records into the browser.

The pages use function components and local `useState` for forms, selection, loading/error, modal/detail, and action state. `useEffect` loads API data and cleans up requests. New Order derives a product map with `useMemo` and calculates totals from selected current catalog prices during render; the server still determines authoritative saved prices. Components provide loading, error/retry, and empty states. Orders and Dashboard use abortable effect requests; the product hook does too. API wrappers in `frontend/src/services/` centralize JSON fetch/error parsing and service methods. There is no global state library.

| Screen | Main behavior |
| --- | --- |
| Products | Search/category/sort/page through URL, table, create/edit form. |
| New Order | Load customers/products, add unique in-stock items, constrain quantity to visible stock, derive total, submit. |
| Orders | Load 50 orders per page, show status and total, fetch details in a modal, mark paid/cancel pending order, refresh. |
| Dashboard | Render monthly paid revenue, top-five product revenue, and low-stock list with loading/error/empty states. |

### Performance and indexing summary

`EXPLAIN` shows a plan estimate; `EXPLAIN ANALYZE` runs the query and reports actual rows/times. `ANALYZE` refreshes optimizer statistics. An index trades storage and write maintenance for faster access patterns; a sequential scan can be correct and cheaper on small tables. The real isolated-database experiment and measurements are in [`server/PERFORMANCE.md`](./server/PERFORMANCE.md).

### Safe setup, environment, and performance database

1. Clone this repository, then use Node.js 20+, npm, PostgreSQL, psql or pgAdmin, and Git.
2. Install each app's dependencies: `cd server; npm install`, then from repository root `cd frontend; npm install`.
3. Create the normal development DB with `createdb -U postgres stockroom` (or `CREATE DATABASE stockroom;` in pgAdmin).
4. Copy `server/.env.example` to `server/.env`, set local credentials, and keep `.env` untracked. `DATABASE_URL` can replace `PG*`; see the config table above.
5. From repository root initialize the development DB with `psql -d stockroom -v ON_ERROR_STOP=1 -f server/database/schema/starter.sql`, then apply migrations 001 and 002 in numeric order. **The starter SQL drops/recreates the five initial tables; only use it on a new/resettable development database.**
6. In two repository-root terminals: `(cd server; npm run dev)` and `(cd frontend; npm run dev)`. In PowerShell, use `Set-Location server; npm run dev` and `Set-Location frontend; npm run dev` in separate terminals.
7. Visit the URL printed by Vite (normally `http://localhost:5173`). The API defaults to `http://localhost:8000`; `/health` returns process health.

The server scripts are `npm run dev` (Node watch mode) and `npm start`. Frontend scripts are `npm run dev`, `npm run build`, and `npm run preview`. Vite proxies `/api` to `VITE_BACKEND_ORIGIN` or `http://localhost:8000`. `VITE_API_URL` changes the frontend API base path. Backend variables are `PORT` (8000), `DATABASE_URL` (optional connection string, takes precedence), `PGHOST` (localhost), `PGPORT` (5432), `PGDATABASE` (stockroom), `PGUSER` (postgres), `PGPASSWORD` (unset by default), `DB_POOL_MAX` (10), and `STOCKROOM_READ_ONLY` (false by default). Frontend variables are `VITE_API_URL` (`/api`) and `VITE_BACKEND_ORIGIN` (dev proxy target).

The indexing exercise uses `stockroom_performance` and its 5,000 customers plus 200,000 synthetic pending orders. Keep this database dedicated to the benchmark; setup, counts, and query plans are documented in [`server/PERFORMANCE.md`](./server/PERFORMANCE.md). The UI's interactive 5,000-customer demo uses a separate database so those synthetic orders do not fill the Orders screen.

For an interactive customer/order demo, create a separate database and initialize it from the repository root:

```powershell
createdb -U postgres stockroom_order_demo
psql -d stockroom_order_demo -v ON_ERROR_STOP=1 -f server/database/schema/starter.sql
psql -d stockroom_order_demo -v ON_ERROR_STOP=1 -f server/database/migrations/001_stock_movements.sql
psql -d stockroom_order_demo -v ON_ERROR_STOP=1 -f server/database/migrations/002_order_customer_created_index.sql
psql -d stockroom_order_demo -v ON_ERROR_STOP=1 -f server/database/migrations/003_order_created_id_index.sql
psql -d stockroom_order_demo -v ON_ERROR_STOP=1 -f server/database/seed_ui_customers.sql
```

Then set `PGDATABASE=stockroom_order_demo` and `STOCKROOM_READ_ONLY=false` in local `server/.env`, and run the normal backend/frontend commands. This dedicated database has 5,000 generated customers and only the three starter orders; it does not contain the 200,000 synthetic pending performance orders. The New Order picker searches and pages in batches of 50, so all 5,000 customers are available without loading them at once. The `server/.env` file is ignored by Git. The starter SQL is destructive to tables, so use these commands only for the newly created `stockroom_order_demo` database.

The New Order picker searches and pages in batches of 50, so the browser does not load all customers at once. In `stockroom_order_demo`, it reports 5,003 customers (5,000 generated plus three starter customers). You can create orders and change the three sample orders in this demo database without altering the benchmark dataset.

### Scope, future work, completion mapping, and project information

Authentication/authorization, deployment, payment processing, automated test suite, advanced styling, customer/category management, and a full restocking workflow are not implemented. They are outside the current checked-in feature set; do not infer production readiness from the local demo. Possible future work (not completed features): role-based access, real payment integration, audited restocking endpoint, automated unit/integration tests, deployment configuration, and richer report filters/visualizations.

| Assignment area | Status | Implementation/reference |
| --- | --- | --- |
| Day 1 SQL drills | Implemented (12 queries) | [`server/database/queries/drills.sql`](./server/database/queries/drills.sql) |
| Day 2 schema/migrations | Implemented (five-table starter plus stock movements and index migrations) | [`server/database/schema/starter.sql`](./server/database/schema/starter.sql), [`server/database/migrations/`](./server/database/migrations/) |
| Day 2 product APIs | Implemented | `server/src/routes/productRoutes.js`, controller/service/validators |
| Day 3 order transactions | Implemented | `server/src/services/orderService.js` |
| Day 3 report APIs | Implemented | `server/src/routes/reportRoutes.js`, `server/src/services/reportService.js` |
| Day 4 React screens | Implemented | `frontend/src/pages/`, `frontend/src/App.jsx` |
| Day 5 indexing | Implemented and measured in isolated database | [`server/database/migrations/002_order_customer_created_index.sql`](./server/database/migrations/002_order_customer_created_index.sql), [`server/PERFORMANCE.md`](./server/PERFORMANCE.md) |
| Day 5 automated tests | Not present in repository; no tests added or run | Neither package defines a test script |
| README | Expanded developer reference | This file |
| Demo | Practical runbook | [`DEMO_GUIDE.md`](./DEMO_GUIDE.md) |

**Project information:** StockRoom â€” Inventory and Order Management System. Author, organization, repository URL, and deployment URL were not supplied in the repository and are intentionally not invented.

---

<p align="center">Built for clear, dependable inventory workflows.</p>
