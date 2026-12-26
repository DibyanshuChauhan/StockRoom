# StockRoom backend

StockRoom is an inventory and order-management REST API backed by PostgreSQL. It manages products, categories, customers, orders, stock, stock-movement history, and paid-sales reports.

## Stack and prerequisites

Node.js 20+, PostgreSQL 14+, npm. Runtime: Express, `pg`, dotenv, and Zod; integration tests use Jest and Supertest. There is no ORM, query builder, authentication, frontend, or deployment layer.

## Setup

```powershell
cd server
npm install
```

Set `DATABASE_URL` in `.env` to your development database. Create it in PostgreSQL, then apply schema and movement migration in order:

```powershell
psql -d stockroom -f database/schema/starter.sql
psql -d stockroom -f database/migrations/001_stock_movements.sql
psql -d stockroom -f database/migrations/002_order_customer_created_index.sql
```

The starter script drops and recreates its five initial tables; use it only for a database whose existing data you intend to replace. It seeds example categories, products, customers, orders, and items. The optional `database/seeds/seed.sql` safely adds a small amount of development data.

Start with `npm run dev` or `npm start`; default port is 5000. See [API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) for request shapes and [DATABASE_DOCUMENTATION.md](./docs/DATABASE_DOCUMENTATION.md) for schema/business logic.

## Architecture

Express routes call controllers, validators, and services; SQL is explicit and values are parameterized. `src/db/pool.js` exports the shared pool. Multi-query order creation and cancellation acquire one pool client and use it throughout the transaction. Database files are under `database/`; all 12 query drills are annotated in `database/queries/drills.sql`, and [the ER diagram](./database/diagrams/er-diagram.md) shows all six tables.

## API overview

- Products: list/search/filter/sort/page, create, partial update.
- Categories and customers: read-only lists for order creation.
- Orders: create, list, inspect, mark paid, or cancel.
- Reports: paid monthly revenue, top five paid-revenue products, low-stock products.

## Important business rules

Order creation ignores client prices, snapshots database product prices, decrements stock only when available, and writes sale movements atomically. Failed orders roll back completely. Cancellation is valid only from pending and restores inventory exactly once. Paid orders cannot be cancelled. Revenue reports include paid orders only.

See [PERFORMANCE.md](./PERFORMANCE.md) for the customer/date composite-index EXPLAIN ANALYZE exercise.
