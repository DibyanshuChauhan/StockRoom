# StockRoom backend

StockRoom is an inventory and order-management REST API. It supports product/category/customer management, transactional order creation and cancellation, stock movement history, and sales reports.

## Technologies and prerequisites

- Node.js 20 or newer and npm
- PostgreSQL 14 or newer
- Express, `pg`, dotenv, and Zod

SQL is written manually and parameterized; there is no ORM or query builder. No automated test suite is currently included in this backend package.

## Setup (about 10 minutes)

From this directory (`server`), install dependencies:

```powershell
npm install
```

Create a local database (using a PostgreSQL role that can create databases):

```powershell
createdb stockroom
```

Copy `.env.example` to `.env` and set `DATABASE_URL` to your local PostgreSQL connection string. Keep `.env` local; it is ignored by Git.

Initialize the schema and run migrations in numeric order, then optionally run the additive seed:

```powershell
psql -d stockroom -f database/schema/starter.sql
psql -d stockroom -f database/migrations/001_stock_movements.sql
psql -d stockroom -f database/migrations/002_order_customer_created_index.sql
psql -d stockroom -f database/seeds/seed.sql
```

The starter schema script drops/recreates its five tables and loads its sample rows. Use it only on a new/disposable database or one whose data you intend to replace. Migration `001` adds `stock_movements`; `002` adds the customer/date order-history index. The seed is optional and adds development category/customer rows without duplicating them.

Start the API:

```powershell
npm run dev
# or: npm start
```

The default port is 5000. `GET /health` checks process availability.

## API

All endpoints accept/return JSON. Validation errors are 400, missing records 404, conflicts (including insufficient stock and invalid state transitions) 409, and unexpected failures 500.

| Method and path | Behavior |
| --- | --- |
| `GET /api/products?search=&categoryId=&sortBy=name&sortOrder=asc&limit=20&offset=0` | Search/filter/sort/page in PostgreSQL; returns `{data,total,limit,offset}`. |
| `POST /api/products` | Create `{name, categoryId?, price, stock?}`. |
| `PATCH /api/products/:id` | Partially update product fields. |
| `GET /api/categories` | List categories. |
| `GET /api/customers` | List customers. |
| `POST /api/orders` | Create `{customerId, products:[{productId,quantity}]}`. Client prices are rejected; prices are read from PostgreSQL. |
| `GET /api/orders` | List orders with SQL-calculated totals. |
| `GET /api/orders/:id` | Read order details and line-item price snapshots. |
| `PATCH /api/orders/:id/status` | Mark a pending order `paid` or `cancelled`; cancellation restores stock once. |
| `GET /api/reports/summary` | Monthly paid revenue, top five products, and low-stock products. |

See [API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) for request/response details.

## Database and transactions

Routes, controllers, validators, services, and database access are separate. `src/db/pool.js` exports the one shared PostgreSQL pool. Order creation and cancellation each acquire one dedicated client and use `BEGIN`/`COMMIT`/`ROLLBACK`, releasing the client in `finally`. Stock decrement is an atomic conditional SQL update; any insufficient-stock failure rolls back all order, item, stock, and movement writes.

`stock_movements` is created by migration `001`, not by `starter.sql`. It records sale, cancellation, and restock deltas, with optional order linkage for order-driven changes.

`order_items.unit_price` stores the price at the time an order is created. Products can be repriced later, but historical order totals and receipts must remain tied to the transaction's original price. This is a deliberate snapshot, not a duplicate current-price field.

See [DATABASE_DOCUMENTATION.md](./docs/DATABASE_DOCUMENTATION.md), [the ER diagram](./database/diagrams/er-diagram.md), and [PERFORMANCE.md](./PERFORMANCE.md).
